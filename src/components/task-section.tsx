import { useId, useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import type { Frequency, Task } from "../lib/supabase";
import { formatCountdown } from "../lib/time";
import { cn } from "../lib/cn";
import { TaskItem } from "./task-item";
import { TaskInput } from "./task-input";

interface TaskSectionProps {
  title: string;
  frequency: Frequency;
  tasks: Task[];
  resetAt: Date;
  now: Date;
  isLoading: boolean;
  onAdd: (title: string, frequency: Frequency) => Promise<void>;
  onToggle: (id: string, completed: boolean) => Promise<void>;
  onRecordOccurrence: (id: string) => Promise<void>;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  style?: CSSProperties;
}

export function TaskSection({
  title,
  frequency,
  tasks,
  resetAt,
  now,
  isLoading,
  onAdd,
  onToggle,
  onRecordOccurrence,
  onEdit,
  onDelete,
  style,
}: TaskSectionProps) {
  const [open, setOpen] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const panelId = useId();

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const visible = showCompleted ? tasks : tasks.filter((t) => !t.is_completed);
  const total = tasks.length;
  const progress = total === 0 ? 0 : completedCount / total;

  return (
    <section
      style={style}
      className="animate-rise flex flex-col rounded-2xl border bg-surface"
      aria-label={`${title} tasks`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="cursor-pointer flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left"
        >
          <ChevronDown
            className={cn("size-4 shrink-0 text-muted transition-transform", !open && "-rotate-90")}
            aria-hidden
          />
          <span className="flex min-w-0 flex-col">
            <span className="flex items-baseline gap-2">
              <h2 className="text-base font-semibold tracking-tight">{title}</h2>
              <span className="font-mono text-xs text-muted">
                {completedCount}/{total}
              </span>
            </span>
            <span className="font-mono text-xs text-muted">
              resets in {formatCountdown(resetAt, now)}
            </span>
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={showCompleted}
          onClick={() => setShowCompleted((v) => !v)}
          disabled={completedCount === 0 && !showCompleted}
          className={cn(
            "cursor-pointer flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition disabled:opacity-40",
            showCompleted
              ? "border-primary bg-primary text-primary-foreground"
              : "text-muted hover:text-foreground",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "flex h-3.5 w-6 items-center rounded-full p-0.5 transition",
              showCompleted ? "bg-primary-foreground/30" : "bg-border",
            )}
          >
            <span
              className={cn(
                "size-2.5 rounded-full transition-transform",
                showCompleted ? "translate-x-2.5 bg-primary-foreground" : "bg-muted",
              )}
            />
          </span>
          <span>
            {showCompleted ? "Hide" : "Show"} completed ({completedCount})
          </span>
        </button>
      </div>

      <div className="h-px bg-border" aria-hidden>
        <div
          className="h-px bg-primary transition-[width] duration-500"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {open && (
        <div id={panelId} className="flex flex-col gap-1 p-2 sm:p-3">
          {isLoading && tasks.length === 0 ? (
            <div className="flex flex-col gap-2 p-2" aria-hidden>
              <div className="h-5 w-2/3 animate-pulse rounded bg-border/60" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-border/60" />
            </div>
          ) : (
            <>
              {visible.length > 0 ? (
                <ul className="flex flex-col">
                  {visible.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={onToggle}
                      onRecordOccurrence={onRecordOccurrence}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-3 text-sm text-muted">
                  {total === 0
                    ? `No ${frequency} tasks yet.`
                    : `All ${frequency} tasks done. Nice.`}
                </p>
              )}
            </>
          )}
          <TaskInput frequency={frequency} onAdd={onAdd} />
        </div>
      )}
    </section>
  );
}
