import { supabaseAdmin } from "@/integrations/supabase/server";
import type {
  AccountStatus,
  Profile,
  Project,
  ProjectStatus,
  RevenueLog,
  Task,
  Template,
} from "./types";

const PROFILE_COLUMNS =
  "id,email,name,preferred_language,subscription_status,billing_customer_id,account_status,trial_started_at,trial_ends_at,created_at";

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Profile | null) ?? null;
}

export async function listProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabaseAdmin
    .from("projects")
    .select("id,user_id,title,category,status,monthly_target,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Project[];
}

export async function listTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabaseAdmin
    .from("tasks")
    .select(
      "id,project_id,user_id,title,priority,due_date,is_completed,created_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Task[];
}

export async function listRevenueLogs(userId: string): Promise<RevenueLog[]> {
  const { data, error } = await supabaseAdmin
    .from("revenue_logs")
    .select(
      "id,project_id,user_id,amount_usd,month_label,notes,created_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as RevenueLog[];
}

export async function listTemplates(): Promise<Template[]> {
  const { data, error } = await supabaseAdmin
    .from("templates")
    .select("id,title,description,category,content,is_pro_only,created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Template[];
}

export async function countActiveProjects(userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("projects")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["planning", "in_progress"] as ProjectStatus[]);

  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function countTasks(userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("tasks")
    .select("id")
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

export async function updatePreferredLanguage(
  userId: string,
  locale: string
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ preferred_language: locale })
    .eq("id", userId);

  if (error) throw new Error(error.message);
}

export async function updateProfileName(
  userId: string,
  name: string
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ name })
    .eq("id", userId);

  if (error) throw new Error(error.message);
}

/**
 * Maps a Stripe subscription state onto the two-tier model.
 * `tier` comes from the subscription's price metadata.
 */
export function tierToAccountStatus(
  stripeStatus: string,
  tier: "standard" | "pro"
): AccountStatus {
  if (stripeStatus === "active" || stripeStatus === "trialing") {
    return tier === "pro" ? "active_pro" : "active_standard";
  }
  if (stripeStatus === "canceled") return "canceled";
  return "trial_expired";
}

export async function setAccountStatus(
  userId: string,
  status: AccountStatus,
  billingCustomerId?: string | null
): Promise<void> {
  const patch: Record<string, unknown> = { account_status: status };

  // Keep the legacy column in sync for older API consumers.
  patch.subscription_status =
    status === "active_standard" || status === "active_pro"
      ? "active"
      : status === "canceled"
        ? "canceled"
        : "free";

  if (billingCustomerId !== undefined) {
    patch.billing_customer_id = billingCustomerId;
  }

  const { error } = await supabaseAdmin
    .from("users")
    .update(patch)
    .eq("id", userId);

  if (error) throw new Error(error.message);
}

/** Legacy wrapper retained for existing route code paths. */
export async function setSubscriptionStatus(
  userId: string,
  status: Profile["subscription_status"],
  billingCustomerId?: string | null
): Promise<void> {
  const mapped: AccountStatus =
    status === "active" ? "active_pro" : status === "canceled" ? "canceled" : "trial_expired";
  await setAccountStatus(userId, mapped, billingCustomerId);
}
