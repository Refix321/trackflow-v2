import type { SubscriptionStatus } from "./types";

export const PRO_PRICE_USD = 9;
export const PRO_PRICE_CENTS = PRO_PRICE_USD * 100;

export const FREE_LIMITS = {
  activeProjects: 1,
  tasks: 10,
  basicTemplates: 2,
} as const;

export type UpgradeReason =
  | "project"
  | "task"
  | "template"
  | "export"
  | "summary";

export function isPro(status: SubscriptionStatus | undefined | null): boolean {
  return status === "active";
}

export function canCreateActiveProject(
  status: SubscriptionStatus,
  activeProjectCount: number
): boolean {
  if (isPro(status)) return true;
  return activeProjectCount < FREE_LIMITS.activeProjects;
}

export function canCreateTask(
  status: SubscriptionStatus,
  taskCount: number
): boolean {
  if (isPro(status)) return true;
  return taskCount < FREE_LIMITS.tasks;
}

export function canUseTemplate(
  status: SubscriptionStatus,
  isProOnly: boolean,
  usedBasicTemplateIds: string[]
): boolean {
  if (isPro(status)) return true;
  if (!isProOnly) return true;
  return usedBasicTemplateIds.length < FREE_LIMITS.basicTemplates;
}

export function canExport(status: SubscriptionStatus): boolean {
  return isPro(status);
}

export function canViewMonthlySummary(status: SubscriptionStatus): boolean {
  return isPro(status);
}
