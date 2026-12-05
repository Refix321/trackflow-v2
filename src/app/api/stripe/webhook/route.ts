import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { setAccountStatus, tierToAccountStatus } from "@/lib/data";
import { getStripe } from "@/lib/stripe";
import type { PlanTier } from "@/lib/types";
export const dynamic = "force-dynamic";
const CUSTOMER_ID_FIELDS = ["customer", "customer_id"] as const;

function readCustomerId(object: Record<string, unknown>): string | null {
  for (const field of CUSTOMER_ID_FIELDS) {
    const value = object[field];
    if (typeof value === "string" && value) return value;
    if (value && typeof value === "object" && "id" in value) {
      const id = (value as { id?: unknown }).id;
      if (typeof id === "string" && id) return id;
    }
  }
  return null;
}

function readTier(object: Record<string, unknown>): PlanTier {
  const metadata = object.metadata as Record<string, unknown> | undefined;
  if (metadata?.tier === "pro") return "pro";
  if (metadata?.tier === "standard") return "standard";

  // Fall back to the price metadata on subscription objects.
  const items = object.items as Record<string, unknown> | undefined;
  const data = items?.data as
    | { price?: { metadata?: { tier?: string } } }[]
    | undefined;
  const tier = data?.[0]?.price?.metadata?.tier;
  return tier === "pro" ? "pro" : "standard";
}

async function findUserIdByCustomer(customerId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("billing_customer_id", customerId)
    .maybeSingle();

  return data?.id ?? null;
}

async function findUserIdByMetadata(
  object: Record<string, unknown>
): Promise<string | null> {
  const metadata = object.metadata as Record<string, unknown> | undefined;
  const userId = metadata?.user_id;
  if (typeof userId === "string" && userId) return userId;

  const customerId = readCustomerId(object);
  if (customerId) return findUserIdByCustomer(customerId);

  return null;
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "webhook_not_configured" },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  const payload = await request.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "invalid_signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(session);
        const customerId = readCustomerId(session);
        if (userId) {
          const tier = readTier(session);
          await setAccountStatus(
            userId,
            tier === "pro" ? "active_pro" : "active_standard",
            customerId ?? undefined
          );
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(subscription);
        const customerId = readCustomerId(subscription);

        if (userId) {
          const tier = readTier(subscription);
          const nextStatus = tierToAccountStatus(
            String(subscription.status ?? ""),
            tier
          );
          await setAccountStatus(userId, nextStatus, customerId ?? undefined);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(subscription);
        const customerId = readCustomerId(subscription);
        if (userId) {
          await setAccountStatus(userId, "canceled", customerId ?? undefined);
        }
        break;
      }

      case "invoice.paid":
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(invoice);
        const customerId = readCustomerId(invoice);
        if (userId) {
          // Tier comes from the subscription; use customer lookup as fallback.
          const tier = readTier(invoice);
          await setAccountStatus(
            userId,
            tier === "pro" ? "active_pro" : "active_standard",
            customerId ?? undefined
          );
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(invoice);
        if (userId) {
          await setAccountStatus(userId, "trial_expired");
        }
        break;
      }

      default:
        break;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "handler_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
