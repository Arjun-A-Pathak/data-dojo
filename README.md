# DataDojo — SQL Practice Platform

Practice SQL with **step-by-step execution**, a **95-question bank** from the Ultimate SQL Practical Question Bank, per-user progress tracking, and an **admin-only** question publisher.

## Live URL

**https://sql-practice-platform-self.vercel.app**

## Run locally

```bash
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`).

To redeploy production after changes:

```bash
npx vercel --prod --yes
```

## Accounts

- Anyone who opens the shared URL sees **Sign up / Log in** with empty fields — not your session.
- Each person creates their **own** account; progress is stored per browser user.
- Optional demo learner: `demo@querylab.app` / `demo123` (via “try demo learner” on the login page).
- **Admin:** sign up once with `arjunpathak2018@gmail.com` and a password only you know. That email alone gets the Admin tab (`ADMIN_EMAILS` in `src/config.ts`). Admin password is never shown on the login page.

## Features

- Shared tables from the PDF: `employees`, `departments`, `customers`, `orders`, `order_items`, `products`, `sales`, `logins`, `reviews`, plus helper tables
- **95 SQL questions** with reference solutions and explanations
- Left panel: question text, schema notes, solved / not solved tag
- **Progress** tab: per-user solved count and question lists
- Auto-check vs reference solution when SQLite can run the adapted SQL; otherwise mark solved manually
- Execution trace: FROM → JOIN → WHERE → SELECT
- Sandbox mode for free practice / `CREATE TABLE`

## Admin: add questions later

1. Sign up (first time) or log in with `arjunpathak2018@gmail.com` and your own password
2. Open **Admin**
3. Fill title, solution SQL, difficulty/tags → **Publish question**
4. Custom questions are stored in this browser (`localStorage`) and appear in the shared bank on that device

To change the admin email, edit `ADMIN_EMAILS` in `src/config.ts`.
