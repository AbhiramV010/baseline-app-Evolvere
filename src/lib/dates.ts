// Date helpers that work on "YYYY-MM-DD" keys in the phone's local time zone.
// Using plain strings avoids time-zone bugs when comparing days.

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

/** Every date key from start to end, inclusive. */
export function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let key = start; key <= end; key = addDays(key, 1)) out.push(key);
  return out;
}

/** "Dec 20" style label for charts and lists. */
export function shortLabel(key: string): string {
  return fromDateKey(key).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
}
