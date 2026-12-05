import type { AccountStatus, PlanTier, SubscriptionStatus } from "./types";

export const PRO_PRICE_USD = 19;
export const PRO_PRICE_CENTS = PRO_PRICE_USD * 100;
export const STANDARD_PRICE_USD = 9;
export const STANDARD_PRICE_CENTS = STANDARD_PRICE_USD * 100;

export const TRIAL_DAYS = 14;
export const FREE_LIMITS = {
  maxProjects: 3,
  maxTasksPerProject: 10,
  maxTemplates: 3,
  trialDays: TRIAL_DAYS,
};
/** Accounts that can use everything without limits. */
export const UNLIMITED_STATUSES: AccountStatus[] = [
  "trialing",
  "active_standard",
  "active_pro",
];

/** Pro-only features require the Pro tier specifically. */
export function isProAccount(status: AccountStatus | null | undefined): boolean {
  return status === "active_pro";
}

/** Full access during trial, Standard, or Pro. */
export function hasFullAccess(
  status: AccountStatus | null | undefined
): boolean {
  return !!status && UNLIMITED_STATUSES.includes(status);
}

/** Legacy single-tier status; kept for API compatibility. */
export function isPro(status: SubscriptionStatus | undefined | null): boolean {
  return status === "active";
}

export function canCreateActiveProject(
  status: AccountStatus,
  activeProjectCount: number
): boolean {
  if (hasFullAccess(status)) return true;
  return activeProjectCount < 1;
}

export function canCreateTask(
  status: AccountStatus,
  taskCount: number
): boolean {
  if (hasFullAccess(status)) return true;
  return taskCount < 10;
}

export function canUseTemplate(
  status: AccountStatus,
  isProOnly: boolean,
  usedBasicTemplateIds: string[]
): boolean {
  if (hasFullAccess(status)) {
    return !isProOnly || isProAccount(status);
  }
  if (!isProOnly) return true;
  return usedBasicTemplateIds.length < 2;
}

export function canExport(status: AccountStatus): boolean {
  return hasFullAccess(status);
}

export function canViewMonthlySummary(status: AccountStatus): boolean {
  return hasFullAccess(status);
}

export function planPrice(tier: PlanTier): number {
  return tier === "pro" ? PRO_PRICE_USD : STANDARD_PRICE_USD;
}

export function trialDaysRemaining(
  trialEndsAt: string | null | undefined
): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return null;
  const diff = end - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
