# TrackFlow — Project Guide

TrackFlow is a multilingual SaaS web application for managing side projects, digital
products, tasks, monthly revenue logs, and reusable templates. It ships with a limited
free plan and a recurring **$9/month USD** Pro subscription.

## Tech Stack

- **Next.js 15** (App Router, React 19, Turbopack)
- **TypeScript**, **TailwindCSS 4**, **Radix UI** + **shadcn/ui** components
- **Nubase-compatible backend** via `@supabase/supabase-js` (auth + Postgres + RLS)
- **Stripe** (`stripe` v14) for recurring monthly billing and webhook processing
- **lucide-react** icons, **sonner** toasts, **recharts** available for charts

## Directory Structure

```
src/
  app/
    page.tsx                  Marketing/home page with feature + plan overview
    login/ signup/            Authentication pages
    dashboard/                Overview: active projects, completion rate, revenue, plan badge
    projects/                 Projects CRUD + status/category filters
    tasks/                    Tasks CRUD + priority/due-date/completion
    revenue/                  Revenue logs, monthly summary, CSV export
    templates/                Template library with locked previews
    pricing/                  Free vs Pro plan comparison and checkout entry
    account/                  Profile, language preference, plan status
    api/
      stripe/checkout/        Creates the Stripe subscription Checkout Session
      stripe/webhook/         Signature-verified webhook -> subscription_status
      export/                 CSV export (Pro only)
      preferences/language/   Persists preferred_language to the profile
      billing/status/         Reconciles subscription status with Stripe
  components/
    AppShell.tsx              Top navigation, language selector, plan badge
    LanguageSelector.tsx      Locale switcher (writes to profile + browser storage)
    RequireAuth.tsx           Client-side route guard for signed-in pages
    UpgradeModal.tsx          Plan comparison + upgrade CTA
    PageHeader.tsx            Shared page title/subtitle/actions block
    providers/
      AppProviders.tsx        Composes the provider tree
      LocaleProvider.tsx      Locale state, document dir/lang, dictionary
      ProfileProvider.tsx     Session + profile loading
      DataProvider.tsx        Projects, tasks, revenue, templates, reload
      UpgradeProvider.tsx     Upgrade modal state and Stripe checkout trigger
  i18n/
    config.ts                 Locale list, direction metadata
    index.ts                  Dictionary registry and storage key
    messages/{en,ar,es,fr,tr}.ts  Full translation dictionaries
  lib/
    plans.ts                  Free-plan limits and capability checks
    data.ts                   Server-side data access via supabaseAdmin
    auth.ts                   Server-side authenticated user helper
    stripe.ts                 Stripe client factory and app URL resolution
    types.ts                  Domain types
  integrations/supabase/      Protected client.ts / server.ts / types.ts
```

## Core Systems

### 1. Internationalization & Direction

Five locales are supported: `en`, `ar` (RTL), `es`, `fr`, `tr`.

- `LocaleProvider` owns the active locale, sets `document.documentElement.dir`
  (`rtl` for Arabic, `ltr` otherwise) and `lang`.
- The choice is persisted to **browser storage** (`trackflow.locale`) and to the
  **user profile** (`users.preferred_language`).
- On first sign-in the stored profile language is applied; afterwards the explicit
  in-app choice wins, so switching never gets reverted by a reload.
- Layout uses Tailwind logical properties (`ms-`, `me-`, `ps-`, `start-`, `end-`)
  so every screen mirrors correctly in Arabic without duplicated styles.

### 2. Authentication

Nubase Auth handles registration, sign-in, and session persistence through the
protected `src/integrations/supabase/client.ts`. Two database triggers on
`auth.users` run automatically:

- `on_auth_user_created_confirm` — confirms the email so the account is usable.
- `on_auth_user_created` — creates the matching `public.users` profile row.

Protected pages are wrapped in `RequireAuth`, which redirects to `/login` when
there is no session.

### 3. Data Model

