interface ZonedParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  isoWeekday: number
}

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }
const partFormatters = new Map<string, Intl.DateTimeFormat>()

function getPartFormatter(timeZone: string) {
  let formatter = partFormatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
    })
    partFormatters.set(timeZone, formatter)
  }
  return formatter
}

export function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts: Record<string, string> = {}
  for (const part of getPartFormatter(timeZone).formatToParts(date)) parts[part.type] = part.value
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
    isoWeekday: WEEKDAYS[parts.weekday] ?? 1,
  }
}

function offsetMs(date: Date, timeZone: string) {
  const p = getZonedParts(date, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

/** Converts a wall-clock time in `timeZone` to the matching UTC instant (DST-safe). */
export function zonedMidnightToUtc(year: number, month: number, day: number, timeZone: string): Date {
  const guess = Date.UTC(year, month - 1, day, 0, 0, 0)
  const first = guess - offsetMs(new Date(guess), timeZone)
  const second = guess - offsetMs(new Date(first), timeZone)
  return new Date(second)
}

function addLocalDays(p: ZonedParts, days: number) {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + days))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

export function getNextDailyReset(timeZone: string, now = new Date()): Date {
  const next = addLocalDays(getZonedParts(now, timeZone), 1)
  return zonedMidnightToUtc(next.year, next.month, next.day, timeZone)
}

/** Weekly boundary is Sunday 24:00 / Monday 00:00 local time. */
export function getNextWeeklyReset(timeZone: string, now = new Date()): Date {
  const parts = getZonedParts(now, timeZone)
  const next = addLocalDays(parts, 8 - parts.isoWeekday)
  return zonedMidnightToUtc(next.year, next.month, next.day, timeZone)
}

export function formatInZone(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatToday(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now)
}

export function formatCountdown(target: Date, now = new Date()) {
  const totalMinutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function getUtcOffsetLabel(timeZone: string, now = new Date()) {
  const minutes = Math.round(offsetMs(now, timeZone) / 60000)
  const sign = minutes >= 0 ? '+' : '-'
  const abs = Math.abs(minutes)
  const h = String(Math.floor(abs / 60)).padStart(2, '0')
  const m = String(abs % 60).padStart(2, '0')
  return `UTC${sign}${h}:${m}`
}

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

let cachedZones: string[] | null = null

export function getAllTimeZones(): string[] {
  if (cachedZones) return cachedZones
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  const zones = intl.supportedValuesOf?.('timeZone') ?? []
  const set = new Set([...zones, 'UTC', 'Europe/Paris'])
  cachedZones = [...set].sort()
  return cachedZones
}

export function getDeviceTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
