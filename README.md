# TrackFlow

A multilingual SaaS application for managing side projects, digital products, tasks,
monthly revenue logs, and reusable templates — with a limited free plan and a
recurring **$9/month USD** Pro subscription.

## Features

- **Multi-language UI** — English, Arabic (RTL), Spanish, French, Turkish. The language
  selector lives in the top navigation, switches instantly, and persists to both browser
  storage and the user profile. Document direction flips automatically for Arabic.
- **Authentication** — register and sign in; a profile row is created automatically.
- **Dashboard** — active project count, task completion rate, logged monthly revenue in
  USD, subscription badge, and a quick upgrade action.
- **Projects, Tasks, Revenue** — full create/edit/delete with filtering, priorities,
  due dates, statuses, and monthly revenue logging.
- **Template library** — searchable templates; free users reach 2 basic ones, Pro
  templates show as locked previews.
- **Free plan limits** — 1 active project and 10 tasks, enforced in the UI *and* in the
  database, with a clear upgrade modal showing the plan comparison.
- **Pro ($9/month USD)** — unlimited projects and tasks, every template, monthly
  summaries, and CSV export.
- **Stripe billing** — hosted checkout plus a signature-verified webhook that keeps
  `subscription_status` (`free` / `active` / `canceled`) in sync automatically.

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

The database and publishable keys are already configured. To enable live billing add:

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Server-side Stripe API key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `/api/stripe/webhook` |
| `NEXT_PUBLIC_STRIPE_URL` / `NEXT_PUBLIC_APP_URL` | Public origin used for Stripe redirects |

Configure the Stripe webhook endpoint at `/api/stripe/webhook` and subscribe it to
`checkout.session.completed`, `customer.subscription.created`,
`customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`,
and `invoice.payment_failed`.

See `CLAUDE.md` for the full architecture, data model, and free-plan enforcement notes.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

---

# Ottercloud development base image

Image Center Git source: this repository, context `.`, Dockerfile `docker/zoer-base.Dockerfile`. Build the base before the Agent runtime image from `OtterMind/zoer-agent/docker/k8s/Dockerfile`.

The base contains system development tools and this template with locked dependencies under `/opt/zoer-template`. It does not contain Agent program code or application secrets. `.dockerignore` excludes Git credentials, local env files, build output and local dependencies. The checked-out template commit is recorded by Ottercloud's build record.
