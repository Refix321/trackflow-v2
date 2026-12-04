"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { Task, TaskPriority } from "@/lib/types";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

export default function TasksPage() {
  const { t } = useLocale();
  const { session, profile } = useProfile();
  const { tasks, projects, reload, loading } = useAppData();
  const { requestUpgrade } = useUpgrade();

  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");

  const projectTitles = useMemo(
    () => new Map(projects.map((project) => [project.id, project.title])),
    [projects]
  );

  const filtered = useMemo(
    () =>
      tasks.filter((task) => {
        if (projectFilter !== "all" && task.project_id !== projectFilter)
          return false;
        if (priorityFilter !== "all" && task.priority !== priorityFilter)
          return false;
        if (statusFilter === "done" && !task.is_completed) return false;
        if (statusFilter === "open" && task.is_completed) return false;
        return true;
      }),
    [tasks, projectFilter, priorityFilter, statusFilter]
  );

  function openCreate() {
    if (projects.length === 0) {
      toast.error(t.tasks.emptyHint);
      return;
    }
    if (profile?.subscription_status !== "active" && tasks.length >= 10) {
      requestUpgrade("task");
      return;
    }
    setEditing(null);
    setTitle("");
    setProjectId(projects[0]?.id ?? "");
    setPriority("medium");
    setDueDate("");
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setTitle(task.title);
    setProjectId(task.project_id);
    setPriority(task.priority);
    setDueDate(task.due_date ?? "");
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!session?.user || !title.trim() || !projectId) return;

    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase
          .from("tasks")
          .update({
            title: title.trim(),
            project_id: projectId,
            priority,
            due_date: dueDate || null,
          })
          .eq("id", editing.id);
        if (error) throw error;
        toast.success(t.common.save);
      } else {
        const { error } = await supabase.from("tasks").insert({
          user_id: session.user.id,
          project_id: projectId,
          title: title.trim(),
          priority,
          due_date: dueDate || null,
        });
        if (error) {
          if (error.message.includes("free_plan_task_limit_reached")) {
            setFormOpen(false);
            requestUpgrade("task");
            return;
          }
          throw error;
        }
        toast.success(t.tasks.createTask);
      }
      setFormOpen(false);
      await reload();
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setSaving(false);
    }
  }

  async function toggleComplete(task: Task) {
    const { error } = await supabase
      .from("tasks")
      .update({ is_completed: !task.is_completed })
      .eq("id", task.id);
    if (error) {
      toast.error(t.auth.genericError);
      return;
    }
    await reload();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const { error } = await supabase.from("tasks").delete().eq("id", deleteTarget.id);
    if (error) {
      toast.error(t.auth.genericError);
    } else {
      toast.success(t.common.delete);
      await reload();
    }
    setDeleteTarget(null);
  }

  const priorityLabel = (value: TaskPriority) =>
    value === "low" ? t.tasks.low : value === "high" ? t.tasks.high : t.tasks.medium;

  const priorityVariant = (value: TaskPriority) =>
    value === "high" ? "destructive" : value === "medium" ? "secondary" : "outline";

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader
        title={t.tasks.title}
        subtitle={t.tasks.subtitle}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t.tasks.newTask}
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="h-9 w-full sm:w-52">
            <SelectValue placeholder={t.tasks.allProjects} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.tasks.allProjects}</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="h-9 w-full sm:w-40">
            <SelectValue placeholder={t.tasks.priority} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.all}</SelectItem>
            {PRIORITIES.map((value) => (
              <SelectItem key={value} value={value}>
                {priorityLabel(value)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-full sm:w-40">
            <SelectValue placeholder={t.tasks.completed} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.all}</SelectItem>
            <SelectItem value="open">{t.tasks.markIncomplete}</SelectItem>
            <SelectItem value="done">{t.tasks.completed}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t.common.loading}</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
            <ListChecks className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">{t.tasks.empty}</p>
            <p className="text-sm text-muted-foreground">{t.tasks.emptyHint}</p>
            <Button size="sm" className="mt-2" onClick={openCreate}>
              {t.tasks.newTask}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {filtered.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 p-3 sm:p-4"
              >
                <Checkbox
                  checked={task.is_completed}
                  onCheckedChange={() => void toggleComplete(task)}
                  aria-label={task.is_completed ? t.tasks.markIncomplete : t.tasks.markComplete}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-medium ${
                      task.is_completed ? "line-through opacity-60" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {projectTitles.get(task.project_id) ?? "—"}
                    {task.due_date ? ` · ${task.due_date}` : ""}
                  </p>
                </div>
                <Badge variant={priorityVariant(task.priority)}>
                  {priorityLabel(task.priority)}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openEdit(task)}
                  aria-label={t.common.edit}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTarget(task)}
                  aria-label={t.common.delete}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? t.tasks.editTask : t.tasks.createTask}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="task-title">{t.tasks.taskTitle}</Label>
              <Input
                id="task-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t.tasks.taskTitlePlaceholder}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-project">{t.tasks.project}</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger id="task-project">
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
              <Label htmlFor="task-priority">{t.tasks.priority}</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as TaskPriority)}
              >
                <SelectTrigger id="task-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {priorityLabel(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due">{t.tasks.dueDate}</Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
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
            <AlertDialogTitle>{t.tasks.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.tasks.deleteBody}</AlertDialogDescription>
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
