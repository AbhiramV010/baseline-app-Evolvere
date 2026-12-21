import { computeBaseline, evaluate, isDayOff, offMetrics } from '../src/lib/baseline';
import { DEMO_DAYS, generateDemoDays } from '../src/lib/demoData';

describe('demo data', () => {
  const days = generateDemoDays('2026-12-20');

  it('makes 30 consecutive days ending on the given date', () => {
    expect(days).toHaveLength(DEMO_DAYS);
    expect(days[0].date).toBe('2026-11-21');
    expect(days[days.length - 1].date).toBe('2026-12-20');
  });

  it('is centred on realistic values', () => {
    const baseline = computeBaseline(days);
    expect(baseline.sleepMin).toBeGreaterThan(420);
    expect(baseline.sleepMin).toBeLessThan(460);
    expect(baseline.restingHr).toBeGreaterThanOrEqual(60);
    expect(baseline.restingHr).toBeLessThanOrEqual(64);
    expect(baseline.hrv).toBeGreaterThan(41);
    expect(baseline.hrv).toBeLessThan(49);
  });

  it('flags the last 3 days so the check-in banner shows', () => {
    const result = evaluate(days);
    expect(result.flagged).toBe(true);
    expect(result.offStreak).toBe(3);
  });

  it('makes sleep, resting heart rate and HRV all off on each of the last 3 days', () => {
    const { baseline } = evaluate(days);
    for (const day of days.slice(-3)) {
      expect(offMetrics(day, baseline)).toEqual(['sleepMin', 'restingHr', 'hrv']);
    }
  });

  it('keeps every earlier day within the usual range', () => {
    const { baseline } = evaluate(days);
    expect(days.slice(0, -3).some((d) => isDayOff(d, baseline))).toBe(false);
  });

  it('is the same every time for the same date', () => {
    expect(generateDemoDays('2026-12-20')).toEqual(days);
  });
});
