import { useEffect, useRef } from "react";
import { Trash2, X } from "lucide-react";
import type { Task } from "../lib/supabase";

interface ConfirmDeleteDialogProps {
  task: Task | null;
  onClose: () => void;
  onConfirm: (task: Task) => Promise<void>;
}

export function ConfirmDeleteDialog({ task, onClose, onConfirm }: ConfirmDeleteDialogProps) {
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
      aria-labelledby="delete-task-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-surface p-0 text-foreground backdrop:bg-foreground/30 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex h-14 items-center justify-between border-b px-5">
        <h2 id="delete-task-title" className="text-base font-semibold tracking-tight">
          Delete task?
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close delete confirmation"
          className="cursor-pointer flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-background hover:text-foreground"
        >
          <X className="size-4.5" aria-hidden />
        </button>
      </div>
      <p className="px-5 py-5 text-sm leading-relaxed text-muted">
        <span className="font-medium text-foreground">{task.title}</span> will be permanently
        deleted.
      </p>
      <div className="flex gap-2 border-t p-5">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer h-10 flex-1 rounded-lg border text-sm font-medium transition hover:bg-background"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(task).finally(onClose)}
          className="cursor-pointer flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-danger text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          <Trash2 className="size-4" aria-hidden />
          Delete
        </button>
      </div>
    </dialog>
  );
}
