# Project memory

## Product intent & audience

- **TrackFlow**: freelancer/solo-creator productivity SaaS for tracking projects, tasks, and revenue.
- Freemium model: free tier (1 active project, 10 tasks) enforced server-side; Pro tier via Stripe checkout; Pro-gated content (e.g., premium templates).
- Multilingual: 5 supported languages including Arabic with RTL layout support.

## Brand personality & voice

- Friendly, approachable (e.g., friendly error page); productivity-tool tone, not corporate.

## Visual design & UX direction

- Next.js App Router with Tailwind CSS v4 (`@tailwindcss/oxide`).
- Navigation shell: desktop sidebar + mobile menu; dark mode support.
- Shared UI kit: buttons, cards, dialogs, forms, menus.
- Pricing page connects to upgrade/checkout flow.

## Decisions, constraints & rationale

- Database: Supabase, already integrated — never re-provision, reconnect, or edit integration files (protected).
- Five tables: profiles, projects, tasks, revenue logs, templates; template library seeded with 10 playbooks (6 free, 4 Pro-only).
- Row-level security: each signed-in user sees only their own data; profiles auto-created on signup.
- Plan limits (1 project, 10 tasks) enforced server-side, not client-side only.
- Auth: email/password sign-in; route guards on protected pages.
- Build requires stand-in `DATABASE_URL`-style env values in sandbox because Supabase client constructors throw on empty URLs during build-time page-data collection; real values exist in hosted runtime.
- Production build passes; all pages compile.

## Open questions & assumptions

- Stripe keys not yet added; checkout activates automatically once provided.
- Assume hosted runtime supplies real Supabase env vars; sandbox uses stand-ins.