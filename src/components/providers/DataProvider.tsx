"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useProfile } from "@/components/providers/ProfileProvider";
import { supabase } from "@/integrations/supabase/client";
import type { Project, RevenueLog, Task, Template } from "@/lib/types";

interface AppDataContextValue {
  projects: Project[];
  tasks: Task[];
  revenue: RevenueLog[];
  templates: Template[];
  loading: boolean;
  reload: () => Promise<void>;
  unlockedTemplateIds: string[];
  unlockTemplate: (templateId: string) => void;
}

const STORAGE_KEY = "trackflow.unlocked-templates";

const AppDataContext = createContext<AppDataContextValue | null>(null);

function readUnlocked(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { session } = useProfile();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [revenue, setRevenue] = useState<RevenueLog[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [unlockedTemplateIds, setUnlockedTemplateIds] = useState<string[]>([]);

  useEffect(() => {
    setUnlockedTemplateIds(readUnlocked());
  }, []);

  const reload = useCallback(async () => {
    if (!session?.user) {
      setProjects([]);
      setTasks([]);
      setRevenue([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [projectsResult, tasksResult, revenueResult, templatesResult] =
        await Promise.all([
          supabase
            .from("projects")
            .select("id,user_id,title,category,status,monthly_target,created_at")
            .order("created_at", { ascending: false }),
          supabase
            .from("tasks")
            .select(
              "id,project_id,user_id,title,priority,due_date,is_completed,created_at"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("revenue_logs")
            .select(
              "id,project_id,user_id,amount_usd,month_label,notes,created_at"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("templates")
            .select("id,title,description,category,content,is_pro_only,created_at")
            .order("created_at", { ascending: true }),
        ]);

      if (!projectsResult.error) setProjects((projectsResult.data ?? []) as Project[]);
      if (!tasksResult.error) setTasks((tasksResult.data ?? []) as Task[]);
      if (!revenueResult.error) setRevenue((revenueResult.data ?? []) as RevenueLog[]);
      if (!templatesResult.error) setTemplates((templatesResult.data ?? []) as Template[]);
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const unlockTemplate = useCallback((templateId: string) => {
    setUnlockedTemplateIds((current) => {
      if (current.includes(templateId)) return current;
      const next = [...current, templateId];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage may be unavailable; keep in-memory only.
      }
      return next;
    });
  }, []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      projects,
      tasks,
      revenue,
      templates,
      loading,
      reload,
      unlockedTemplateIds,
      unlockTemplate,
    }),
    [projects, tasks, revenue, templates, loading, reload, unlockedTemplateIds, unlockTemplate]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within DataProvider");
  }
  return context;
}
