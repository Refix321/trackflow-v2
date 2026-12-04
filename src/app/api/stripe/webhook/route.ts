import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { setSubscriptionStatus } from "@/lib/data";
import { getStripe } from "@/lib/stripe";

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
          await setSubscriptionStatus(
            userId,
            "active",
            customerId ?? undefined
          );
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as unknown as Record<string, unknown>;
        const status = String(subscription.status ?? "");
        const userId = await findUserIdByMetadata(subscription);
        const customerId = readCustomerId(subscription);

        if (userId) {
          const nextStatus =
            status === "active" || status === "trialing"
              ? "active"
              : status === "canceled"
                ? "canceled"
                : "free";
          await setSubscriptionStatus(userId, nextStatus, customerId ?? undefined);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(subscription);
        const customerId = readCustomerId(subscription);
        if (userId) {
          await setSubscriptionStatus(userId, "canceled", customerId ?? undefined);
        }
        break;
      }

      case "invoice.paid":
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(invoice);
        const customerId = readCustomerId(invoice);
        if (userId) {
          await setSubscriptionStatus(userId, "active", customerId ?? undefined);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as unknown as Record<string, unknown>;
        const userId = await findUserIdByMetadata(invoice);
        if (userId) {
          await setSubscriptionStatus(userId, "free");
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