| Table | Columns |
| --- | --- |
| `users` | `id` (FK → `auth.users`), `email`, `name`, `preferred_language`, `subscription_status` (`free`/`active`/`canceled`), `billing_customer_id`, `created_at` |
| `projects` | `id`, `user_id`, `title`, `category`, `status` (`planning`/`in_progress`/`launched`), `monthly_target`, `created_at` |
| `tasks` | `id`, `project_id`, `user_id`, `title`, `priority` (`low`/`medium`/`high`), `due_date`, `is_completed`, `created_at` |
| `revenue_logs` | `id`, `project_id`, `user_id`, `amount_usd`, `month_label`, `notes`, `created_at` |
| `templates` | `id`, `title`, `description`, `category`, `content`, `is_pro_only`, `created_at` |

Row Level Security is enabled on every table. Users can only read and write their
own rows; templates are readable by any authenticated user.

### 4. Free Plan Limits vs Pro

`src/lib/plans.ts` is the single source of truth for limits:

| Capability | Free | Pro ($9/month USD) |
| --- | --- | --- |
| Active projects | 1 | Unlimited |
| Tasks (total) | 10 | Unlimited |
| Templates | 2 basic; Pro ones locked | All, plus new monthly additions |
| Data export | Not available | CSV export |
| Monthly summary | Not available | Full summary |

Limits are enforced **in two places**:

1. **Client-side** — the UI checks the limit before opening a form and shows the
   `UpgradeModal` with a plan comparison and the specific reason.
2. **Database-side** — the `enforce_free_plan_limits` trigger rejects a second
   active project or an eleventh task for free accounts, so the limit cannot be
   bypassed by calling the API directly. The client catches this error and
   routes to the same upgrade modal.

A project counts as *active* when its status is `planning` or `in_progress`.
Launched projects do not count against the limit.

### 5. Billing & Subscription Lifecycle

- **Checkout** — `POST /api/stripe/checkout` creates a Stripe Checkout Session in
  `subscription` mode for a $9 USD monthly price, attaches the `user_id` as
  metadata, and redirects the browser to Stripe.
- **Webhook** — `POST /api/stripe/webhook` verifies the Stripe signature and
  updates `users.subscription_status`:
  - `checkout.session.completed` → `active`
  - `customer.subscription.updated` (`active`/`trialing`) → `active`
  - `customer.subscription.deleted` → `canceled`
  - `invoice.payment_failed` → `free`
  - `invoice.paid` → `active`
- **Reconciliation** — `GET /api/billing/status` reads the live Stripe
  subscription so the UI settles correctly even if the webhook is delayed.
- `users.billing_customer_id` is stored on the profile so the customer is reused
  across checkouts.

## Development Conventions

- Server-only code (`supabaseAdmin`, `DATABASE_SERVICE_ROLE_KEY`) lives **only**
  in API route handlers and `src/lib/data.ts`. Client components import
  exclusively from `@/integrations/supabase/client`.
- All user-facing strings come from the i18n dictionaries — never hardcode copy
  in components.
- New user-facing strings must be added to **all five** dictionaries.
- Use logical CSS utilities so RTL works without extra rules.
- Stripe keys (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) are server-only and
  must never be prefixed with `NEXT_PUBLIC_`.

## Current Implementation Status

**Implemented:** multi-language UI with dynamic RTL/LTR, Nubase Auth with
auto-created profiles, dashboard metrics, projects/tasks/revenue CRUD, template
library with locked previews, free-plan enforcement (client + database), upgrade
modal, pricing page with plan comparison, Stripe checkout, webhook-driven
subscription status, CSV export, and monthly summary for Pro accounts.

**Requires operator configuration:**

- Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` to enable live billing.
- Point the Stripe webhook endpoint at `/api/stripe/webhook` and subscribe to
  `checkout.session.completed`, `customer.subscription.*`, and `invoice.*`.
- `NEXT_PUBLIC_STRIPE_URL` / `NEXT_PUBLIC_APP_URL` must point at the deployed
  origin so Stripe redirects land correctly.

## Maintenance Log

- **2026-12-02** — Initial TrackFlow implementation: i18n (5 locales + RTL),
  auth, dashboard, projects/tasks/revenue, templates, free-plan enforcement,
  Stripe subscription checkout and webhook handling, CSV export.
