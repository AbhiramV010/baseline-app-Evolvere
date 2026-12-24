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

/** Neutral wording: describes the size of a change, never a condition. */
export function usualText(key: MetricKey, value: number | null, usual: number | null, c: Comparison): string {
  if (value == null) return 'No reading';
  if (usual == null || c === 'unknown') return 'Not enough data yet';
  if (c === 'usual') return `Usual is ${formatMetric(key, usual)}`;
  const diff = Math.abs(Math.round(value) - Math.round(usual));
  const amount = key === 'sleepMin' && diff < 60 ? `${diff} min` : formatMetric(key, diff);
  return `${amount} ${c === 'lower' ? 'under' : 'over'} your usual`;
}
