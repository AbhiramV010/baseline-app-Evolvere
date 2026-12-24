// Every tunable number for the baseline logic lives here.
// These are starting points for testing the app, NOT clinical cutoffs.
// They have not been validated and must never be used to diagnose anything.
export const THRESHOLDS = {
  windowDays: 28, // days used to compute the normal range
  minDaysBeforeFlags: 10, // no flags until this much data exists
  streakDays: 3, // days in a row before the app checks in
  maxDaysSinceLatest: 1, // newest data must be from today or yesterday to flag
  sleepDropMin: 60, // sleep this many minutes under the median
  restingHrRiseBpm: 5, // resting heart rate this many bpm over the median
  hrvDropRatio: 0.85, // HRV under 85% of the median
};

export type Thresholds = typeof THRESHOLDS;
