"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FolderKanban, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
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
import { ACTIVE_PROJECT_STATUSES, type Project, type ProjectStatus } from "@/lib/types";

const STATUSES: ProjectStatus[] = ["planning", "in_progress", "launched"];

export default function ProjectsPage() {
  const { t, locale } = useLocale();
  const { session, profile } = useProfile();
  const { projects, tasks, reload, loading } = useAppData();
  const { requestUpgrade } = useUpgrade();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [monthlyTarget, setMonthlyTarget] = useState("");

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          projects
            .map((project) => project.category)
            .filter((value): value is string => Boolean(value))
        )
      ),
    [projects]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== "all" && project.status !== statusFilter) return false;
      if (categoryFilter !== "all" && project.category !== categoryFilter)
        return false;
      if (
        term &&
        !project.title.toLowerCase().includes(term) &&
        !(project.category ?? "").toLowerCase().includes(term)
      )
        return false;
      return true;
    });
  }, [projects, statusFilter, categoryFilter, search]);

  const activeProjectCount = useMemo(
    () => projects.filter((p) => ACTIVE_PROJECT_STATUSES.includes(p.status)).length,
    [projects]
  );

  function openCreate() {
    if (
      profile?.subscription_status !== "active" &&
      activeProjectCount >= 1
    ) {
      requestUpgrade("project");
      return;
    }
    setEditing(null);
    setTitle("");
    setCategory("");
    setStatus("planning");
    setMonthlyTarget("");
    setFormOpen(true);
  }

  function openEdit(project: Project) {
    setEditing(project);
    setTitle(project.title);
    setCategory(project.category ?? "");
    setStatus(project.status);
    setMonthlyTarget(String(project.monthly_target ?? ""));
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!session?.user || !title.trim()) return;

    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from("projects")
          .update({
            title: title.trim(),
            category: category.trim() || null,
            status,
            monthly_target: Number(monthlyTarget) || 0,
          })
          .eq("id", editing.id);
        if (error) throw error;
        toast.success(t.common.save);
      } else {
        const { error } = await supabase.from("projects").insert({
          user_id: session.user.id,
          title: title.trim(),
          category: category.trim() || null,
          status,
          monthly_target: Number(monthlyTarget) || 0,
        });
        if (error) {
          if (error.message.includes("free_plan_project_limit_reached")) {
            setFormOpen(false);
            requestUpgrade("project");
            return;
          }
          throw error;
        }
        toast.success(t.projects.createProject);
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
      .from("projects")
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

  const statusLabel = (value: ProjectStatus) =>
    value === "planning"
      ? t.projects.planning
      : value === "in_progress"
        ? t.projects.inProgress
        : t.projects.launched;

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader
        title={t.projects.title}
        subtitle={t.projects.subtitle}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t.projects.newProject}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t.common.search}
          className="h-9 w-full sm:w-56"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-full sm:w-44">
            <SelectValue placeholder={t.projects.filterStatus} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.all}</SelectItem>
            {STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {statusLabel(value)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-9 w-full sm:w-44">
            <SelectValue placeholder={t.projects.filterCategory} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.all}</SelectItem>
            {categories.map((value) => (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t.common.loading}</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <FolderKanban className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">{t.projects.empty}</p>
            <p className="text-sm text-muted-foreground">{t.projects.emptyHint}</p>
            <Button size="sm" className="mt-2" onClick={openCreate}>
              {t.projects.newProject}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const projectTasks = tasks.filter(
              (task) => task.project_id === project.id
            );
            const done = projectTasks.filter((task) => task.is_completed).length;
            const progress =
              projectTasks.length === 0
                ? 0
                : Math.round((done / projectTasks.length) * 100);

            return (
              <Card key={project.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{project.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {project.category || t.common.none}
                      </p>
                    </div>
                    <Badge
                      variant={
                        project.status === "launched" ? "default" : "secondary"
                      }
                    >
                      {statusLabel(project.status)}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {done}/{projectTasks.length} {t.tasks.title.toLowerCase()}
                    </span>
                    <span className="tabular-nums">
                      {new Intl.NumberFormat(locale, {
                        style: "currency",
                        currency: "USD",
                      }).format(Number(project.monthly_target))}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => openEdit(project)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {t.common.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? t.projects.editProject : t.projects.createProject}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t.projects.projectName}</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t.projects.projectNamePlaceholder}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">
                {t.projects.category} ({t.common.optional})
              </Label>
              <Input
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder={t.projects.categoryPlaceholder}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">{t.projects.status}</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as ProjectStatus)}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {statusLabel(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target">{t.projects.monthlyTarget}</Label>
              <Input
                id="target"
                type="number"
                min="0"
                step="0.01"
                value={monthlyTarget}
                onChange={(event) => setMonthlyTarget(event.target.value)}
                placeholder="0"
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
            <AlertDialogTitle>{t.projects.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.projects.deleteBody}</AlertDialogDescription>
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
