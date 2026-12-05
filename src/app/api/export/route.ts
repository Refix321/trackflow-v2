import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { listProjects, listRevenueLogs, listTasks, getProfile } from "@/lib/data";
import { canExport } from "@/lib/plans";
import type { AccountStatus } from "@/lib/types";
export const dynamic = "force-dynamic";
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(rows: (string | number | boolean | null)[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const profile = await getProfile(user.id);
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  if (!canExport(profile.account_status as AccountStatus)) {
    return NextResponse.json({ error: "upgrade_required" }, { status: 403 });
  }

  const [projects, tasks, revenue] = await Promise.all([
    listProjects(user.id),
    listTasks(user.id),
    listRevenueLogs(user.id),
  ]);

  const projectTitles = new Map(projects.map((p) => [p.id, p.title]));

  const sections: string[] = [];

  sections.push(
    toCsv([
      ["Projects"],
      ["id", "title", "category", "status", "monthly_target_usd", "created_at"],
      ...projects.map((p) => [
        p.id,
        p.title,
        p.category,
        p.status,
        p.monthly_target,
        p.created_at,
      ]),
    ])
  );

  sections.push(
    toCsv([
      ["Tasks"],
      ["id", "title", "project", "priority", "due_date", "is_completed"],
      ...tasks.map((t) => [
        t.id,
        t.title,
        projectTitles.get(t.project_id) ?? t.project_id,
        t.priority,
        t.due_date,
        t.is_completed,
      ]),
    ])
  );

  sections.push(
    toCsv([
      ["RevenueLogs"],
      ["id", "project", "amount_usd", "month_label", "notes"],
      ...revenue.map((r) => [
        r.id,
        projectTitles.get(r.project_id) ?? r.project_id,
        r.amount_usd,
        r.month_label,
        r.notes,
      ]),
    ])
  );

  const csv = sections.join("\n\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="trackflow-export-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
