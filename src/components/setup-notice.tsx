import { Logo } from "./logo";

const steps = [
  "Create a free project at supabase.com.",
  "In SQL Editor, run supabase/schema.sql, then supabase/reset_logic.sql.",
  "Fill in .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (Project Settings → API).",
  "Restart the dev server.",
];

export function SetupNotice() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="animate-rise flex w-full max-w-md flex-col gap-6 rounded-2xl border bg-surface p-6 sm:p-8">
        <Logo />
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-balance">
            Connect your Supabase project
          </h1>
          <p className="text-sm leading-relaxed text-muted text-pretty">
            The app needs two environment variables before it can sign you in. Full instructions are
            in README.md.
          </p>
        </div>
        <ol className="flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs text-muted">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
