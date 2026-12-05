export type AccountStatus =
  | "trialing"
  | "active_standard"
  | "active_pro"
  | "trial_expired"
  | "canceled";

export type SubscriptionStatus = "free" | "active" | "canceled";
export type ProjectStatus = "planning" | "in_progress" | "launched";
export type TaskPriority = "low" | "medium" | "high";

export type PlanTier = "standard" | "pro";

export interface Profile {
  id: string;
  email: string;
  name: string;
  preferred_language: string;
  subscription_status: SubscriptionStatus;
  billing_customer_id: string | null;
  account_status: AccountStatus;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  title: string;
  category: string | null;
  status: ProjectStatus;
  monthly_target: number;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  priority: TaskPriority;
  due_date: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface RevenueLog {
  id: string;
  project_id: string;
  user_id: string;
  amount_usd: number;
  month_label: string;
  notes: string | null;
  created_at: string;
}

export interface Template {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  content: string | null;
  is_pro_only: boolean;
  created_at: string;
}

export const ACTIVE_PROJECT_STATUSES: ProjectStatus[] = [
  "planning",
  "in_progress",
];
