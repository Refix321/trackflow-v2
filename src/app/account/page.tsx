"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { LOCALES, LOCALE_META } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { PRO_PRICE_USD } from "@/lib/plans";

export default function AccountPage() {
  const { t, locale, setLocale } = useLocale();
  const { profile, refreshProfile } = useProfile();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile?.name ?? "");
  }, [profile?.name]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("users")
      .update({ name: name.trim() })
      .eq("id", profile.id);
    setSaving(false);

    if (error) {
      toast.error(t.auth.genericError);
      return;
    }
    await refreshProfile();
    toast.success(t.common.save);
  }

  async function handleLanguageChange(next: string) {
    setLocale(next as typeof locale);
    if (!profile) return;
    const { error } = await supabase
      .from("users")
      .update({ preferred_language: next })
      .eq("id", profile.id);
    if (error) {
      toast.error(t.auth.genericError);
      return;
    }
    await refreshProfile();
  }

  const statusLabel =
    profile?.subscription_status === "active"
      ? t.status.active
      : profile?.subscription_status === "canceled"
        ? t.status.canceled
        : t.status.free;

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader title={t.account.title} subtitle={t.account.subtitle} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.account.profile}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="acc-name">{t.account.name}</Label>
                <Input
                  id="acc-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="acc-email">{t.account.email}</Label>
                <Input id="acc-email" value={profile?.email ?? ""} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="acc-lang">{t.account.preferredLanguage}</Label>
                <Select
                  value={locale}
                  onValueChange={(value) => void handleLanguageChange(value)}
                >
                  <SelectTrigger id="acc-lang">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALES.map((code) => (
                      <SelectItem key={code} value={code}>
                        {LOCALE_META[code].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? t.common.saving : t.common.save}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.account.billing}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="text-sm text-muted-foreground">{t.account.plan}</p>
                <p className="font-semibold">
                  {profile?.subscription_status === "active"
                    ? t.pricing.proTitle
                    : t.pricing.freeTitle}
                </p>
              </div>
              <Badge
                variant={
                  profile?.subscription_status === "active" ? "default" : "secondary"
                }
              >
                {statusLabel}
              </Badge>
            </div>

            {profile?.subscription_status !== "active" ? (
              <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-4">
                <p className="text-sm font-medium">{t.pricing.proTitle}</p>
                <p className="text-sm text-muted-foreground">
                  ${PRO_PRICE_USD} {t.pricing.perMonth} {t.pricing.usd}
                </p>
                <Button asChild size="sm">
                  <a href="/pricing">{t.pricing.upgrade}</a>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t.pricing.faq1Body}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              {t.account.joined}:{" "}
              {profile?.created_at
                ? new Date(profile.created_at).toLocaleDateString(locale)
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
    </RequireAuth>
  );
}
