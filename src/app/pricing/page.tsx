"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Check, Minus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { useUpgrade } from "@/components/providers/UpgradeProvider";
import { PRO_PRICE_USD } from "@/lib/plans";

export default function PricingPage() {
  return (
    <Suspense fallback={null}>
      <PricingContent />
    </Suspense>
  );
}

function PricingContent() {
  const { t } = useLocale();
  const { profile, session, refreshProfile } = useProfile();
  const { requestUpgrade, startCheckout } = useUpgrade();
  const searchParams = useSearchParams();
  const [upgrading, setUpgrading] = useState(false);

  const isPro = profile?.subscription_status === "active";

  useEffect(() => {
    const status = searchParams.get("checkout");
    if (status !== "success" && status !== "canceled") return;

    if (status === "canceled") {
      toast.error(t.pricing.checkoutError);
      return;
    }

    toast.success(t.pricing.currentPlan);
    void refreshProfile();
  }, [searchParams, t, refreshProfile]);

  useEffect(() => {
    if (!session?.access_token) return;
    const status = searchParams.get("checkout");
    if (status !== "success") return;

    // The webhook may not have landed yet, so reconcile with Stripe directly.
    const timer = setTimeout(async () => {
      try {
        await fetch("/api/billing/status", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        await refreshProfile();
      } catch {
        // The webhook will settle the status shortly after.
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [session, searchParams, refreshProfile]);

  const comparison = [
    {
      label: t.pricing.freeFeatures.projects,
      free: t.pricing.freeTitle,
      pro: t.pricing.proFeatures.projects,
    },
    {
      label: t.pricing.freeFeatures.tasks,
      free: t.pricing.freeTitle,
      pro: t.pricing.proFeatures.tasks,
    },
    {
      label: t.pricing.freeFeatures.templates,
      free: t.pricing.freeTitle,
      pro: t.pricing.proFeatures.templates,
    },
    {
      label: t.pricing.freeFeatures.revenue,
      free: t.pricing.freeTitle,
      pro: t.pricing.proFeatures.revenue,
    },
    {
      label: t.pricing.freeFeatures.export,
      free: "",
      pro: t.pricing.proFeatures.export,
    },
    {
      label: t.pricing.freeFeatures.summary,
      free: "",
      pro: t.pricing.proFeatures.summary,
    },
  ];

  const faqs = [
    { q: t.pricing.faq1, a: t.pricing.faq1Body },
    { q: t.pricing.faq2, a: t.pricing.faq2Body },
    { q: t.pricing.faq3, a: t.pricing.faq3Body },
  ];

  async function handleUpgrade() {
    setUpgrading(true);
    await startCheckout();
    setUpgrading(false);
  }

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader title={t.pricing.title} subtitle={t.pricing.subtitle} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{t.pricing.freeTitle}</CardTitle>
              {profile?.subscription_status === "free" ? (
                <Badge variant="secondary">{t.pricing.currentPlan}</Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {t.pricing.freeSubtitle}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-3xl font-bold">
              $0
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                {t.pricing.usd}
              </span>
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.freeFeatures.projects}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.freeFeatures.tasks}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.freeFeatures.templates}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.freeFeatures.revenue}
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Minus className="h-4 w-4" />
                {t.pricing.freeFeatures.export}
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Minus className="h-4 w-4" />
                {t.pricing.freeFeatures.summary}
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-primary/50 shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                {t.pricing.proTitle}
              </CardTitle>
              {isPro ? <Badge>{t.pricing.currentPlan}</Badge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {t.pricing.proSubtitle}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-3xl font-bold">
              ${PRO_PRICE_USD}
              <span className="text-sm font-normal text-muted-foreground">
                {t.pricing.perMonth} {t.pricing.usd}
              </span>
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.projects}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.tasks}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.templates}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.revenue}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.export}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                {t.pricing.proFeatures.summary}
              </li>
            </ul>
            <Button
              className="w-full"
              disabled={isPro || upgrading}
              onClick={() => {
                if (isPro) {
                  requestUpgrade("project");
                  return;
                }
                void handleUpgrade();
              }}
            >
              {upgrading ? t.common.loading : isPro ? t.pricing.manage : t.pricing.upgrade}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">{t.pricing.featureComparison}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-[1fr_6rem_6rem] items-center gap-3 border-b px-3 pb-2 text-xs font-medium text-muted-foreground">
                <span>{t.upgrade.feature}</span>
                <span className="text-center">{t.upgrade.freePlan}</span>
                <span className="text-center text-primary">{t.upgrade.proPlan}</span>
              </div>
              {comparison.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[1fr_6rem_6rem] items-center gap-3 border-b px-3 py-3 text-sm last:border-b-0"
                >
                  <span>{row.label}</span>
                  <span className="text-center text-xs text-muted-foreground">
                    {row.free || "—"}
                  </span>
                  <span className="text-center text-xs font-medium text-primary">
                    {row.pro}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">{t.pricing.faqTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q} className="space-y-1">
              <p className="font-medium">{faq.q}</p>
              <p className="text-sm text-muted-foreground">{faq.a}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </AppShell>
    </RequireAuth>
  );
}
