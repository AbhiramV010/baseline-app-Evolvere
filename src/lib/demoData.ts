// Generates 30 days of realistic-looking values so people can try the app without a
// wearable or any Google login. Three scenarios show the different states of the app.

import { addDays, todayKey } from './dates';
import type { DayMetrics, DemoScenario } from './types';

export const DEMO_DAYS = 30;

/** `offDays` in a row are off, followed by `usualDaysAfter` usual days up to today. */
export const DEMO_SCENARIOS: Record<DemoScenario, { title: string; about: string; offDays: number; usualDaysAfter: number }> = {
  steady: { title: 'Steady month', about: '30 usual days.', offDays: 0, usualDaysAfter: 0 },
  exams: { title: 'Exam crunch', about: 'The last 4 days are off, so a check-in is suggested.', offDays: 4, usualDaysAfter: 0 },
  recovery: { title: 'Bouncing back', about: '5 days off, then 5 usual days.', offDays: 5, usualDaysAfter: 5 },
};

const TYPICAL = { sleepMin: 440, restingHr: 62, hrv: 45 }; // 7 h 20 min, 62 bpm, 45 ms
const NOISE = { sleepMin: 22, restingHr: 1.5, hrv: 3 }; // normal day-to-day variation
const OFF = { sleepMin: -90, restingHr: 7, hrv: -9 }; // HRV about 20% lower
const OFF_NOISE = 0.3; // quieter on off days, so each metric on its own stays past its threshold

/** Small seeded random number generator (mulberry32) so the demo is the same every time. */
function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Bell-curve noise with the given spread, capped at 2 spreads either way so a
 * "normal" demo day never accidentally crosses a threshold.
 */
function noise(random: () => number, spread: number): number {
  // Box-Muller turns two uniform numbers into one normally distributed number.
  const z = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  return Math.max(-2, Math.min(2, z)) * spread;
}

export function generateDemoDays(scenario: DemoScenario, endDate: string = todayKey(), seed = 42): DayMetrics[] {
  const { offDays, usualDaysAfter } = DEMO_SCENARIOS[scenario];
  const random = seededRandom(seed);
  const days: DayMetrics[] = [];
  for (let daysAgo = DEMO_DAYS - 1; daysAgo >= 0; daysAgo--) {
    const isOff = daysAgo >= usualDaysAfter && daysAgo < usualDaysAfter + offDays;
    const value = (key: keyof typeof TYPICAL) =>
      TYPICAL[key] + noise(random, NOISE[key]) * (isOff ? OFF_NOISE : 1) + (isOff ? OFF[key] : 0);
    days.push({
      date: addDays(endDate, -daysAgo),
      sleepMin: Math.round(value('sleepMin')),
      restingHr: Math.round(value('restingHr')),
      hrv: Math.round(value('hrv') * 10) / 10,
    });
  }
  return days;
}
