import { evaluate } from '../src/lib/baseline';
import { addDays } from '../src/lib/dates';
import { MAX_SLEEP_MIN, clampSleep, keepManualSleep, startingSleep } from '../src/lib/manualSleep';

describe('sleep picker', () => {
  it('starts at the usual value, on a 5-minute step', () => {
    expect(startingSleep(437)).toBe(435);
    expect(startingSleep(null)).toBe(480);
  });
  it('stays between 0 and 16 hours', () => {
    expect(clampSleep(-5)).toBe(0);
    expect(clampSleep(2000)).toBe(MAX_SLEEP_MIN);
  });
});

describe('importing Fitbit days over typed-in sleep', () => {
  const typed = { date: '2026-12-20', sleepMin: 400, restingHr: null, hrv: null };

  it('keeps the typed sleep when Fitbit has none, and adds the heart data', () => {
    const fitbit = { date: '2026-12-20', sleepMin: null, restingHr: 62, hrv: 45 };
    expect(keepManualSleep([fitbit], [typed])).toEqual([{ ...fitbit, sleepMin: 400, source: 'manual' }]);
  });
  it('uses the Fitbit sleep when there is some', () => {
    const fitbit = { date: '2026-12-20', sleepMin: 450, restingHr: 62, hrv: 45 };
    expect(keepManualSleep([fitbit], [typed])).toEqual([{ ...fitbit, source: 'google-health' }]);
  });
});

describe('baseline with sleep only', () => {
  const today = '2026-12-20';
  const days = (lastThree: number) =>
    Array.from({ length: 12 }, (_, i) => ({
      date: addDays(today, i - 11),
      sleepMin: i >= 9 ? lastThree : 450,
      restingHr: null,
      hrv: null,
    }));

  it('flags 3 short nights and leaves heart values empty', () => {
    const result = evaluate(days(300), today);
    expect(result.flagged).toBe(true);
    expect(result.baseline).toEqual({ sleepMin: 450, restingHr: null, hrv: null });
  });
  it('does not flag usual nights', () => {
    expect(evaluate(days(450), today).flagged).toBe(false);
  });
});
