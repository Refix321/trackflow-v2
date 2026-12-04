"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/integrations/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useProfile } from "@/components/providers/ProfileProvider";
import { LanguageSelector } from "@/components/LanguageSelector";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LayoutTemplate,
  Menu,
  Tags,
  UserCircle,
  Wallet,
  X,
} from "lucide-react";

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  tasks: ListChecks,
  revenue: Wallet,
  templates: LayoutTemplate,
  account: UserCircle,
} as const;

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useLocale();
  const pathname = usePathname();

  const items = [
    { href: "/dashboard", label: t.nav.dashboard, icon: NAV_ICONS.dashboard },
    { href: "/projects", label: t.nav.projects, icon: NAV_ICONS.projects },
    { href: "/tasks", label: t.nav.tasks, icon: NAV_ICONS.tasks },
    { href: "/revenue", label: t.nav.revenue, icon: NAV_ICONS.revenue },
    { href: "/templates", label: t.nav.templates, icon: NAV_ICONS.templates },
    { href: "/account", label: t.nav.account, icon: NAV_ICONS.account },
  ];

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

function BrandMark() {
  const { t } = useLocale();
  return (
    <Link href="/dashboard" className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
        T
      </span>
      <span className="text-lg font-semibold tracking-tight">{t.app.name}</span>
    </Link>
  );
}

function SignOutButton({ full }: { full?: boolean }) {
  const { t } = useLocale();
  const router = useRouter();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={full ? "w-full justify-start" : undefined}
      onClick={() => void handleSignOut()}
    >
      <Tags className="h-4 w-4 rotate-90" />
      {t.nav.signOut}
    </Button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const { profile } = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <BrandMark />
          <div className="flex items-center gap-1">
            <LanguageSelector />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.nav.openMenu}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
        {mobileOpen ? (
          <nav
            aria-label={t.nav.openMenu}
            className="flex flex-col gap-1 border-t p-3"
          >
            <NavItems onNavigate={() => setMobileOpen(false)} />
            <div className="mt-2 border-t pt-2">
              <SignOutButton full />
            </div>
          </nav>
        ) : null}
      </header>

      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-e bg-sidebar p-4 lg:flex">
          <div className="px-2 py-3">
            <BrandMark />
          </div>
          <nav aria-label="Main" className="mt-4 flex flex-1 flex-col gap-1">
            <NavItems />
          </nav>
          <div className="border-t pt-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm transition-colors hover:bg-accent"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {(profile?.name || profile?.email || "?")
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {profile?.name || profile?.email}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {profile?.subscription_status === "active"
                        ? t.status.active
                        : t.status.free}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <DropdownMenuLabel>{profile?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/account">{t.nav.account}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void supabase.auth.signOut()}>
                  {t.nav.signOut}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
