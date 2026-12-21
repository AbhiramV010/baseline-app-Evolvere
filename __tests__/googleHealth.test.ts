jest.mock('@react-native-google-signin/google-signin', () => ({}));

import { dateObjectToKey, localEndDate, toDailyMetrics } from '../src/lib/googleHealth';

describe('Google Health parsing', () => {
  it('turns Google Date objects into date keys', () => {
    expect(dateObjectToKey({ year: 2026, month: 3, day: 7 })).toBe('2026-03-07');
    expect(dateObjectToKey('2026-03-07')).toBe('2026-03-07');
    expect(dateObjectToKey(undefined)).toBeNull();
  });

  it('dates a sleep by when it ended, in local time', () => {
    // Ended 03:30 UTC on the 20th = 22:30 on the 19th in UTC-5.
    expect(localEndDate('2026-12-20T03:30:00Z', '-18000s')).toBe('2026-12-19');
    expect(localEndDate('2026-12-20T12:00:00Z', '-18000s')).toBe('2026-12-20');
  });

  it('combines the three data types into one row per day', () => {
    const sleep = [
      {
        sleep: {
          interval: { endTime: '2026-12-19T12:00:00Z', endUtcOffset: '-18000s' },
          summary: { minutesAsleep: '420' },
        },
      },
      // A nap the same day is added to the night's sleep.
      { sleep: { interval: { endTime: '2026-12-19T19:00:00Z', endUtcOffset: '-18000s' }, summary: { minutesAsleep: '30' } } },
    ];
    const rhr = [{ dailyRestingHeartRate: { date: { year: 2026, month: 12, day: 19 }, beatsPerMinute: '61' } }];
    const hrv = [
      { dailyHeartRateVariability: { date: { year: 2026, month: 12, day: 20 }, averageHeartRateVariabilityMilliseconds: 35.24 } },
    ];

    expect(toDailyMetrics('2026-12-18', '2026-12-20', sleep, rhr, hrv)).toEqual([
      { date: '2026-12-19', sleepMin: 450, restingHr: 61, hrv: null },
      { date: '2026-12-20', sleepMin: null, restingHr: null, hrv: 35.2 },
    ]);
  });

  it('ignores malformed points and dates outside the range', () => {
    const sleep = [{ sleep: { interval: { endTime: '2026-12-25T12:00:00Z' }, summary: { minutesAsleep: '400' } } }, {}];
    const rhr = [{ dailyRestingHeartRate: { date: null, beatsPerMinute: '61' } }];
    expect(toDailyMetrics('2026-12-18', '2026-12-20', sleep, rhr, [])).toEqual([]);
  });
});
