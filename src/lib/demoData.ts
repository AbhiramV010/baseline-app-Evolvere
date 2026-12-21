// Generates 30 days of realistic-looking values so reviewers can try the app
// without a Fitbit or any Google login. The last 3 days are clearly off
// (short sleep, higher resting heart rate, lower HRV) so the check-in banner appears.

import { addDays, todayKey } from './dates';
import type { DayMetrics } from './types';

export const DEMO_DAYS = 30;
const OFF_DAYS = 3;

const TYPICAL = { sleepMin: 440, restingHr: 62, hrv: 45 }; // 7 h 20 min, 62 bpm, 45 ms
const NOISE = { sleepMin: 22, restingHr: 1.5, hrv: 3 }; // normal day-to-day variation
// How far the last 3 days drift. Big enough that, even with the noise, each
// metric on its own crosses its threshold.
const OFF = { sleepMin: -120, restingHr: 10, hrv: -15 };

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

export function generateDemoDays(endDate: string = todayKey(), seed = 42): DayMetrics[] {
  const random = seededRandom(seed);
  const days: DayMetrics[] = [];
  for (let i = DEMO_DAYS - 1; i >= 0; i--) {
    const isOff = i < OFF_DAYS;
    days.push({
      date: addDays(endDate, -i),
      sleepMin: Math.round(TYPICAL.sleepMin + noise(random, NOISE.sleepMin) + (isOff ? OFF.sleepMin : 0)),
      restingHr: Math.round(TYPICAL.restingHr + noise(random, NOISE.restingHr) + (isOff ? OFF.restingHr : 0)),
      hrv: Math.round((TYPICAL.hrv + noise(random, NOISE.hrv) + (isOff ? OFF.hrv : 0)) * 10) / 10,
    });
  }
  return days;
}
