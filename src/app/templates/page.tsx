"use client";

import { useMemo, useState } from "react";
import { LayoutTemplate, Lock, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { useAppData } from "@/components/providers/DataProvider";
import { useUpgrade } from "@/components/providers/UpgradeProvider";
import { FREE_LIMITS } from "@/lib/plans";
import type { Template } from "@/lib/types";

export default function TemplatesPage() {
  const { t } = useLocale();
  const { profile } = useProfile();
  const { templates, unlockedTemplateIds, unlockTemplate, loading } = useAppData();
  const { requestUpgrade } = useUpgrade();

  const [search, setSearch] = useState("");
  const [active, setActive] = useState<Template | null>(null);

  const isPro = profile?.subscription_status === "active";

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          templates
            .map((template) => template.category)
            .filter((value): value is string => Boolean(value))
        )
      ),
    [templates]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return templates;
    return templates.filter(
      (template) =>
        template.title.toLowerCase().includes(term) ||
        (template.description ?? "").toLowerCase().includes(term) ||
        (template.category ?? "").toLowerCase().includes(term)
    );
  }, [templates, search]);

  const unlockedBasicCount = unlockedTemplateIds.length;

  function isUnlocked(template: Template) {
    if (isPro) return true;
    if (template.is_pro_only) return false;
    return (
      unlockedTemplateIds.includes(template.id) ||
      unlockedBasicCount < FREE_LIMITS.basicTemplates
    );
  }

  function openTemplate(template: Template) {
    if (isPro) {
      setActive(template);
      return;
    }
    if (template.is_pro_only) {
      requestUpgrade("template");
      return;
    }
    if (unlockedTemplateIds.includes(template.id)) {
      setActive(template);
      return;
    }
    if (unlockedBasicCount < FREE_LIMITS.basicTemplates) {
      unlockTemplate(template.id);
      setActive(template);
      return;
    }
    requestUpgrade("template");
  }

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader
        title={t.templates.title}
        subtitle={t.templates.subtitle}
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.templates.searchPlaceholder}
              className="ps-9"
            />
          </div>
        }
      />

      {!isPro ? (
        <Card className="mb-4 border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">{t.templates.freeLimitTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.templates.freeLimitBody}
              </p>
            </div>
            <Button size="sm" onClick={() => requestUpgrade("template")}>
              {t.templates.upgradeToUnlock}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">{t.common.loading}</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <LayoutTemplate className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">{t.templates.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((template) => {
            const unlocked = isUnlocked(template);
            return (
              <Card key={template.id} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{template.title}</CardTitle>
                    {template.is_pro_only ? (
                      <Badge>
                        <Lock className="me-1 h-3 w-3" />
                        {t.templates.pro}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">{t.templates.basic}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {template.category || t.common.none}
                  </p>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm text-muted-foreground">
                    {template.description}
                  </p>
                  {unlocked ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openTemplate(template)}
                    >
                      {t.templates.viewTemplate}
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-dashed p-3">
                      <p className="text-xs text-muted-foreground">
                        {t.templates.lockedBody}
                      </p>
                      <div className="space-y-1 opacity-40" aria-hidden>
                        {(template.content ?? "")
                          .split("\n")
                          .slice(0, 2)
                          .map((line, index) => (
                            <p key={index} className="truncate text-xs">
                              {line}
                            </p>
                          ))}
                      </div>
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => requestUpgrade("template")}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {t.templates.upgradeToUnlock}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => !open && setActive(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{active?.title}</DialogTitle>
          </DialogHeader>
          {active ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{active.description}</p>
              <div className="rounded-lg border bg-muted/40 p-4">
                <pre className="whitespace-pre-wrap text-sm">{active.content}</pre>
              </div>
              {!active.is_pro_only && !isPro ? (
                <p className="text-xs text-muted-foreground">
                  {t.templates.freeLimitBody}
                </p>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setActive(null)}>
              {t.common.close}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
    </RequireAuth>
  );
}
