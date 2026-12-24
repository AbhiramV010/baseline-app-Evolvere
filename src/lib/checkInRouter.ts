// Decides what a check-in leads to: the crisis screen, Gemini's suggestion, or the lookup table.

import { GEMINI_PAID } from '../config/ai';
import { CHECK_IN_OPTIONS, ROUTE_FOR_OPTION, optionLabel, type OptionId } from '../config/checkInOptions';
import type { RouteId } from '../config/routes';
import { needsCrisisScreen } from './crisis';
import { askGemini } from './gemini';
import type { Baseline, DataSource, DayMetrics } from './types';

export interface Suggestion {
  summary: string;
  primaryRouteId: RouteId;
  backupRouteId: RouteId;
  reason: string;
}

export type CheckInOutcome = { kind: 'crisis' } | ({ kind: 'suggestion' } & Suggestion);

export interface CheckInAnswers {
  mood: number; // 1-5
  options: OptionId[];
  note: string;
}

export interface CheckInUser {
  isAdult: boolean | undefined;
  source: DataSource | null | undefined;
}

/** Adults only. Real numbers are only sent on a paid Gemini plan; sample data always may be. */
export function mayUseGemini({ isAdult, source }: CheckInUser, paid: boolean = GEMINI_PAID): boolean {
  if (isAdult !== true || !source) return false;
  return source === 'demo' || paid;
}

/** The suggestion without AI: a plain lookup from what the user picked. */
export function lookUpRoute(options: OptionId[]): Suggestion {
  // In the order shown on screen, so the same answers always lead to the same place.
  const picked = CHECK_IN_OPTIONS.map((o) => o.id).filter(
    (id): id is Exclude<OptionId, 'unsafe'> => id !== 'unsafe' && options.includes(id),
  );
  const routes = picked.map((id) => ROUTE_FOR_OPTION[id]);
  const primaryRouteId = routes[0] ?? 'reset';
  const backupRouteId =
    routes.find((id) => id !== primaryRouteId) ?? (primaryRouteId === 'resources' ? 'reset' : 'resources');
  return {
    summary: "Thanks for checking in. Here's one thing you could try right now.",
    primaryRouteId,
    backupRouteId,
    reason: picked.length ? `You picked ${optionLabel(picked[0])}.` : 'A short pause is an easy place to start.',
  };
}

/**
 * Runs a check-in. Crisis checks come first and need no network. `loadNumbers` is only called
 * when Gemini is allowed. Never throws: any problem ends in the lookup table.
 */
export async function routeCheckIn(
  answers: CheckInAnswers,
  user: CheckInUser,
  loadNumbers: () => Promise<{ last7: DayMetrics[]; baseline: Baseline }>,
  paid: boolean = GEMINI_PAID,
): Promise<CheckInOutcome> {
  if (needsCrisisScreen(answers)) return { kind: 'crisis' };
  const { mood, options } = answers; // the note goes no further than the crisis check
  if (mayUseGemini(user, paid)) {
    try {
      const suggestion = await askGemini({ mood, options, ...(await loadNumbers()) });
      if (suggestion) return { kind: 'suggestion', ...suggestion };
    } catch (e) {
      if (__DEV__) console.warn('Check-in routing failed, using the lookup table', e);
    }
  }
  return { kind: 'suggestion', ...lookUpRoute(options) };
}
