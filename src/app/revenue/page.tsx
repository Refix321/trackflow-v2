"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { useAppData } from "@/components/providers/DataProvider";
import { useUpgrade } from "@/components/providers/UpgradeProvider";
import { supabase } from "@/integrations/supabase/client";
import type { RevenueLog } from "@/lib/types";

function formatUsd(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function currentMonthLabel() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function RevenuePage() {
  const { t, locale } = useLocale();
  const { session, profile } = useProfile();
  const { revenue, projects, reload, loading } = useAppData();
  const { requestUpgrade } = useUpgrade();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RevenueLog | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RevenueLog | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [projectId, setProjectId] = useState("");
  const [amount, setAmount] = useState("");
  const [monthLabel, setMonthLabel] = useState(currentMonthLabel());
  const [notes, setNotes] = useState("");

  const isPro = profile?.subscription_status === "active";

  const projectTitles = useMemo(
    () => new Map(projects.map((project) => [project.id, project.title])),
    [projects]
  );

  const total = useMemo(
    () => revenue.reduce((sum, log) => sum + Number(log.amount_usd), 0),
    [revenue]
  );

  const thisMonthTotal = useMemo(() => {
    const label = currentMonthLabel();
    return revenue
      .filter((log) => log.month_label === label)
      .reduce((sum, log) => sum + Number(log.amount_usd), 0);
  }, [revenue]);

  const byProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of revenue) {
      map.set(
        log.project_id,
        (map.get(log.project_id) ?? 0) + Number(log.amount_usd)
      );
    }
    return Array.from(map.entries());
  }, [revenue]);

  function openCreate() {
    setEditing(null);
    setProjectId(projects[0]?.id ?? "");
    setAmount("");
    setMonthLabel(currentMonthLabel());
    setNotes("");
    setFormOpen(true);
  }

  function openEdit(log: RevenueLog) {
    setEditing(log);
    setProjectId(log.project_id);
    setAmount(String(log.amount_usd));
    setMonthLabel(log.month_label);
    setNotes(log.notes ?? "");
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!session?.user || !projectId) return;

    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from("revenue_logs")
          .update({
            project_id: projectId,
            amount_usd: Number(amount) || 0,
            month_label: monthLabel.trim() || currentMonthLabel(),
            notes: notes.trim() || null,
          })
          .eq("id", editing.id);
        if (error) throw error;
        toast.success(t.common.save);
      } else {
        const { error } = await supabase.from("revenue_logs").insert({
          user_id: session.user.id,
          project_id: projectId,
          amount_usd: Number(amount) || 0,
          month_label: monthLabel.trim() || currentMonthLabel(),
          notes: notes.trim() || null,
        });
        if (error) throw error;
        toast.success(t.revenue.createLog);
      }
      setFormOpen(false);
      await reload();
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const { error } = await supabase
      .from("revenue_logs")
      .delete()
      .eq("id", deleteTarget.id);
    if (error) {
      toast.error(t.auth.genericError);
    } else {
      toast.success(t.common.delete);
      await reload();
    }
    setDeleteTarget(null);
  }

  async function handleExport() {
    if (!isPro) {
      requestUpgrade("export");
      return;
    }
    if (!session?.access_token) return;

    setExporting(true);
    try {
      const response = await fetch("/api/export", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!response.ok) {
        requestUpgrade("export");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `trackflow-export-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(t.revenue.exportTitle);
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setExporting(false);
    }
  }

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader
        title={t.revenue.title}
        subtitle={t.revenue.subtitle}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void handleExport()}
              disabled={exporting}
            >
              <Download className="h-4 w-4" />
              {t.revenue.export}
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t.revenue.newLog}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">{t.revenue.total}</p>
              <p className="text-2xl font-semibold tabular-nums">
                {formatUsd(total, locale)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">
              {t.dashboard.thisMonth}
            </p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatUsd(thisMonthTotal, locale)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">{t.revenue.perProject}</p>
            <p className="text-2xl font-semibold tabular-nums">
              {byProject.length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base">{t.revenue.title}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-4 text-sm text-muted-foreground">{t.common.loading}</p>
          ) : revenue.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">{t.revenue.emptyHint}</p>
          ) : (
            <div className="divide-y">
              {revenue.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center gap-3 p-3 sm:p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {projectTitles.get(log.project_id) ?? "—"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {log.month_label}
                      {log.notes ? ` · ${log.notes}` : ""}
                    </p>
                  </div>
                  <span className="tabular-nums text-sm font-semibold">
                    {formatUsd(Number(log.amount_usd), locale)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(log)}
                    aria-label={t.common.edit}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(log)}
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base">{t.revenue.monthSummary}</CardTitle>
        </CardHeader>
        <CardContent>
          {isPro ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {byProject.map(([id, value]) => (
                <div key={id} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">
                    {projectTitles.get(id) ?? "—"}
                  </p>
                  <p className="text-lg font-semibold tabular-nums">
                    {formatUsd(value, locale)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
              <p className="font-medium">{t.revenue.exportUpgrade}</p>
              <Button size="sm" onClick={() => requestUpgrade("summary")}>
                {t.dashboard.upgradeCta}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? t.revenue.editLog : t.revenue.createLog}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rev-project">{t.tasks.project}</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger id="rev-project">
                  <SelectValue placeholder={t.tasks.allProjects} />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rev-amount">{t.revenue.amount}</Label>
              <Input
                id="rev-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rev-month">{t.revenue.monthLabel}</Label>
              <Input
                id="rev-month"
                type="month"
                value={monthLabel}
                onChange={(event) => setMonthLabel(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rev-notes">
                {t.revenue.notes} ({t.common.optional})
              </Label>
              <Textarea
                id="rev-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t.revenue.notesPlaceholder}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setFormOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? t.common.saving : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.revenue.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.revenue.deleteBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              {t.common.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
    </RequireAuth>
  );
}
