// Google Health API: OAuth and data fetching for Fitbit data.
// (The Fitbit Web API at api.fitbit.com is shut down; this uses its replacement.)
//
// OAuth: Google's Android sign-in library asks the user for read-only access.
// There is no client secret in the app. Google identifies the app by its package
// name + signing certificate (SHA-1), registered as an "Android" OAuth client in
// Google Cloud. Play services keeps the access token fresh for us.
//
// Data: three daily summaries, read with
//   GET https://health.googleapis.com/v4/users/me/dataTypes/{type}/dataPoints?filter=...
// - sleep                          -> sleep.summary.minutesAsleep, dated by when the sleep ended
// - daily-resting-heart-rate       -> dailyRestingHeartRate.beatsPerMinute
// - daily-heart-rate-variability   -> dailyHeartRateVariability.averageHeartRateVariabilityMilliseconds (RMSSD)
// Only these per-day numbers are kept. No raw heart rate samples are requested or stored.
// Docs: https://developers.google.com/health/data-types, /health/filters,
//       /health/reference/rest/v4/users.dataTypes.dataPoints

import { GoogleSignin, isCancelledResponse, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { addDays, dateRange } from './dates';
import type { DayMetrics } from './types';

/** Read-only scopes: sleep, and health metrics (resting heart rate + HRV). Nothing else. */
export const HEALTH_SCOPES = [
  'https://www.googleapis.com/auth/googlehealth.sleep.readonly',
  'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly',
];

const API_BASE = 'https://health.googleapis.com/v4/users/me/dataTypes';
const PAGE_SIZE = 100;
const MAX_PAGES = 20; // safety stop so a bad nextPageToken can't loop forever

/** The connection is gone (expired, revoked, or never made): send the user back to Connect. */
export class GoogleHealthAuthError extends Error {
  constructor(message = 'Your Fitbit connection has expired. Please connect again.') {
    super(message);
    this.name = 'GoogleHealthAuthError';
  }
}

/** The user closed the Google consent screen. */
export class GoogleHealthCancelledError extends Error {
  constructor() {
    super('Connection cancelled.');
    this.name = 'GoogleHealthCancelledError';
  }
}

let configured = false;
function configure() {
  if (configured) return;
  // No webClientId / offlineAccess: we never send tokens to a server, so none is needed.
  GoogleSignin.configure({ scopes: HEALTH_SCOPES });
  configured = true;
}

/** Interactive: shows Google's account picker and consent screen. Call from a button press. */
export async function connectGoogleHealth(): Promise<void> {
  configure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  // Start clean so a previous (possibly expired) grant doesn't get in the way.
  if (GoogleSignin.hasPreviousSignIn()) await GoogleSignin.signOut();
  try {
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) throw new GoogleHealthCancelledError();
    // The user can untick scopes on the consent screen; ask again for any that are missing.
    const granted = response.data.scopes ?? [];
    if (!HEALTH_SCOPES.every((s) => granted.includes(s))) {
      const retry = await GoogleSignin.addScopes({ scopes: HEALTH_SCOPES });
      if (!retry || isCancelledResponse(retry)) throw new GoogleHealthCancelledError();
    }
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) throw new GoogleHealthCancelledError();
    throw e;
  }
}

/** Forgets the Google grant on this device and revokes the app's access. */
export async function disconnectGoogleHealth(): Promise<void> {
  configure();
  try {
    if (GoogleSignin.hasPreviousSignIn()) {
      await GoogleSignin.revokeAccess();
      await GoogleSignin.signOut();
    }
  } catch (e) {
    if (__DEV__) console.warn('Google disconnect failed (continuing)', e);
  }
}

/**
 * A current access token without showing any UI. Throws GoogleHealthAuthError when the
 * grant is gone. In Google's "testing" mode that happens every 7 days.
 */
async function getAccessToken(): Promise<string> {
  configure();
  try {
    const silent = await GoogleSignin.signInSilently();
    if (silent.type !== 'success') throw new GoogleHealthAuthError();
    const { accessToken } = await GoogleSignin.getTokens();
    if (!accessToken) throw new GoogleHealthAuthError();
    return accessToken;
  } catch (e) {
    if (e instanceof GoogleHealthAuthError) throw e;
    if (__DEV__) console.warn('Google token refresh failed', e);
    throw new GoogleHealthAuthError();
  }
}

/** One page-by-page list call. Retries once with a fresh token if Google says 401. */
async function listDataPoints(dataType: string, filter: string): Promise<any[]> {
  let token = await getAccessToken();
  let retried = false;
  const points: any[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    // Built by hand: React Native's URLSearchParams is incomplete.
    let url = `${API_BASE}/${dataType}/dataPoints?pageSize=${PAGE_SIZE}&filter=${encodeURIComponent(filter)}`;
    if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

    if (res.status === 401) {
      // The cached token may be stale. Clear it, get a new one, and try this page again once.
      if (retried) throw new GoogleHealthAuthError();
      retried = true;
      await GoogleSignin.clearCachedAccessToken(token);
      token = await getAccessToken();
      page--;
      continue;
    }
    if (!res.ok) {
      const body = await res.text();
      // 403 with a scope error means the user didn't grant (or no longer grants) access.
      if (res.status === 403 && /SCOPE|PERMISSION_DENIED/i.test(body) && !/has not been used|is disabled/i.test(body)) {
        throw new GoogleHealthAuthError('Baseline needs permission to read your sleep and heart data. Please connect again.');
      }
      throw new Error(`Google Health API error ${res.status} for ${dataType}: ${body.slice(0, 300)}`);
    }

    const json = await res.json();
    points.push(...(json.dataPoints ?? []));
    pageToken = json.nextPageToken;
    if (!pageToken) break;
  }
  return points;
}

