"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useProfile } from "@/components/providers/ProfileProvider";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isStripeConfigured } from "@/lib/stripe";
import type { UpgradeReason } from "@/lib/plans";

interface UpgradeContextValue {
  requestUpgrade: (reason: UpgradeReason) => void;
  startCheckout: () => Promise<void>;
}

const UpgradeContext = createContext<UpgradeContextValue | null>(null);

export function UpgradeProvider({ children }: { children: React.ReactNode }) {
  const { session } = useProfile();
  const { t } = useLocale();
  const router = useRouter();
  const [navigating, setNavigating] = useState(false);

  const requestUpgrade = useCallback(
    (reason: UpgradeReason) => {
      const label =
        reason === "project"
          ? t.upgrade.reasonProject
          : reason === "task"
            ? t.upgrade.reasonTask
            : reason === "template"
              ? t.upgrade.reasonTemplate
              : reason === "export"
                ? t.upgrade.reasonExport
                : t.upgrade.reasonSummary;

      toast.info(label, {
        action: {
          label: t.upgrade.upgradeCta,
          onClick: () => router.push("/pricing"),
        },
      });
      router.push("/pricing");
    },
    [t, router]
  );

  const startCheckout = useCallback(async () => {
    if (!isStripeConfigured()) {
      toast.error(t.pricing.checkoutUnavailable);
      return;
    }
    if (!session?.access_token) {
      router.push("/login");
      return;
    }

    setNavigating(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!response.ok) {
        toast.error(t.pricing.checkoutError);
        return;
      }

      const data = (await response.json()) as { url?: string };
      if (!data.url) {
        toast.error(t.pricing.checkoutError);
        return;
      }

      window.location.href = data.url;
    } catch {
      toast.error(t.pricing.checkoutError);
    } finally {
      setNavigating(false);
    }
  }, [session, t, router]);

  const value = useMemo<UpgradeContextValue>(
    () => ({ requestUpgrade, startCheckout }),
    [requestUpgrade, startCheckout]
  );

  // `navigating` is intentionally unused in the tree; checkout redirects away.
  void navigating;

  return <UpgradeContext.Provider value={value}>{children}</UpgradeContext.Provider>;
}

export function useUpgrade(): UpgradeContextValue {
  const context = useContext(UpgradeContext);
  if (!context) {
    throw new Error("useUpgrade must be used within UpgradeProvider");
  }
  return context;
}
