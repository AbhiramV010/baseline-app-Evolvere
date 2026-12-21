import type { Comparison } from './baseline';
import type { MetricKey } from './types';

export const METRIC_TITLES: Record<MetricKey, string> = {
  sleepMin: 'Sleep',
  restingHr: 'Resting heart rate',
  hrv: 'Heart rate variability',
};

export function formatMetric(key: MetricKey, value: number | null): string {
  if (value == null) return '—';
  switch (key) {
    case 'sleepMin': {
      const mins = Math.round(value);
      return `${Math.floor(mins / 60)} h ${mins % 60} min`;
    }
    case 'restingHr':
      return `${Math.round(value)} bpm`;
    case 'hrv':
      return `${Math.round(value)} ms`;
  }
}

/** Short form for chart axes, e.g. "7h 22m", "62", "45". */
export function formatAxis(key: MetricKey, value: number): string {
  if (key === 'sleepMin') {
    const mins = Math.round(value);
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }
  return String(Math.round(value));
}

/** Neutral wording: describes a change, never a condition. */
export function comparisonText(c: Comparison): string {
  switch (c) {
    case 'lower':
      return 'Lower than your usual';
    case 'higher':
      return 'Higher than your usual';
    case 'usual':
      return 'Within your usual range';
    case 'unknown':
      return 'Not enough data yet';
  }
}
