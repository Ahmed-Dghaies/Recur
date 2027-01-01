import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Plus } from "lucide-react";
import { MAX_TITLE_LENGTH, type Frequency } from "../lib/supabase";

interface TaskInputProps {
  frequency: Frequency;
  onAdd: (title: string, frequency: Frequency) => Promise<void>;
}

export function TaskInput({ frequency, onAdd }: TaskInputProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const title = value.trim();
    if (!title) return;
    setValue("");
    setError(null);
    onAdd(title, frequency).catch((err: unknown) => {
      setValue(title);
      setError(err instanceof Error ? err.message : "Could not add task.");
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      event.preventDefault();
      return;
    }
  }

  const label = `Add a ${frequency} task`;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex items-center gap-3 rounded-lg px-3 py-2 focus-within:bg-background">
        <Plus className="size-5 shrink-0 text-muted" aria-hidden />
        <label htmlFor={`add-${frequency}`} className="sr-only">
          {label}
        </label>
        <input
          id={`add-${frequency}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_TITLE_LENGTH}
          placeholder={`${label}…`}
          autoComplete="off"
          enterKeyHint="done"
          className="min-w-0 flex-1 bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted"
        />
        {value.trim() && (
          <button
            type="submit"
            className="cursor-pointer rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition hover:opacity-90"
          >
            Add
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="px-3 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
