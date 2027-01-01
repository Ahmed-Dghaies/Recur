import { useState, type FormEvent } from "react";
import { Loader2, Mail } from "lucide-react";
import { requireSupabase } from "../lib/supabase";
import { Logo } from "./logo";

type Mode = "signin" | "signup" | "magic";

const titles: Record<Mode, string> = {
  signin: "Welcome back",
  signup: "Create your account",
  magic: "Sign in with a link",
};

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    const auth = requireSupabase().auth;
    const redirectTo = new URL(import.meta.env.BASE_URL, window.location.origin).href;
    try {
      if (mode === "magic") {
        const { error: err } = await auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        if (err) throw err;
        setNotice("Check your inbox for a sign-in link.");
      } else if (mode === "signup") {
        const { data, error: err } = await auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (err) throw err;
        if (!data.session) setNotice("Account created. Confirm your email, then sign in.");
      } else {
        const { error: err } = await auth.signInWithPassword({ email, password });
        if (err) throw err;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="animate-rise flex w-full max-w-sm flex-col gap-8">
        <Logo />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{titles[mode]}</h1>
          <p className="text-sm leading-relaxed text-muted">
            Daily and weekly tasks that quietly reset at midnight, in your timezone.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-lg border bg-surface px-3 text-sm outline-none transition focus:border-primary"
            />
          </div>

          {mode !== "magic" && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-lg border bg-surface px-3 text-sm outline-none transition focus:border-primary"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-primary">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="cursor-pointer flex h-11 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {mode === "signin"
              ? "Sign in"
              : mode === "signup"
                ? "Create account"
                : "Send magic link"}
          </button>
        </form>

        <div className="flex flex-col gap-3 text-sm">
          <button
            type="button"
            onClick={() => switchMode(mode === "magic" ? "signin" : "magic")}
            className="cursor-pointer flex h-10 items-center justify-center gap-2 rounded-lg border text-foreground transition hover:bg-surface"
          >
            <Mail className="size-4" aria-hidden />
            {mode === "magic" ? "Use a password instead" : "Email me a magic link"}
          </button>
          <p className="text-center text-muted">
            {mode === "signup" ? "Already have an account? " : "New here? "}
            <button
              type="button"
              onClick={() => switchMode(mode === "signup" ? "signin" : "signup")}
              className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline"
            >
              {mode === "signup" ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
