// The baseline math. Pure functions only: no Firebase, no network, no React,
// so every rule here can be unit tested (see __tests__/baseline.test.ts).
//
// The numbers come from src/config/thresholds.ts. They are starting points for
// testing, not clinical cutoffs, and nothing here diagnoses anything: it only
// says whether a value is higher or lower than the person's own usual.

import { THRESHOLDS, type Thresholds } from '../config/thresholds';
import { addDays } from './dates';
import type { Baseline, DayMetrics, MetricKey } from './types';

export const METRICS: MetricKey[] = ['sleepMin', 'restingHr', 'hrv'];

/** Median of the numbers, or null if there are none. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Sorts days oldest first and drops duplicates (the last copy of a date wins). */
function normalize(days: DayMetrics[]): DayMetrics[] {
  const byDate = new Map<string, DayMetrics>();
  for (const day of days) byDate.set(day.date, day);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** The days inside the window: the last `windowDays` calendar days up to the newest day. */
export function windowDays(days: DayMetrics[], t: Thresholds = THRESHOLDS): DayMetrics[] {
  const sorted = normalize(days);
  if (sorted.length === 0) return [];
  const newest = sorted[sorted.length - 1].date;
  const firstInWindow = addDays(newest, -(t.windowDays - 1));
  return sorted.filter((d) => d.date >= firstInWindow);
}

/** The user's normal: the median of each metric over the window, ignoring missing values. */
export function computeBaseline(days: DayMetrics[], t: Thresholds = THRESHOLDS): Baseline {
  const inWindow = windowDays(days, t);
  const valuesFor = (key: MetricKey) =>
    inWindow.map((d) => d[key]).filter((v): v is number => typeof v === 'number');
  return {
    sleepMin: median(valuesFor('sleepMin')),
    restingHr: median(valuesFor('restingHr')),
    hrv: median(valuesFor('hrv')),
  };
}

/**
 * The band of values we treat as "usual" for one metric.
 * The side that matters uses the threshold exactly (sleep 60 min under, resting HR
 * 5 bpm over, HRV under 85%); the other side mirrors it so the band can be drawn.
 */
export function normalRange(
  key: MetricKey,
  med: number,
  t: Thresholds = THRESHOLDS,
): { low: number; high: number } {
  switch (key) {
    case 'sleepMin':
      return { low: med - t.sleepDropMin, high: med + t.sleepDropMin };
    case 'restingHr':
      return { low: med - t.restingHrRiseBpm, high: med + t.restingHrRiseBpm };
    case 'hrv':
      return { low: med * t.hrvDropRatio, high: med / t.hrvDropRatio };
  }
}

/** True when this one metric crossed its threshold in the direction we watch. */
export function isMetricOff(
  key: MetricKey,
  value: number | null,
  med: number | null,
  t: Thresholds = THRESHOLDS,
): boolean {
  if (value == null || med == null) return false; // missing data never counts as "off"
  switch (key) {
    case 'sleepMin':
      return value < med - t.sleepDropMin; // shorter sleep than usual
    case 'restingHr':
      return value > med + t.restingHrRiseBpm; // higher resting heart rate than usual
    case 'hrv':
      return value < med * t.hrvDropRatio; // lower HRV than usual
  }
}

/** Which metrics were off on this day (empty array = a usual day). */
export function offMetrics(day: DayMetrics, baseline: Baseline, t: Thresholds = THRESHOLDS): MetricKey[] {
  return METRICS.filter((key) => isMetricOff(key, day[key], baseline[key], t));
}

/** A day is "off" if any one metric crossed its threshold. */
export function isDayOff(day: DayMetrics, baseline: Baseline, t: Thresholds = THRESHOLDS): boolean {
  return offMetrics(day, baseline, t).length > 0;
}

/** How a value compares with the usual band, in neutral words for the UI. */
export type Comparison = 'lower' | 'higher' | 'usual' | 'unknown';

export function compareToUsual(
  key: MetricKey,
  value: number | null,
  med: number | null,
  t: Thresholds = THRESHOLDS,
): Comparison {
  if (value == null || med == null) return 'unknown';
  const { low, high } = normalRange(key, med, t);
  if (value < low) return 'lower';
  if (value > high) return 'higher';
  return 'usual';
}

const hasData = (day: DayMetrics) => METRICS.some((key) => day[key] != null);

/** Days that have at least one value. Used for the "learning your baseline" countdown. */
export function countDaysWithData(days: DayMetrics[]): number {
  return normalize(days).filter(hasData).length;
}

export interface Evaluation {
  baseline: Baseline;
  daysWithData: number;
  learning: boolean; // true until minDaysBeforeFlags days of data exist
  latest: DayMetrics | null; // newest day we have
  offStreak: number; // how many days in a row, ending at the newest day, were off
  stale: boolean; // newest data is older than yesterday, too old to act on
  flagged: boolean; // true when the app should invite a check-in
}

/**
 * Puts it all together for the Today screen.
 * The user is flagged when the last `streakDays` calendar days are all off.
 * A missing day breaks the streak, so gaps in the data never cause a flag, and neither does
 * an old streak: the newest day with data must be today or yesterday.
 */
export function evaluate(days: DayMetrics[], today: string, t: Thresholds = THRESHOLDS): Evaluation {
  const sorted = normalize(days);
  const baseline = computeBaseline(sorted, t);
  const daysWithData = countDaysWithData(sorted);
  const learning = daysWithData < t.minDaysBeforeFlags;
  const latest = sorted.length ? sorted[sorted.length - 1] : null;

  const newestWithData = sorted.filter(hasData).at(-1);
  const stale = !!newestWithData && newestWithData.date < addDays(today, -t.maxDaysSinceLatest);

  // Walk backwards one calendar day at a time from the newest day.
  const byDate = new Map(sorted.map((d) => [d.date, d]));
  let offStreak = 0;
  if (latest) {
    for (let date = latest.date; ; date = addDays(date, -1)) {
      const day = byDate.get(date);
      if (!day || !isDayOff(day, baseline, t)) break;
      offStreak++;
    }
  }

  return {
    baseline,
    daysWithData,
    learning,
    latest,
    offStreak,
    stale,
    flagged: !learning && !stale && offStreak >= t.streakDays,
  };
}
