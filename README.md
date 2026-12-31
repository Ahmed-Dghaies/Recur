# Recur

A lightweight recurring task tracker for daily and weekly routines—with no history or streaks to stress over.

- **Two collapsible sections:** Daily tasks reset at local midnight; weekly tasks reset on Sunday night (Monday `00:00`).
- **Clean by default:** Checked items stay hidden unless you toggle them open per section.
- **Timezone-aware:** Defaults to `Europe/Paris`, adjustable anytime in settings.
- **Stateless resets:** Tasks simply uncheck when a cycle rolls over.

Built with React, Vite, TypeScript, Tailwind CSS, SWR, and Supabase.

## Local Setup

1. Create a free project on [Supabase](https://supabase.com) and run [supabase/schema.sql](supabase/schema.sql) followed by [supabase/reset_logic.sql](supabase/reset_logic.sql) in the **SQL Editor**. _(If `pg_cron` isn't active yet, enable it under **Database → Extensions** first.)_
2. Under **Authentication → URL Configuration**, add `http://localhost:3000/` to your **Redirect URLs**.
3. Copy your project URL and anon/publishable key from **Project Settings → API** into `.env.local` (see [.env.example](.env.example)):
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Install and start the dev server:
   ```bash
   pnpm install
   pnpm dev
   ```
   The app runs on `http://localhost:3000`.

## How Resets Work

Resets happen in two places so they stay reliable even when a free-tier Supabase project wakes from sleep:

- **On the client:** Calling `check_and_reset_tasks()` on page load, window focus, and when the clock hits local midnight.
- **In Postgres:** An hourly `pg_cron` job sweeps across all users using PostgreSQL's native timezone and DST boundaries.

Row Level Security (RLS) isolates every user's tasks and timezone preference.

## Deploying to GitHub Pages

Pushing to `main` triggers [.github/workflows/deploy-gh-pages.yml](.github/workflows/deploy-gh-pages.yml), which builds the app with the repository base path and publishes `dist` to the `gh-pages` branch.

1. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions**.
2. Make sure **Settings → Actions → General → Workflow permissions** is set to **Read and write permissions**, then push to `main` (or trigger the workflow manually).
3. Under **Settings → Pages**, set the source to **Deploy from a branch** → `gh-pages` (`/(root)`). The app will go live at `https://ahmed-dghaies.github.io/Recur/`.
4. Add `https://ahmed-dghaies.github.io/Recur/` as your **Site URL** and **Redirect URL** in Supabase's **Authentication → URL Configuration**.

## Scripts & CI

[.github/workflows/code-quality-checks.yml](.github/workflows/code-quality-checks.yml) runs on pushes and PRs without needing Supabase credentials. You can run the same checks locally:

```bash
pnpm typecheck           # TypeScript check
pnpm lint                # ESLint
pnpm check-circular-deps # Circular import check
pnpm audit               # Dependency security audit
pnpm test:ci             # Vitest suite
```
