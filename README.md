# PawPal

**PawPal** is a pet adoption and care platform that helps people find companions, learn how to care for them, and stay organized—from browsing adoptable pets to booking visits and keeping health records in one place.

Built by [S. M. Apurbo](https://smapurbo.com).

---

## What you can do

- **Adopt** — Browse pets, view profiles, and submit adoption applications
- **Learn** — Explore articles and resources on pet care and wellness
- **Plan** — Schedule meet-and-greet and vet appointments
- **Stay prepared** — Store emergency contacts and pet medical records
- **Connect** — Real-time chat with other pet owners

---

## Tech stack

| Layer | Technologies |
|--------|----------------|
| **Web** | React, Vite, Tailwind CSS, TanStack Query |
| **API** | Node.js, Express, Passport sessions, WebSocket |
| **Data** | Neon Postgres, Drizzle ORM, Prisma (auth routes) |

**Monorepo layout:** `apps/web` (frontend), `apps/api` (backend), `packages/shared` (shared types and schema).

---

## Development

### Prerequisites

- Node.js 20+
- npm
- Neon Postgres (optional for local dev—the API can use in-memory storage without `DATABASE_URL`)

### Environment

Copy the example env files and fill in secrets locally—never commit `.env` files.

| App | File | Notes |
|-----|------|--------|
| API | `apps/api/.env` | `PORT`, `DATABASE_URL`, `SESSION_SECRET` — see `apps/api/env.example` |
| Web | `apps/web/.env` | Only `VITE_*` variables — see `apps/web/env.example` |

In development, Vite proxies `/api` and `/ws` to the API on port 5000.

### Commands

```bash
# Install dependencies (web + api)
npm run install:all

# Run web + API in dev mode
npm run dev
```

- Web: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:5000](http://localhost:5000)

```bash
# Production build and start
npm run build
npm run start

# Apply pending database migrations (requires DATABASE_URL)
npm run db:migrate

# Quality gate — the same checks CI runs
npm run check     # typecheck both apps
npm run lint
npm test          # authorization, payment and upload regression suite

# Seed demo data. Refuses to run against production: these accounts share a
# published password.
npm run seed
```

Schema changes are numbered SQL files in `apps/api/migrations`, applied once
each and recorded in a `schema_migrations` table. There is no `db:push`:
`drizzle-kit push` resolves schema drift destructively, with no review step and
no rollback, which is not something to point at a live database.

---

## Deploying

The web app is static (Vercel); the API is a long-running Node server with a
WebSocket, so it needs a Node host (Render), not Vercel.

### 1. API — Render

`render.yaml` at the repo root is a blueprint covering all of this. Manually:

| Setting | Value |
|---|---|
| Root directory | repo root (**not** `apps/api`) |
| Build | `npm --prefix apps/api ci && npm --prefix apps/api run build` |
| Start | `npm --prefix apps/api run start` |
| Health check | `/api/health` |
| Node version | from `.nvmrc` (24) |

Root directory must be the repo root: the build aliases `@pawpal/shared` to
`../../packages/shared`, which does not resolve from inside `apps/api`.

Required environment variables — the API **refuses to boot** without them, and
reports all problems at once:

| Variable | Notes |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Postgres. Missing it used to silently fall back to in-memory storage. |
| `SESSION_SECRET` | ≥32 chars. `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `CHAT_TICKET_SECRET` | ≥32 chars, distinct from `SESSION_SECRET`. |
| `WEB_ORIGIN` | Comma-separated allowed browser origins, e.g. the Vercel domain. Drives CORS **and** the CSRF origin check — a wrong value shows up as 403 on every POST. |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Image storage. |

Then, once per environment:

```bash
npm run db:migrate
ADMIN_USERNAME=... ADMIN_EMAIL=... ADMIN_PASSWORD=... \
  npm --prefix apps/api run create-admin
```

There is no default admin account. One used to be created automatically with
the password `admin` whenever the users table was empty.

### 2. Web — Vercel

1. Import the repo with **root directory `apps/web`**. The Vite preset is correct.
2. In `apps/web/vercel.json`, replace `YOUR-API-HOST` with the Render hostname
   (e.g. `pawpal-api.onrender.com`) — no scheme, no trailing slash — and commit.
   The status-200 rewrite proxies `/api/*` so the browser stays on one origin
   and the session cookie keeps working.
3. Set `VITE_WS_URL=wss://<api-host>/ws`. Required: Vercel rewrites do not carry
   WebSockets, so the chat connects to Render directly. Without it the chat
   silently fails while the rest of the site works.
4. Deploy, then check `https://<your-site>/api/health` returns JSON.

Uploaded images go to Cloudinary, not to either host's disk.

---

## Security

Do not commit `.env` files, database URLs, or other secrets. Use the `env.example` files as templates only.

The API enforces: cookie sessions regenerated on login and destroyed on logout,
rate limits on login/registration/contact/uploads/payments, security headers
and a CSP, a CSRF origin check on state-changing requests, magic-byte
validation on uploads, and an append-only audit trail on payments. `npm test`
is the regression net for all of it; CI runs it on every push.

---

## License

**All rights reserved.**

Copyright © 2026 [S. M. Apurbo](https://smapurbo.com).

This repository and its contents are proprietary. You may not copy, modify, distribute, sublicense, or use any part of this project without prior written permission from the copyright holder.
