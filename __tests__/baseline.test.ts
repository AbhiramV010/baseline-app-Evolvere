import { THRESHOLDS } from '../src/config/thresholds';
import {
  compareToUsual,
  computeBaseline,
  countDaysWithData,
  evaluate,
  isDayOff,
  median,
  normalRange,
  offMetrics,
} from '../src/lib/baseline';
import { addDays } from '../src/lib/dates';
import type { DayMetrics } from '../src/lib/types';

const TODAY = '2026-12-20';
const USUAL = { sleepMin: 450, restingHr: 60, hrv: 50 };

/** n usual days ending on `end`, oldest first. */
function usualDays(n: number, end = '2026-12-20'): DayMetrics[] {
  return Array.from({ length: n }, (_, i) => ({ date: addDays(end, -(n - 1 - i)), ...USUAL }));
}

/** Replace the values on the given dates. */
function withChanges(days: DayMetrics[], changes: Record<string, Partial<DayMetrics>>): DayMetrics[] {
  return days.map((d) => (changes[d.date] ? { ...d, ...changes[d.date] } : d));
}

describe('median', () => {
  it('handles odd and even counts', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
  it('returns null for no values', () => {
    expect(median([])).toBeNull();
  });
});

describe('computeBaseline', () => {
  it('ignores missing values', () => {
    const days = withChanges(usualDays(5), { '2026-12-19': { sleepMin: null, hrv: null } });
    expect(computeBaseline(days)).toEqual(USUAL);
  });

  it('only uses the last windowDays days', () => {
    // 10 old days with very different values, then a full window of usual days.
    const old = usualDays(10, addDays('2026-12-20', -THRESHOLDS.windowDays)).map((d) => ({ ...d, sleepMin: 100 }));
    const recent = usualDays(THRESHOLDS.windowDays);
    expect(computeBaseline([...old, ...recent]).sleepMin).toBe(USUAL.sleepMin);
  });

  it('returns nulls with no data', () => {
    expect(computeBaseline([])).toEqual({ sleepMin: null, restingHr: null, hrv: null });
  });
});

describe('is a day off?', () => {
  const day = { date: '2026-12-20', ...USUAL };

  it('flags sleep more than 60 minutes under the median', () => {
    expect(isDayOff({ ...day, sleepMin: USUAL.sleepMin - 61 }, USUAL)).toBe(true);
    expect(isDayOff({ ...day, sleepMin: USUAL.sleepMin - 60 }, USUAL)).toBe(false);
  });

  it('flags resting heart rate more than 5 bpm over the median', () => {
    expect(offMetrics({ ...day, restingHr: USUAL.restingHr + 6 }, USUAL)).toEqual(['restingHr']);
    expect(isDayOff({ ...day, restingHr: USUAL.restingHr + 5 }, USUAL)).toBe(false);
  });

  it('flags HRV under 85% of the median', () => {
    expect(isDayOff({ ...day, hrv: USUAL.hrv * 0.84 }, USUAL)).toBe(true);
    expect(isDayOff({ ...day, hrv: USUAL.hrv * 0.85 }, USUAL)).toBe(false);
  });

  it('only watches one direction (more sleep or a lower heart rate is not "off")', () => {
    expect(isDayOff({ ...day, sleepMin: USUAL.sleepMin + 200, restingHr: 40, hrv: 90 }, USUAL)).toBe(false);
  });

  it('never counts missing data as off', () => {
    expect(isDayOff({ date: day.date, sleepMin: null, restingHr: null, hrv: null }, USUAL)).toBe(false);
  });
});

describe('evaluate', () => {
  const offDay = { sleepMin: 300 }; // 150 minutes under the usual 450

  it('flags when the last 3 days are all off', () => {
    const days = withChanges(usualDays(20), {
      '2026-12-18': offDay,
      '2026-12-19': offDay,
      '2026-12-20': offDay,
    });
    const result = evaluate(days, TODAY);
    expect(result.offStreak).toBe(3);
    expect(result.flagged).toBe(true);
  });

  it('does not flag after only 2 off days', () => {
    const days = withChanges(usualDays(20), { '2026-12-19': offDay, '2026-12-20': offDay });
    expect(evaluate(days, TODAY).flagged).toBe(false);
  });

  it('does not flag if the streak is not at the end', () => {
    const days = withChanges(usualDays(20), {
      '2026-12-17': offDay,
      '2026-12-18': offDay,
      '2026-12-19': offDay,
    });
    expect(evaluate(days, TODAY).flagged).toBe(false);
  });

  it('does not flag while still learning (fewer than minDaysBeforeFlags days)', () => {
    const days = usualDays(THRESHOLDS.minDaysBeforeFlags - 1).map((d, i, all) =>
      i >= all.length - 3 ? { ...d, ...offDay } : d,
    );
    const result = evaluate(days, TODAY);
    expect(result.learning).toBe(true);
    expect(result.flagged).toBe(false);
  });

  it('a missing day breaks the streak', () => {
    const days = withChanges(usualDays(20), { '2026-12-18': offDay, '2026-12-20': offDay }).filter(
      (d) => d.date !== '2026-12-19',
    );
    expect(evaluate(days, TODAY).offStreak).toBe(1);
    expect(evaluate(days, TODAY).flagged).toBe(false);
  });

  describe('only flags on recent data', () => {
    const flaggedDays = withChanges(usualDays(20), {
      '2026-12-18': offDay,
      '2026-12-19': offDay,
      '2026-12-20': offDay,
    });

    it('flags when the newest day is today or yesterday', () => {
      expect(evaluate(flaggedDays, '2026-12-20').flagged).toBe(true);
      expect(evaluate(flaggedDays, '2026-12-21').flagged).toBe(true);
    });

    it('does not flag when the newest day is 2 or more days old', () => {
      expect(evaluate(flaggedDays, '2026-12-22')).toMatchObject({ flagged: false, stale: true, offStreak: 3 });
      expect(evaluate(flaggedDays, '2027-01-20').flagged).toBe(false);
    });

    it('does not count an empty day as recent data', () => {
      const empty = { date: '2026-12-22', sleepMin: null, restingHr: null, hrv: null };
      expect(evaluate([...flaggedDays, empty], '2026-12-22')).toMatchObject({ flagged: false, stale: true });
    });

    it('is not stale when there is no data at all', () => {
      expect(evaluate([], TODAY)).toMatchObject({ flagged: false, stale: false });
    });
  });

  it('counts days with at least one value', () => {
    const days = withChanges(usualDays(5), { '2026-12-20': { sleepMin: null, restingHr: null, hrv: null } });
    expect(countDaysWithData(days)).toBe(4);
  });
});

describe('normal range and wording', () => {
  it('builds the band from the thresholds', () => {
    expect(normalRange('sleepMin', 450)).toEqual({ low: 390, high: 510 });
    expect(normalRange('restingHr', 60)).toEqual({ low: 55, high: 65 });
    expect(normalRange('hrv', 50).low).toBeCloseTo(42.5);
  });

  it('compares a value with the usual band', () => {
    expect(compareToUsual('sleepMin', 300, 450)).toBe('lower');
    expect(compareToUsual('restingHr', 70, 60)).toBe('higher');
    expect(compareToUsual('hrv', 50, 50)).toBe('usual');
    expect(compareToUsual('hrv', null, 50)).toBe('unknown');
  });
});
