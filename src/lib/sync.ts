// Moves data into Firestore from either source: Google Health or the demo generator.

import { replaceDays, saveDays } from './data';
import { addDays, todayKey } from './dates';
import { DEMO_DAYS, generateDemoDays } from './demoData';
import { connectGoogleHealth, fetchDailyMetrics } from './googleHealth';

const INITIAL_IMPORT_DAYS = 35; // a full 28-day window plus a week of history
const REFRESH_DAYS = 7; // later refreshes re-read the last week (late-syncing devices fill in)

/** Connect button: Google consent, then import recent history (replacing any demo data). */
export async function connectAndImportGoogleHealth(uid: string): Promise<number> {
  await connectGoogleHealth();
  const end = todayKey();
  const days = await fetchDailyMetrics(addDays(end, -(INITIAL_IMPORT_DAYS - 1)), end);
  await replaceDays(uid, days, 'google-health');
  return days.length;
}

/** Today screen: pull the last week again. Throws GoogleHealthAuthError if the login expired. */
export async function refreshGoogleHealth(uid: string): Promise<void> {
  const end = todayKey();
  const days = await fetchDailyMetrics(addDays(end, -(REFRESH_DAYS - 1)), end);
  if (days.length) await saveDays(uid, days, 'google-health');
}

/** "Try demo data": 30 generated days ending today, no Google login needed. */
export async function loadDemoData(uid: string): Promise<number> {
  const days = generateDemoDays();
  await replaceDays(uid, days, 'demo');
  return DEMO_DAYS;
}
