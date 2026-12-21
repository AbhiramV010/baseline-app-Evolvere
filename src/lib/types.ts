export type MetricKey = 'sleepMin' | 'restingHr' | 'hrv';

export type DataSource = 'google-health' | 'demo';

/** One day's summary values. null means the device had no value that day. */
export interface DayMetrics {
  date: string; // YYYY-MM-DD in the user's local time
  sleepMin: number | null;
  restingHr: number | null;
  hrv: number | null;
}

/** The user's "normal": the median of each metric over the window. */
export interface Baseline {
  sleepMin: number | null;
  restingHr: number | null;
  hrv: number | null;
}

/** users/{uid} */
export interface Profile {
  displayName?: string | null;
  source?: DataSource | null;
  baseline?: Baseline | null;
  consentedAt?: unknown; // Firestore Timestamp; only checked for presence
  updatedAt?: unknown;
}

/** users/{uid}/checkins/{id} */
export interface CheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  mood: number; // 1-5
  note: string;
  summary: string;
  resourceIds: string[];
}

/** resources/{id} */
export interface Resource {
  id: string;
  title: string;
  url: string;
  category: string;
}
