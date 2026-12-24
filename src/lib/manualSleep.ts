// Rules for sleep the user types in. Pure, so they can be tested.

import type { DataSource, DayMetrics } from './types';

export const MAX_SLEEP_MIN = 16 * 60;
const DEFAULT_SLEEP_MIN = 8 * 60;
export const MINUTE_STEP = 5;

/** Where the picker starts: the user's usual once there is one, on the picker's 5-minute steps. */
export function startingSleep(usual: number | null): number {
  return clampSleep(Math.round((usual ?? DEFAULT_SLEEP_MIN) / MINUTE_STEP) * MINUTE_STEP);
}

export const clampSleep = (minutes: number) => Math.max(0, Math.min(MAX_SLEEP_MIN, minutes));

export type StoredDay = DayMetrics & { source: DataSource };

/**
 * Labels imported Fitbit days for storage. Where Fitbit has no sleep for a day but the user
 * typed some in, their entry is kept: it's the only copy.
 */
export function keepManualSleep(imported: DayMetrics[], manual: DayMetrics[]): StoredDay[] {
  const typed = new Map(manual.map((d) => [d.date, d.sleepMin]));
  return imported.map((day) => {
    const sleepMin = typed.get(day.date);
    return day.sleepMin == null && sleepMin != null
      ? { ...day, sleepMin, source: 'manual' }
      : { ...day, source: 'google-health' };
  });
}
