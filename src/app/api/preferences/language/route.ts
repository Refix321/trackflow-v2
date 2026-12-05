import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/integrations/supabase/server";
import { updatePreferredLanguage } from "@/lib/data";
import { isLocale } from "@/i18n/config";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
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

  const body = (await request.json().catch(() => null)) as {
    locale?: string;
  } | null;

  if (!body?.locale || !isLocale(body.locale)) {
    return NextResponse.json({ error: "invalid_locale" }, { status: 400 });
  }

  await updatePreferredLanguage(user.id, body.locale);

  return NextResponse.json({ ok: true, locale: body.locale });
}
