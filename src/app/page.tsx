"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FolderKanban,
  ListChecks,
  LayoutTemplate,
  LineChart,
  Globe,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { PRO_PRICE_USD } from "@/lib/plans";

export default function HomePage() {
  const { t } = useLocale();
  const { session, loading } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) {
      router.replace("/dashboard");
    }
  }, [loading, router, session]);

  const features = [
    {
      icon: FolderKanban,
      title: t.projects.title,
      description: t.projects.subtitle,
    },
    {
      icon: ListChecks,
      title: t.tasks.title,
      description: t.tasks.subtitle,
    },
    {
      icon: LineChart,
      title: t.revenue.title,
      description: t.revenue.subtitle,
    },
    {
      icon: LayoutTemplate,
      title: t.templates.title,
      description: t.templates.subtitle,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <span className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
              T
            </span>
            <span className="text-lg font-semibold tracking-tight">
              {t.app.name}
            </span>
          </span>
          <div className="ms-auto flex items-center gap-2">
            <LanguageSelector />
            {session ? (
              <Button asChild size="sm">
                <Link href="/dashboard">{t.nav.dashboard}</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">{t.auth.signIn}</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/signup">{t.auth.signUp}</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-16 text-center sm:py-24">
          <Badge className="mb-6 gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            {t.nav.language}: العربية · English · Español · Français · Türkçe
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            {t.app.tagline}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {t.dashboard.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                {t.auth.signUp}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/pricing">{t.pricing.title}</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {t.pricing.proTitle} — ${PRO_PRICE_USD} {t.pricing.perMonth}{" "}
            {t.pricing.usd}
          </p>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardContent className="space-y-2">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="font-semibold">{feature.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section className="grid gap-6 pb-20 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Sparkles className="h-5 w-5 text-primary" />
                {t.pricing.freeTitle}
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>✓ {t.pricing.freeFeatures.projects}</li>
                <li>✓ {t.pricing.freeFeatures.tasks}</li>
                <li>✓ {t.pricing.freeFeatures.templates}</li>
                <li>✓ {t.pricing.freeFeatures.revenue}</li>
              </ul>
            </CardContent>
          </Card>
          <Card className="border-primary/40">
            <CardContent className="space-y-4 p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Sparkles className="h-5 w-5 text-primary" />
                {t.pricing.proTitle}{" "}
                <Badge>
                  ${PRO_PRICE_USD} {t.pricing.perMonth} {t.pricing.usd}
                </Badge>
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>✓ {t.pricing.proFeatures.projects}</li>
                <li>✓ {t.pricing.proFeatures.tasks}</li>
                <li>✓ {t.pricing.proFeatures.templates}</li>
                <li>✓ {t.pricing.proFeatures.export}</li>
                <li>✓ {t.pricing.proFeatures.summary}</li>
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
