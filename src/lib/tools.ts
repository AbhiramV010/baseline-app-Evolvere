// Pure helpers for the tools, so they can be tested.

const DAY_MIN = 24 * 60;

/** Moves a clock time (minutes after midnight), wrapping round midnight. */
export const shiftClock = (time: number, by: number) => (((time + by) % DAY_MIN) + DAY_MIN) % DAY_MIN;

/** 1350 -> "10:30 pm" */
export function formatClock(time: number): string {
  const hour = Math.floor(time / 60);
  return `${hour % 12 || 12}:${String(time % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}

/** Link that opens the SMS app with the text filled in and no recipient. */
export const smsLink = (text: string) => `sms:?body=${encodeURIComponent(text)}`;

export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const RESET_MS = 2 * 60 * 1000; // 12 full breaths

export function breathAt(elapsedMs: number): { phase: 'in' | 'out' | 'done'; secondsLeft: number } {
  if (elapsedMs >= RESET_MS) return { phase: 'done', secondsLeft: 0 };
  const intoBreath = elapsedMs % (BREATH_IN_MS + BREATH_OUT_MS);
  return { phase: intoBreath < BREATH_IN_MS ? 'in' : 'out', secondsLeft: Math.ceil((RESET_MS - elapsedMs) / 1000) };
}
