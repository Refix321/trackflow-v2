import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { getProfile, setAccountStatus } from "@/lib/data";
import { getAppUrl, getStripe, isStripeConfigured } from "@/lib/stripe";
import { PRO_PRICE_CENTS, STANDARD_PRICE_CENTS } from "@/lib/plans";
import type { PlanTier } from "@/lib/types";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "billing_not_configured" },
      { status: 503 }
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(token);

  if (userError || !user?.email) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { error: "billing_not_configured" },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    tier?: string;
  } | null;
  const tier: PlanTier = body?.tier === "pro" ? "pro" : "standard";
  const unitAmount = tier === "pro" ? PRO_PRICE_CENTS : STANDARD_PRICE_CENTS;

  const profile = await getProfile(user.id);
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  try {
    let customerId = profile.billing_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: profile.name ?? undefined,
        metadata: { user_id: user.id },
      });
      customerId = customer.id;
      await setAccountStatus(user.id, profile.account_status, customerId);
    }

    const appUrl = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: unitAmount,
            recurring: { interval: "month" },
            product_data: {
              name: tier === "pro" ? "TrackFlow Pro" : "TrackFlow Standard",
              description:
                tier === "pro"
                  ? "Everything in Standard plus monthly summaries and the full template library."
                  : "Unlimited projects, unlimited tasks and CSV export.",
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/pricing?checkout=success`,
      cancel_url: `${appUrl}/pricing?checkout=canceled`,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      metadata: { user_id: user.id, tier },
      subscription_data: { metadata: { user_id: user.id, tier } },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "checkout_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
