import type { OptionId } from '../config/checkInOptions';
import type { RouteId } from '../config/routes';

export type MetricKey = 'sleepMin' | 'restingHr' | 'hrv';

export type DataSource = 'google-health' | 'manual' | 'demo';

export type DemoScenario = 'steady' | 'exams' | 'recovery';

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

export type ConsentScope = 'sample-data' | 'real-data';

/** users/{uid} */
export interface Profile {
  displayName?: string | null;
  source?: DataSource | null;
  demoScenario?: DemoScenario | null; // which made-up month is loaded
  baseline?: Baseline | null;
  consentedAt?: unknown; // Firestore Timestamp; only checked for presence
  isAdult?: boolean; // 18 or older, asked on the consent screen
  consentScope?: ConsentScope; // what the consent text said Gemini may see
  updatedAt?: unknown;
}

/** users/{uid}/checkins/{id} */
export interface CheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  mood: number; // 1-5
  options?: OptionId[]; // missing on check-ins from before this was asked
  note: string;
  summary: string;
  primaryRouteId?: RouteId | null; // null when the crisis screen was shown
  backupRouteId?: RouteId | null;
  sample?: boolean; // made while using demo data
}

/** resources/{id} */
export interface Resource {
  id: string;
  title: string;
  url: string;
  category: string;
}
