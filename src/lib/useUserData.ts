// Loads the signed-in user's days and check-ins whenever a screen comes into focus.
// For Fitbit users it also pulls fresh numbers from Google Health (at most every 15 min).

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { THRESHOLDS } from '../config/thresholds';
import { loadCheckIns, loadDays } from './data';
import { addDays, todayKey } from './dates';
import { GoogleHealthAuthError } from './googleHealth';
import { useSession } from './session';
import { loadDemoData, refreshGoogleHealth } from './sync';
import type { CheckIn, DayMetrics } from './types';

const REFRESH_EVERY_MS = 15 * 60 * 1000;
let lastGoogleRefresh = 0; // module-level so switching tabs doesn't re-fetch

// Enough history for a full 28-day window behind the oldest day the History chart shows.
const LOOKBACK_DAYS = THRESHOLDS.windowDays + 35;

export function useUserData({ syncGoogle = false }: { syncGoogle?: boolean } = {}) {
  const { user, profile } = useSession();
  const uid = user?.uid ?? null;
  const source = profile?.source ?? null;
  const scenario = profile?.demoScenario ?? 'exams'; // demo data saved before scenarios existed was closest to this one
  const [days, setDays] = useState<DayMetrics[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  const load = useCallback(
    async (force = false) => {
      if (!uid) return;
      setError(null);
      if (loaded.current) setRefreshing(true);
      try {
        if (syncGoogle && source === 'google-health' && (force || Date.now() - lastGoogleRefresh > REFRESH_EVERY_MS)) {
          await refreshGoogleHealth(uid);
          lastGoogleRefresh = Date.now();
        }
        const since = addDays(todayKey(), -LOOKBACK_DAYS);
        let [d, c] = await Promise.all([loadDays(uid, since), loadCheckIns(uid, addDays(todayKey(), -35))]);
        // Keep demo data ending today, so each scenario looks the same whatever day the app is opened.
        if (syncGoogle && source === 'demo' && (d.length === 0 || d[d.length - 1].date < todayKey())) {
          await loadDemoData(uid, scenario);
          d = await loadDays(uid, since);
        }
        setDays(d);
        setCheckIns(c);
        loaded.current = true;
      } catch (e) {
        if (e instanceof GoogleHealthAuthError) {
          // Login expired (every 7 days in Google's testing mode): explain on the Connect screen.
          router.replace({ pathname: '/connect', params: { reason: 'expired' } });
          return;
        }
        if (__DEV__) console.warn('Loading data failed', e);
        setError("Couldn't load your data. Pull down to try again.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [uid, source, scenario, syncGoogle],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { days, checkIns, loading, refreshing, error, reload: () => load(true) };
}
