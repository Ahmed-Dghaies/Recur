import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { getAllTimeZones, getUtcOffsetLabel } from "../lib/time";
import { cn } from "../lib/cn";

const MAX_RESULTS = 80;

interface TimezoneComboboxProps {
  value: string;
  onChange: (zone: string) => void;
  labelledBy: string;
}

export function TimezoneCombobox({ value, onChange, labelledBy }: TimezoneComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const zones = getAllTimeZones();
    const q = query.trim().toLowerCase().replace(/\s+/g, "_");
    const filtered = q ? zones.filter((z) => z.toLowerCase().includes(q)) : zones;
    return filtered.slice(0, MAX_RESULTS);
  }, [query]);

  function openList() {
    setOpen(true);
    setQuery("");
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function select(zone: string) {
    onChange(zone);
    setOpen(false);
  }

  function moveActive(next: number) {
    const clamped = Math.max(0, Math.min(results.length - 1, next));
    setActive(clamped);
    listRef.current?.children[clamped]?.scrollIntoView({ block: "nearest" });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(active + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(active - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (results[active]) select(results[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={openList}
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        className="cursor-pointer flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-background px-3 text-left text-sm transition hover:border-primary"
      >
        <span className="truncate">{value.replace(/_/g, " ")}</span>
        <span className="flex items-center gap-2 text-muted">
          <span className="font-mono text-xs">{getUtcOffsetLabel(value)}</span>
          <ChevronsUpDown className="size-4" aria-hidden />
        </span>
      </button>
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-primary bg-background">
      <div className="flex items-center gap-2 border-b px-3">
        <Search className="size-4 text-muted" aria-hidden />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-labelledby={labelledBy}
          aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
          onBlur={(e) => {
            if (!e.currentTarget.parentElement?.parentElement?.contains(e.relatedTarget))
              setOpen(false);
          }}
          placeholder="Search city or region…"
          className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </div>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={labelledBy}
        className="max-h-64 overflow-y-auto py-1"
      >
        {results.length === 0 && (
          <li className="px-3 py-2 text-sm text-muted">No matching timezones.</li>
        )}
        {results.map((zone, i) => (
          <li
            key={zone}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={zone === value}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select(zone)}
            onMouseEnter={() => setActive(i)}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm",
              i === active && "bg-surface",
            )}
          >
            <span className="flex items-center gap-2 truncate">
              <Check
                className={cn("size-4 shrink-0 text-primary", zone !== value && "invisible")}
                aria-hidden
              />
              <span className="truncate">{zone.replace(/_/g, " ")}</span>
            </span>
            <span className="shrink-0 font-mono text-xs text-muted">{getUtcOffsetLabel(zone)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
