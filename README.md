# Todos — Daily & Weekly Tasks

A tracker for recurring tasks. Daily tasks reset at local midnight; weekly tasks reset on Monday at 00:00 in your chosen timezone. Built with React, Vite, TypeScript, Tailwind CSS, SWR, and Supabase (Auth, Postgres, RLS, and pg_cron).

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the Supabase **SQL Editor**, run [supabase/schema.sql](supabase/schema.sql), then [supabase/reset_logic.sql](supabase/reset_logic.sql). If `pg_cron` is unavailable, enable it under **Database → Extensions** before rerunning the second script.
3. Under **Authentication → URL Configuration**, set the Site URL to your deployed URL and add `http://localhost:3000/` and your deployed URL (including its trailing slash) to Redirect URLs. Email/password and magic-link sign-in use the Email provider.
4. Fill in the blank values in the existing local env file (`.env.local`) with **Project Settings → API** values. Use `VITE_SUPABASE_URL` for the project URL and `VITE_SUPABASE_ANON_KEY` for the publishable/anon key. Never use a `service_role` key in this browser app. The tracked [example environment file](.env.example) shows the variable names.
5. Install dependencies and start the app with `pnpm install` and `pnpm dev`. It runs at http://localhost:3000. Use `pnpm build` to type-check and build for production. Set the same variables in your deployment environment.

## How resets work

Before fetching tasks, the client calls `check_and_reset_tasks()` on load, focus, and the next local midnight. A `pg_cron` job also runs hourly for all users. Reset boundaries use PostgreSQL timezone rules, including DST; weeks start on Monday. RLS protects user data, and signed-in RPC calls only reset that user's tasks.

## Deploy to GitHub Pages

The [deployment workflow](.github/workflows/deploy-gh-pages.yml) follows the Traviz `gh-pages` branch approach. It builds on pushes to `main` (or when run manually), sets the Vite base path to the repository name, and publishes `dist` to `gh-pages`.

1. On GitHub, open **Settings → Secrets and variables → Actions → New repository secret**. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the same project URL and public anon/publishable key as in your local env file. These Vite variables are embedded in the public browser bundle; **never** use a service-role key.
2. Push to `main`, or run **Actions → Deploy to GitHub Pages → Run workflow**. The workflow requires both secrets and creates the `gh-pages` branch on its first successful run. If publishing fails due to permissions, set **Settings → Actions → General → Workflow permissions** to **Read and write permissions**.
3. Open **Settings → Pages** and select **Deploy from a branch**, **gh-pages**, **/(root)**, then save. The site will be available at **https://ahmed-dghaies.github.io/Todos/** (unless you configure a custom domain).
4. Under Supabase **Authentication → URL Configuration**, set the Site URL to `https://ahmed-dghaies.github.io/Todos/` and allow that exact URL in **Redirect URLs** (keep `http://localhost:3000/` for local development). Magic links and sign-up confirmation redirect to the app's base path.

The local development base path remains `/`. For a custom domain or differently named repository, update the Vite base path in the workflow and the Supabase redirect URLs accordingly.

## Code quality checks

The [quality workflow](.github/workflows/code-quality-checks.yml) runs on pushes, pull requests, or manually. It checks types, ESLint, circular imports, high-or-critical dependency advisories (the pnpm equivalent of `npm audit --audit-level=high`), and Vitest tests. Run the same checks locally with `pnpm typecheck`, `pnpm lint`, `pnpm check-circular-deps`, `pnpm audit`, and `pnpm test:ci`. No Supabase credentials are needed for these checks.
