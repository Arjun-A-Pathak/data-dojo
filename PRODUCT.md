# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are people preparing for data-analyst / analytics interviews. They practice SQL under timed and real-query pressure — writing queries against live data, checking answers, and building interview readiness.

## Product Purpose

DataDojo is a SQL practice platform for interview prep. Learners work through a curriculum of challenges, run queries against isolated live PostgreSQL sandboxes, see how the engine executes a query step by step, and track progress. Success means a learner can solve interview-style SQL problems with real execution feedback, not just memorized patterns.

## Positioning

For now, the differentiator is practicing SQL the way the engine thinks: step-by-step execution / query-trace teaching with live PostgreSQL sandboxes and challenge auto-check, versus pass/fail-only coding sites. Additional positioning or features may be added later; this claim stands until replaced.

## Operating Context

- Browser-based app (Vite + React), deployed on Vercel
- Auth and progress sync via Supabase when configured; local fallbacks when not
- SQL runs through `POST /api/sql/run` (seed → execute in a transaction → ROLLBACK)
- Dialect UI: PostgreSQL (live) or MySQL (translated to Postgres before execute)
- Curriculum tracks: Basic → Intermediate → Advanced; harder lessons gated by premium
- Admin publishes questions and per-question datasets (CSV → table)
- Secondary practice surfaces: Pandas and PySpark (teaching stubs / runtimes as implemented)
- Live product: https://sql-practice-platform-self.vercel.app

## Capabilities and Constraints

- Shared practice tables and a large question bank with reference-solution auto-check (order-insensitive unless `ORDER BY` is present)
- Execution trace across query stages (CTEs, JOIN, WHERE, aggregation, SELECT, ORDER BY, final)
- Free sandbox for unconstrained practice (still isolated per run)
- Premium unlocks advanced curriculum; admin role for question publishing
- Guest mode is not a product requirement — do not treat it as a durable capability to preserve or expand
- Undecided: future features and any second differentiator beyond step-by-step engine teaching

## Brand Commitments

- Product name: **DataDojo**
- Tagline / teaching idea to preserve: practice SQL the way the engine thinks
- Demo learner account may exist for testing (`demo@querylab.app`); do not invent customer testimonials or third-party proof

## Evidence on Hand

- Runnable app with tutorial catalog, practice workspace, progress, premium modal, admin panel
- Seeded curriculum and question bank in repo (`src/data/`, `supabase/seed_questions.json`)
- No fabricated testimonials, case studies, or press — future work must not invent them

## Product Principles

1. Teach by revealing how the query engine works, not only by grading the final answer.
2. Practice must feel like real interview pressure: live SQL, real tables, clear pass/fail against a reference.
3. Curriculum progression (basic → advanced) stays coherent; premium gates harder material without blocking foundational practice.
4. Preserve DataDojo naming and the engine-thinking teaching claim until the product owner replaces them.
5. Do not expand guest mode; prefer signed-in (or clearly temporary) sessions when auth work is in scope.
