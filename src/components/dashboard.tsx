import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { LogOut, Settings } from "lucide-react";
import { requireSupabase } from "../lib/supabase";
import { formatToday, getNextDailyReset, getNextWeeklyReset } from "../lib/time";
import { useTasks } from "../hooks/use-tasks";
import { useSettings } from "../hooks/use-settings";
import { useNow } from "../hooks/use-now";
import { Logo } from "./logo";
import { TaskSection } from "./task-section";
import { SettingsDrawer } from "./settings-drawer";
import { TaskEditModal } from "./task-edit-modal";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import type { Task } from "../lib/supabase";

export function Dashboard({ user }: { user: User }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const { timezone, saveTimezone } = useSettings(user.id);
  const {
    tasks,
    error,
    isLoading,
    addTask,
    setCompleted,
    deleteTask,
    updateTask,
    recordOccurrence,
    refresh,
  } = useTasks(user.id);
  const now = useNow();

  const nextDaily = useMemo(() => getNextDailyReset(timezone, now), [timezone, now]);
  const nextWeekly = useMemo(() => getNextWeeklyReset(timezone, now), [timezone, now]);

  // Reset while the tab stays open across midnight; RPC runs inside the SWR fetcher.
  const nextDailyMs = nextDaily.getTime();
  useEffect(() => {
    const delay = nextDailyMs - Date.now() + 2_000;
    const id = window.setTimeout(() => refresh(), Math.max(delay, 1_000));
    return () => window.clearTimeout(id);
  }, [nextDailyMs, refresh]);

  const daily = tasks.filter((t) => t.frequency === "daily");
  const weekly = tasks.filter((t) => t.frequency === "weekly");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="cursor-pointer flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-foreground"
            >
              <Settings className="size-4.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => requireSupabase().auth.signOut()}
              aria-label="Sign out"
              className="cursor-pointer flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-foreground"
            >
              <LogOut className="size-4.5" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
        <div className="animate-rise flex flex-col gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-muted">{timezone}</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {formatToday(timezone, now)}
          </h1>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-xl border border-danger/40 px-4 py-3 text-sm"
          >
            <span className="text-danger">Couldn&apos;t load tasks. {error.message}</span>
            <button
              type="button"
              onClick={() => refresh()}
              className="cursor-pointer font-medium underline-offset-4 hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        <TaskSection
          title="Daily"
          frequency="daily"
          tasks={daily}
          resetAt={nextDaily}
          now={now}
          isLoading={isLoading}
          onAdd={addTask}
          onToggle={setCompleted}
          onRecordOccurrence={recordOccurrence}
          onEdit={setEditingTask}
          onDelete={setDeletingTask}
          style={{ animationDelay: "60ms" }}
        />
        <TaskSection
          title="Weekly"
          frequency="weekly"
          tasks={weekly}
          resetAt={nextWeekly}
          now={now}
          isLoading={isLoading}
          onAdd={addTask}
          onToggle={setCompleted}
          onRecordOccurrence={recordOccurrence}
          onEdit={setEditingTask}
          onDelete={setDeletingTask}
          style={{ animationDelay: "120ms" }}
        />
      </main>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        timezone={timezone}
        onSave={async (tz) => {
          await saveTimezone(tz);
          await refresh();
        }}
        email={user.email}
      />

      <TaskEditModal
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={(task, title, frequency, occurrenceTarget) =>
          updateTask(task.id, title, frequency, occurrenceTarget)
        }
      />
      <ConfirmDeleteDialog
        task={deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={(task) => deleteTask(task.id)}
      />
    </div>
  );
}
