import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { getProfile } from "@/lib/data";
import { getStripe } from "@/lib/stripe";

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
        const nextStatus =
          latest.status === "active" || latest.status === "trialing"
            ? "active"
            : latest.status === "canceled"
              ? "canceled"
              : "free";

        if (nextStatus !== profile.subscription_status) {
          await supabaseAdmin
            .from("users")
            .update({ subscription_status: nextStatus })
            .eq("id", user.id);

          profile.subscription_status = nextStatus;
        }
      }
    } catch {
      // Keep the stored status when Stripe is unreachable.
    }
  }

  return NextResponse.json({
    subscription_status: profile.subscription_status,
    billing_customer_id: profile.billing_customer_id,
  });
}
