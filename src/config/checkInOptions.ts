import type { RouteId } from './routes';

/** "What's going on?" on the check-in, in the order shown. */
export const CHECK_IN_OPTIONS = [
  { id: 'sleep', label: 'Sleep' },
  { id: 'school', label: 'School' },
  { id: 'people', label: 'People' },
  { id: 'worry', label: 'Worry' },
  { id: 'low-energy', label: 'Low energy' },
  { id: 'not-sure', label: 'Not sure' },
  { id: 'unsafe', label: "I don't feel safe" },
] as const;

export type OptionId = (typeof CHECK_IN_OPTIONS)[number]['id'];

/** Where each option leads when Gemini isn't used. "I don't feel safe" always goes to the crisis screen. */
export const ROUTE_FOR_OPTION: Record<Exclude<OptionId, 'unsafe'>, RouteId> = {
  sleep: 'wind-down',
  school: 'brain-dump',
  people: 'reach-out',
  worry: 'brain-dump',
  'low-energy': 'reset',
  'not-sure': 'resources',
};

export const optionLabel = (id: OptionId) => CHECK_IN_OPTIONS.find((o) => o.id === id)!.label;