/** Google's Date objects look like {year, month, day}; turn one into YYYY-MM-DD. */
export function dateObjectToKey(date: unknown): string | null {
  if (typeof date === 'string') return date.slice(0, 10);
  if (date && typeof date === 'object') {
    const { year, month, day } = date as { year?: number; month?: number; day?: number };
    if (year && month && day) return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

/**
 * The local calendar date a sleep ended on. Google gives the end time in UTC plus the
 * user's UTC offset at that moment (e.g. "-18000s"), so add the offset before taking the date.
 */
export function localEndDate(endTime: string, endUtcOffset?: string): string | null {
  const ms = Date.parse(endTime);
  if (Number.isNaN(ms)) return null;
  const offsetSeconds = endUtcOffset ? parseFloat(endUtcOffset) : 0;
  return new Date(ms + (Number.isFinite(offsetSeconds) ? offsetSeconds : 0) * 1000).toISOString().slice(0, 10);
}

/** Pure parser (unit tested): API responses -> one DayMetrics per date in the range. */
export function toDailyMetrics(
  start: string,
  end: string,
  sleepPoints: any[],
  restingHrPoints: any[],
  hrvPoints: any[],
): DayMetrics[] {
  const sleep = new Map<string, number>();
  for (const point of sleepPoints) {
    const s = point?.sleep;
    const minutes = Number(s?.summary?.minutesAsleep); // int64 values arrive as strings
    const date = s?.interval?.endTime ? localEndDate(s.interval.endTime, s.interval.endUtcOffset) : null;
    if (!date || !Number.isFinite(minutes)) continue;
    // A day can have more than one sleep (e.g. a nap); add them up like Fitbit does.
    sleep.set(date, (sleep.get(date) ?? 0) + minutes);
  }

  const restingHr = new Map<string, number>();
  for (const point of restingHrPoints) {
    const r = point?.dailyRestingHeartRate;
    const date = dateObjectToKey(r?.date);
    const bpm = Number(r?.beatsPerMinute);
    if (date && Number.isFinite(bpm) && bpm > 0) restingHr.set(date, bpm);
  }

  const hrv = new Map<string, number>();
  for (const point of hrvPoints) {
    const h = point?.dailyHeartRateVariability;
    const date = dateObjectToKey(h?.date);
    const ms = Number(h?.averageHeartRateVariabilityMilliseconds);
    if (date && Number.isFinite(ms) && ms > 0) hrv.set(date, Math.round(ms * 10) / 10);
  }

  return dateRange(start, end)
    .map((date) => ({
      date,
      sleepMin: sleep.has(date) ? Math.round(sleep.get(date)!) : null,
      restingHr: restingHr.get(date) ?? null,
      hrv: hrv.get(date) ?? null,
    }))
    .filter((d) => d.sleepMin != null || d.restingHr != null || d.hrv != null);
}

/** Fetches daily values for start..end (inclusive, YYYY-MM-DD). Throws GoogleHealthAuthError if not connected. */
export async function fetchDailyMetrics(start: string, end: string): Promise<DayMetrics[]> {
  const endExclusive = addDays(end, 1);
  // Filters use snake_case type names and only >= / < comparisons (closed-open ranges).
  // Sleep is filtered on its UTC end time, padded a day each side for time zones;
  // toDailyMetrics then keeps only the dates we asked for.
  const sleepFilter = `sleep.interval.end_time >= "${addDays(start, -1)}T00:00:00Z" AND sleep.interval.end_time < "${addDays(end, 2)}T00:00:00Z"`;
  const rhrFilter = `daily_resting_heart_rate.date >= "${start}" AND daily_resting_heart_rate.date < "${endExclusive}"`;
  const hrvFilter = `daily_heart_rate_variability.date >= "${start}" AND daily_heart_rate_variability.date < "${endExclusive}"`;

  // One at a time rather than in parallel, so a token refresh happens only once.
  const sleepPoints = await listDataPoints('sleep', sleepFilter);
  const rhrPoints = await listDataPoints('daily-resting-heart-rate', rhrFilter);
  const hrvPoints = await listDataPoints('daily-heart-rate-variability', hrvFilter);

  if (__DEV__) {
    console.log(`Google Health: ${sleepPoints.length} sleep, ${rhrPoints.length} resting HR, ${hrvPoints.length} HRV points`);
  }
  return toDailyMetrics(start, end, sleepPoints, rhrPoints, hrvPoints);
}
