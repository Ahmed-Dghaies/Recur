import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type { Frequency, Task } from "../lib/supabase";
import { MAX_TITLE_LENGTH } from "../lib/supabase";

interface TaskEditModalProps {
  task: Task | null;
  onClose: () => void;
  onSave: (
    task: Task,
    title: string,
    frequency: Frequency,
    occurrenceTarget: number,
  ) => Promise<void>;
}

export function TaskEditModal({ task, onClose, onSave }: TaskEditModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (task && !dialog.open) dialog.showModal();
    if (!task && dialog.open) dialog.close();
  }, [task]);

  if (!task) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="edit-task-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border bg-surface p-0 text-foreground backdrop:bg-foreground/30 backdrop:backdrop-blur-[2px]"
    >
      <TaskEditForm task={task} onClose={onClose} onSave={onSave} />
    </dialog>
  );
}

function TaskEditForm({
  task,
  onClose,
  onSave,
}: Omit<TaskEditModalProps, "task"> & { task: Task }) {
  const [title, setTitle] = useState(task.title);
  const [frequency, setFrequency] = useState<Frequency>(task.frequency);
  const [occurrenceTarget, setOccurrenceTarget] = useState(task.occurrence_target);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(task, trimmed, frequency, occurrenceTarget);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex h-14 items-center justify-between border-b px-5">
        <h2 id="edit-task-title" className="text-base font-semibold tracking-tight">
          Edit task
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close edit task"
          className="cursor-pointer flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-background hover:text-foreground"
        >
          <X className="size-4.5" aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-5 p-5">
        <label className="flex flex-col gap-2 text-sm font-medium">
          Title
          <input
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            className="h-10 rounded-lg border bg-background px-3 font-normal outline-none"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium">
          Frequency
          <select
            value={frequency}
            onChange={(event) => setFrequency(event.target.value as Frequency)}
            className="h-10 rounded-lg border bg-background px-3 font-normal outline-none"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium">
          Occurrences required
          <input
            type="number"
            min={1}
            max={999}
            value={occurrenceTarget}
            onChange={(event) =>
              setOccurrenceTarget(Math.min(999, Math.max(1, Number(event.target.value) || 1)))
            }
            className="h-10 rounded-lg border bg-background px-3 font-normal outline-none"
          />
          <span className="text-xs font-normal text-muted">
            Click the task this many times to complete it.
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2 border-t p-5">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer h-10 flex-1 rounded-lg border text-sm font-medium transition hover:bg-background"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim() || saving}
          className="cursor-pointer flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
        >
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Save
        </button>
      </div>
    </form>
  );
}
