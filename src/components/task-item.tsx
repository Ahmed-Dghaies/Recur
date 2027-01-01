import { Check, Pencil, Trash2 } from "lucide-react";
import type { Task } from "../lib/supabase";
import { cn } from "../lib/cn";

interface TaskItemProps {
  task: Task;
  onToggle: (id: string, completed: boolean) => Promise<void>;
  onRecordOccurrence: (id: string) => Promise<void>;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TaskItem({ task, onToggle, onRecordOccurrence, onEdit, onDelete }: TaskItemProps) {
  const inputId = `task-${task.id}`;
  return (
    <li className="group flex items-center gap-2 rounded-lg px-3 py-2 transition hover:bg-background">
      <span className="cursor-pointer relative flex size-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={task.is_completed}
          onChange={(event) => onToggle(task.id, event.target.checked).catch(() => {})}
          className="peer size-5 cursor-pointer appearance-none rounded-md border-2 border-border transition checked:border-primary checked:bg-primary"
        />
        <Check
          className="pointer-events-none absolute size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <button
        type="button"
        onClick={() => onRecordOccurrence(task.id).catch(() => {})}
        disabled={task.is_completed}
        className={cn(
          "cursor-pointer  flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md text-left text-sm leading-relaxed disabled:cursor-default",
          task.is_completed && "text-muted",
        )}
        aria-label={
          task.is_completed ? `${task.title}, completed` : `Record occurrence for ${task.title}`
        }
      >
        <span className={cn("min-w-0 wrap-break-word", task.is_completed && "line-through")}>
          {task.title}
        </span>
        {task.occurrence_target > 1 && (
          <span className="shrink-0 rounded-full bg-border/70 px-2 py-0.5 font-mono text-xs text-muted">
            {task.occurrence_count}/{task.occurrence_target}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onEdit(task)}
        aria-label={`Edit "${task.title}"`}
        className="cursor-pointer flex size-8 shrink-0 items-center justify-center rounded-md text-muted opacity-100 transition hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => onDelete(task)}
        aria-label={`Delete "${task.title}"`}
        className="cursor-pointer flex size-8 shrink-0 items-center justify-center rounded-md text-muted opacity-100 transition hover:text-danger focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </li>
  );
}
