import { Check, Trash2 } from 'lucide-react'
import type { Task } from '../lib/supabase'
import { cn } from '../lib/cn'

interface TaskItemProps {
  task: Task
  onToggle: (id: string, completed: boolean) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function TaskItem({ task, onToggle, onDelete }: TaskItemProps) {
  const inputId = `task-${task.id}`
  return (
    <li className="group flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-background">
      <span className="relative flex size-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={task.is_completed}
          onChange={(e) => onToggle(task.id, e.target.checked).catch(() => {})}
          className="peer size-5 cursor-pointer appearance-none rounded-md border-2 border-border transition checked:border-primary checked:bg-primary"
        />
        <Check
          className="pointer-events-none absolute size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <label
        htmlFor={inputId}
        className={cn(
          'min-w-0 flex-1 cursor-pointer break-words text-sm leading-relaxed',
          task.is_completed && 'text-muted line-through',
        )}
      >
        {task.title}
      </label>
      <button
        type="button"
        onClick={() => onDelete(task.id).catch(() => {})}
        aria-label={`Delete "${task.title}"`}
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted opacity-100 transition hover:text-danger focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </li>
  )
}
