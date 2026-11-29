# DataDojo — SQL Practice Platform

Practice SQL with **step-by-step execution**, a **95-question bank**, per-user progress, and an **admin** question publisher.

Live engine: **PostgreSQL** (Vercel `/api/sql/run` + isolated transactions). Auth & progress: **Supabase**. sql.js remains only for client-side step visualization / offline fallback.

## Live URL

**https://sql-practice-platform-self.vercel.app**

## Setup

```bash
npm install
cp .env.example .env.local
# Fill VITE_SUPABASE_* and DATABASE_URL
```

1. Create a Supabase project.
2. Run migrations in the SQL editor: `001_init.sql`, then `002_*`, then [`004_question_datasets.sql`](supabase/migrations/004_question_datasets.sql).
3. Set env vars (see `.env.example`). Put `DATABASE_URL` only on the server (Vercel project settings).
4. Create a demo user in Supabase Auth if you want `demo@querylab.app` / `demo123`.

### Run locally

```bash
npm run dev
```

For the SQL + Python APIs locally, run Vercel’s serverless runtime:

```bash
pip install -r requirements.txt   # pandas for /api/python/run
npx vercel dev
```

- `/api/sql/run` — live PostgreSQL (needs `DATABASE_URL`)
- `/api/python/run` — real CPython + pandas (needs `python3` + requirements)
- Without those, the UI falls back to **sql.js** / in-browser **Pyodide**

### Deploy

```bash
npx vercel --prod --yes
```

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (or legacy `VITE_SUPABASE_ANON_KEY`), and `DATABASE_URL` in the Vercel project.

## Architecture

- **Auth**: Supabase email/password (local hashed accounts if Supabase env is missing; guest mode available).
- **Progress / premium / custom questions**: Supabase tables with RLS (localStorage fallback).
- **SQL run**: `POST /api/sql/run` seeds practice tables, runs the query in a transaction, returns results, then **ROLLBACK** (no cross-run pollution).
- **Dialect UI**: PostgreSQL (live) or MySQL (translated → Postgres before execute).
- **Pandas / PySpark tabs**: JS teaching stubs — not real CPython/Spark.

## Accounts

- Sign up with your own email; progress syncs when Supabase is configured.
- Optional demo: `demo@querylab.app` / `demo123` (must exist in Auth or use local signup).
- **Admin:** `arjunpathak2018@gmail.com` (`ADMIN_EMAILS` in `src/config.ts`).

## Features

- Shared practice tables (`employees`, `orders`, …)
- Challenge auto-check vs reference solution (order-insensitive unless `ORDER BY` is present)
- Execution trace: CTEs → JOIN → WHERE → aggregation → SELECT → ORDER BY → final
- Sandbox for free practice (still isolated per Run)
- Admin: **Add question** then **Add dataset (CSV)** (one CSV = one table per question)
