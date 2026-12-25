export type TzParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function safeTz(tz: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  }
}

export function partsInTz(date: Date, tz: string): TzParts {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz(tz),
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(date)) {
    if (p.type !== "literal") o[p.type] = Number(p.value);
  }
  return o as unknown as TzParts;
}

/** Converts a wall-clock time in a given timezone to an absolute Date. */
export function zonedToDate(y: number, m: number, d: number, hh: number, mm: number, tz: string): Date {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const p = partsInTz(new Date(guess), tz);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return new Date(guess - (wall - guess));
}

export type Ymd = { y: number; m: number; d: number };

export function todayInTz(now: Date, tz: string): Ymd {
  const p = partsInTz(now, tz);
  return { y: p.year, m: p.month, d: p.day };
}

export function addDays(v: Ymd, n: number): Ymd {
  const dt = new Date(Date.UTC(v.y, v.m - 1, v.d + n));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

const p2 = (n: number) => String(n).padStart(2, "0");

export const ymdKey = (v: Ymd) => `${v.y}-${p2(v.m)}-${p2(v.d)}`;
export const ymdApi = (v: Ymd) => `${p2(v.d)}-${p2(v.m)}-${v.y}`;

export function parseHm(s: string): [number, number] | null {
  const m = /(\d{1,2}):(\d{2})/.exec(s);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

export function formatClock(date: Date, tz: string): string {
  const p = partsInTz(date, tz);
  return `${p2(p.hour)}:${p2(p.minute)}`;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${p2(h)}:${p2(m)}:${p2(s)}`;
}

export function pad3(n: number) {
  return String(n).padStart(3, "0");
}

export function toArabicDigits(n: number | string) {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}
