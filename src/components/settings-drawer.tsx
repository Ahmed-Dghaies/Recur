import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import {
  formatCountdown,
  formatInZone,
  getDeviceTimeZone,
  getNextDailyReset,
  getNextWeeklyReset,
  getUtcOffsetLabel,
} from "../lib/time";
import { useNow } from "../hooks/use-now";
import { TimezoneCombobox } from "./timezone-combobox";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  timezone: string;
  onSave: (timezone: string) => Promise<void>;
  email?: string;
}

export function SettingsDrawer({ open, onClose, timezone, onSave, email }: SettingsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="settings-title"
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-transparent p-0 text-foreground backdrop:bg-foreground/30 backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <SettingsPanel timezone={timezone} onSave={onSave} onClose={onClose} email={email} />
      )}
    </dialog>
  );
}

function SettingsPanel({ timezone, onSave, onClose, email }: Omit<SettingsDrawerProps, "open">) {
  const [draft, setDraft] = useState(timezone);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = useNow(15_000);

  const nextDaily = getNextDailyReset(draft, now);
  const nextWeekly = getNextWeeklyReset(draft, now);
  const deviceZone = getDeviceTimeZone();
  const dirty = draft !== timezone;

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-slide-in flex h-full flex-col border-l bg-surface">
      <div className="flex h-14 items-center justify-between border-b px-5">
        <h2 id="settings-title" className="text-base font-semibold tracking-tight">
          Settings
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="cursor-pointer flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-background hover:text-foreground"
        >
          <X className="size-4.5" aria-hidden />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-8 overflow-y-auto p-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span id="tz-label" className="text-sm font-medium">
              Timezone
            </span>
            <p className="text-sm leading-relaxed text-muted">
              Tasks reset at midnight in this timezone.
            </p>
          </div>
          <TimezoneCombobox value={draft} onChange={setDraft} labelledBy="tz-label" />
          {deviceZone && deviceZone !== draft && (
            <button
              type="button"
              onClick={() => setDraft(deviceZone)}
              className="cursor-pointer self-start text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Use this device&apos;s timezone ({deviceZone})
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">Next resets</h3>
          <dl className="flex flex-col divide-y rounded-xl border">
            <ResetRow label="Daily" date={nextDaily} now={now} timezone={draft} />
            <ResetRow label="Weekly" date={nextWeekly} now={now} timezone={draft} />
          </dl>
          <p className="font-mono text-xs text-muted">
            {draft} · {getUtcOffsetLabel(draft, now)}
          </p>
        </div>

        {email && (
          <p className="mt-auto text-xs text-muted">
            Signed in as <span className="text-foreground">{email}</span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t p-5">
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer h-10 flex-1 rounded-lg border text-sm font-medium transition hover:bg-background"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="cursor-pointer flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function ResetRow({
  label,
  date,
  now,
  timezone,
}: {
  label: string;
  date: Date;
  now: Date;
  timezone: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="flex flex-col items-end">
        <span className="text-sm font-medium">{formatInZone(date, timezone)}</span>
        <span className="font-mono text-xs text-muted">in {formatCountdown(date, now)}</span>
      </dd>
    </div>
  );
}
