jest.mock('../src/lib/gemini', () => ({ askGemini: jest.fn() }));

import { CHECK_IN_OPTIONS, type OptionId } from '../src/config/checkInOptions';
import { isRouteId } from '../src/config/routes';
import { lookUpRoute, routeCheckIn, type CheckInAnswers, type CheckInUser } from '../src/lib/checkInRouter';
import { hasConsented } from '../src/lib/consent';
import { askGemini } from '../src/lib/gemini';

const numbers = { last7: [], baseline: { sleepMin: 440, restingHr: 62, hrv: 45 } };
const loadNumbers = jest.fn(async () => numbers);
const answers: CheckInAnswers = { mood: 3, options: ['sleep'], note: 'Private words' };
const adultSample: CheckInUser = { isAdult: true, source: 'demo' };
const fromGemini = { summary: 'Hi.', primaryRouteId: 'reach-out', backupRouteId: 'reset', reason: 'Because.' } as const;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(askGemini).mockResolvedValue(fromGemini);
});

describe('crisis paths', () => {
  it.each([
    ['the lowest mood', { ...answers, mood: 1 }],
    ["I don't feel safe", { ...answers, options: ['sleep', 'unsafe'] as OptionId[] }],
    ['a phrase in the note', { ...answers, mood: 5, note: "I can't go on" }],
  ])('%s shows the crisis screen without Gemini or loading anything', async (_, crisis) => {
    // Even for the user and setting that would otherwise be allowed to use Gemini.
    expect(await routeCheckIn(crisis, adultSample, loadNumbers, true)).toEqual({ kind: 'crisis' });
    expect(askGemini).not.toHaveBeenCalled();
    expect(loadNumbers).not.toHaveBeenCalled();
  });
});

describe('who Gemini is never called for', () => {
  it.each([
    ['under 18, sample data', { isAdult: false, source: 'demo' }, true],
    ['under 18, real data', { isAdult: false, source: 'google-health' }, true],
    ['age never asked', { isAdult: undefined, source: 'demo' }, true],
    ['Fitbit data, flag off', { isAdult: true, source: 'google-health' }, false],
    ['typed-in sleep, flag off', { isAdult: true, source: 'manual' }, false],
    ['no data source', { isAdult: true, source: null }, true],
  ] as [string, CheckInUser, boolean][])('%s', async (_, user, paid) => {
    expect(await routeCheckIn(answers, user, loadNumbers, paid)).toEqual({ kind: 'suggestion', ...lookUpRoute(['sleep']) });
    expect(askGemini).not.toHaveBeenCalled();
    expect(loadNumbers).not.toHaveBeenCalled();
  });

  it('real data by default, because the flag defaults to off', async () => {
    await routeCheckIn(answers, { isAdult: true, source: 'google-health' }, loadNumbers);
    expect(askGemini).not.toHaveBeenCalled();
  });
});

describe('when Gemini may be used', () => {
  it.each([
    ['sample data, flag off', adultSample, false],
    ['real data, flag on', { isAdult: true, source: 'google-health' } as CheckInUser, true],
  ])('%s', async (_, user, paid) => {
    expect(await routeCheckIn(answers, user, loadNumbers, paid)).toEqual({ kind: 'suggestion', ...fromGemini });
  });

  it('never passes the note on', async () => {
    await routeCheckIn(answers, adultSample, loadNumbers);
    expect(jest.mocked(askGemini).mock.calls[0]).toEqual([{ mood: 3, options: ['sleep'], ...numbers }]);
  });

  it('uses the lookup table when Gemini or loading fails', async () => {
    const fallback = { kind: 'suggestion', ...lookUpRoute(['sleep']) };
    jest.mocked(askGemini).mockResolvedValueOnce(null);
    expect(await routeCheckIn(answers, adultSample, loadNumbers)).toEqual(fallback);
    jest.mocked(askGemini).mockRejectedValueOnce(new Error('down'));
    expect(await routeCheckIn(answers, adultSample, loadNumbers)).toEqual(fallback);
    loadNumbers.mockRejectedValueOnce(new Error('offline'));
    expect(await routeCheckIn(answers, adultSample, loadNumbers)).toEqual(fallback);
  });
});

describe('lookup table', () => {
  it('returns two different valid routes and a short reason for every combination of options', () => {
    const ids = CHECK_IN_OPTIONS.map((o) => o.id);
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const result = lookUpRoute(ids.filter((_, i) => mask & (1 << i)));
      expect(isRouteId(result.primaryRouteId)).toBe(true);
      expect(isRouteId(result.backupRouteId)).toBe(true);
      expect(result.backupRouteId).not.toBe(result.primaryRouteId);
      expect(result.reason.split(' ').length).toBeLessThan(15);
    }
  });

  it('uses the second option as the backup', () => {
    expect(lookUpRoute(['people', 'sleep'])).toMatchObject({ primaryRouteId: 'wind-down', backupRouteId: 'reach-out' });
  });
});

describe('hasConsented', () => {
  const old = { consentedAt: 1 };
  it('asks again when the age question was never answered', () => {
    expect(hasConsented(old, false)).toBe(false);
    expect(hasConsented({ ...old, isAdult: false }, false)).toBe(true);
  });
  it('asks again when real data can now be sent but the user agreed to less', () => {
    expect(hasConsented({ ...old, isAdult: true, consentScope: 'sample-data' }, true)).toBe(false);
    expect(hasConsented({ ...old, isAdult: true, consentScope: 'real-data' }, true)).toBe(true);
  });
});
