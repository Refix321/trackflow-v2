import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { getProfile, tierToAccountStatus, setAccountStatus } from "@/lib/data";
import { getStripe } from "@/lib/stripe";
import type { PlanTier } from "@/lib/types";
export const dynamic = "force-dynamic";
function readTier(subscription: Record<string, unknown>): PlanTier {
  // Price metadata decides the tier; default to standard.
  const items = subscription.items as Record<string, unknown> | undefined;
  const data = items?.data as
    | { price?: { metadata?: { tier?: string }; nickname?: string } }[]
    | undefined;
  const price = data?.[0]?.price;
  const tier = price?.metadata?.tier ?? price?.nickname;
  return tier === "pro" ? "pro" : "standard";
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  // Reconcile with Stripe in case the webhook has not landed yet.
  const stripe = getStripe();
  if (stripe && profile.billing_customer_id) {
    try {
      const subscriptions = await stripe.subscriptions.list({
        customer: profile.billing_customer_id,
        status: "all",
        limit: 1,
      });

      const latest = subscriptions.data[0];
      if (latest) {
        const tier = readTier(latest as unknown as Record<string, unknown>);
        const nextStatus = tierToAccountStatus(latest.status, tier);
        if (nextStatus !== profile.account_status) {
          await setAccountStatus(user.id, nextStatus);
          profile.account_status = nextStatus;
        }
      }
    } catch {
      // Keep the stored status when Stripe is unreachable.
    }
  }

  return NextResponse.json({
    account_status: profile.account_status,
    trial_ends_at: profile.trial_ends_at,
    billing_customer_id: profile.billing_customer_id,
  });
}
