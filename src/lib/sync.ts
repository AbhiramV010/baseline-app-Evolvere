// Moves data into Firestore from either source: Google Health or the demo generator.

import { hasDemoDays, replaceDays, saveDays, updateUserDoc } from './data';
import { addDays, todayKey } from './dates';
import { generateDemoDays } from './demoData';
import { connectGoogleHealth, fetchDailyMetrics } from './googleHealth';
import type { DemoScenario } from './types';

const INITIAL_IMPORT_DAYS = 35; // a full 28-day window plus a week of history
const REFRESH_DAYS = 7; // later refreshes re-read the last week (late-syncing devices fill in)

/**
 * Connect button: Google consent, then import recent history. Stored days are only replaced
 * once new ones have arrived. Returns the number of days imported.
 */
export async function connectAndImportGoogleHealth(uid: string): Promise<number> {
  await connectGoogleHealth();
  const end = todayKey();
  const days = await fetchDailyMetrics(addDays(end, -(INITIAL_IMPORT_DAYS - 1)), end);
  if (days.length > 0) {
    await replaceDays(uid, days, 'google-health');
  } else if (!(await hasDemoDays(uid))) {
    // Nothing to import yet, but Fitbit is connected. Skipped while demo days are stored,
    // because they would then be labelled as Fitbit data.
    await updateUserDoc(uid, { source: 'google-health' });
  }
  return days.length;
}

/** Today screen: pull the last week again. Throws GoogleHealthAuthError if the login expired. */
export async function refreshGoogleHealth(uid: string): Promise<void> {
  const end = todayKey();
  const days = await fetchDailyMetrics(addDays(end, -(REFRESH_DAYS - 1)), end);
  if (days.length) await saveDays(uid, days, 'google-health');
}

/** Loads one of the made-up months, ending today. No Google login needed. */
export async function loadDemoData(uid: string, scenario: DemoScenario): Promise<void> {
  // Saved first, so that Today rebuilds the right month on a later day.
  await updateUserDoc(uid, { demoScenario: scenario });
  await replaceDays(uid, generateDemoDays(scenario), 'demo');
}
