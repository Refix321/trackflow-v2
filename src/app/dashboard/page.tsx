"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  FolderKanban,
  ListChecks,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { useAppData } from "@/components/providers/DataProvider";
import { useUpgrade } from "@/components/providers/UpgradeProvider";
import { ACTIVE_PROJECT_STATUSES } from "@/lib/types";

function formatUsd(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function DashboardPage() {
  const { t, locale } = useLocale();
  const { profile } = useProfile();
  const { projects, tasks, revenue, loading } = useAppData();
  const { requestUpgrade } = useUpgrade();

  const activeProjects = useMemo(
    () => projects.filter((p) => ACTIVE_PROJECT_STATUSES.includes(p.status)),
    [projects]
  );

  const completedTasks = useMemo(
    () => tasks.filter((task) => task.is_completed).length,
    [tasks]
  );

  const completionRate =
    tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);

  const totalRevenue = useMemo(
    () => revenue.reduce((sum, log) => sum + Number(log.amount_usd), 0),
    [revenue]
  );

  const statusLabel =
    profile?.subscription_status === "active"
      ? t.status.active
      : profile?.subscription_status === "canceled"
        ? t.status.canceled
        : t.status.free;

  const stats = [
    {
      label: t.dashboard.activeProjects,
      value: String(activeProjects.length),
      icon: FolderKanban,
    },
    {
      label: t.dashboard.completionRate,
      value: `${completionRate}%`,
      icon: ListChecks,
    },
    {
      label: t.dashboard.monthlyRevenue,
      value: formatUsd(totalRevenue, locale),
      icon: Wallet,
    },
  ];

  return (
    <RequireAuth>
    <AppShell>
      <PageHeader
        title={t.dashboard.title}
        subtitle={t.dashboard.subtitle}
        actions={
          <>
            <Badge
              variant={
                profile?.subscription_status === "active" ? "default" : "secondary"
              }
              className="h-9 px-3"
            >
              {t.dashboard.subscription}: {statusLabel}
            </Badge>
            {profile?.subscription_status !== "active" ? (
              <Button onClick={() => requestUpgrade("project")}>
                {t.dashboard.upgradeCta}
                <ArrowUpRight className="h-4 w-4 rtl:rotate-180" />
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="text-2xl font-semibold tabular-nums">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {profile?.subscription_status !== "active" ? (
        <Card className="mt-4 border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">{t.dashboard.quickUpgrade}</p>
              <p className="text-sm text-muted-foreground">
                {t.pricing.proSubtitle}
              </p>
            </div>
            <Button onClick={() => requestUpgrade("project")}>
              {t.dashboard.upgradeCta}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">
              {t.projects.title}
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/projects">{t.dashboard.viewAll}</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">{t.common.loading}</p>
            ) : projects.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <p className="font-medium">{t.dashboard.noProjects}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t.dashboard.noProjectsHint}
                </p>
                <Button asChild size="sm" className="mt-4">
                  <Link href="/projects">{t.projects.newProject}</Link>
                </Button>
              </div>
            ) : (
              projects.slice(0, 4).map((project) => (
                <div key={project.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-medium">{project.title}</span>
                    <Badge variant="secondary">
                      {project.status === "planning"
                        ? t.projects.planning
                        : project.status === "in_progress"
                          ? t.projects.inProgress
                          : t.projects.launched}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <Progress
                      value={
                        tasks.length === 0
                          ? 0
                          : (tasks.filter(
                              (task) =>
                                task.project_id === project.id && task.is_completed
                            ).length /
                              Math.max(
                                1,
                                tasks.filter((task) => task.project_id === project.id)
                                  .length
                              )) *
                            100
                      }
                      className="h-1.5"
                    />
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatUsd(Number(project.monthly_target), locale)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">{t.dashboard.recentActivity}</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/tasks">{t.dashboard.viewAll}</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">{t.common.loading}</p>
            ) : tasks.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <p className="font-medium">{t.dashboard.noTasks}</p>
                <Button asChild size="sm" className="mt-4">
                  <Link href="/tasks">{t.tasks.newTask}</Link>
                </Button>
              </div>
            ) : (
              tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${
                      task.is_completed
                        ? "text-emerald-500"
                        : "text-muted-foreground"
                    }`}
                  />
                  <span
                    className={`truncate text-sm ${
                      task.is_completed ? "line-through opacity-60" : ""
                    }`}
                  >
                    {task.title}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-primary" />
            {t.revenue.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {revenue.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.revenue.emptyHint}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {revenue.slice(0, 3).map((log) => (
                <div key={log.id} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{log.month_label}</p>
                  <p className="text-lg font-semibold">
                    {formatUsd(Number(log.amount_usd), locale)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
    </RequireAuth>
  );
}
