// The native Firebase modules can't load in Jest, and these tests only cover the
// pure prompt and parsing functions, so stub them out.
jest.mock('@react-native-firebase/ai', () => ({}));
jest.mock('@react-native-firebase/app', () => ({}));
jest.mock('@react-native-firebase/app-check', () => ({}));

import { ROUTES } from '../src/config/routes';
import { buildPrompt, parseGeminiResponse } from '../src/lib/gemini';

const good = {
  summary: 'Sleep was lower than your usual.',
  primaryRouteId: 'wind-down',
  backupRouteId: 'reset',
  reason: 'An earlier night could help.',
};
const parse = (changes: object = {}) => parseGeminiResponse(JSON.stringify({ ...good, ...changes }));
const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');

describe('parseGeminiResponse', () => {
  it('accepts valid JSON', () => {
    expect(parse()).toEqual(good);
  });

  it('accepts JSON wrapped in code fences', () => {
    expect(parseGeminiResponse('```json\n' + JSON.stringify(good) + '\n```')).toEqual(good);
  });

  it.each(['made-up', '', 'Wind-down', '/wind-down', null, 5, ['reset']])('rejects the unknown route id %j', (id) => {
    expect(parse({ primaryRouteId: id })).toBeNull();
    expect(parse({ backupRouteId: id })).toBeNull();
  });

  it('rejects the same route twice', () => {
    expect(parse({ backupRouteId: 'wind-down' })).toBeNull();
  });

  it('returns null when the reply is not usable JSON', () => {
    expect(parseGeminiResponse('Sorry, I cannot help with that.')).toBeNull();
    expect(parseGeminiResponse('null')).toBeNull();
    expect(parse({ summary: 5 })).toBeNull();
    expect(parse({ summary: ' ' })).toBeNull();
    expect(parse({ reason: undefined })).toBeNull();
    expect(parseGeminiResponse('{"summary": "hi"}')).toBeNull();
  });

  it('rejects a summary or reason that names a condition', () => {
    expect(parse({ summary: 'This could be depression.' })).toBeNull();
    expect(parse({ reason: 'It helps with insomnia.' })).toBeNull();
  });

  it('only accepts reasons under 15 words', () => {
    expect(parse({ reason: words(14) })?.reason).toBe(words(14));
    expect(parse({ reason: words(15) })).toBeNull();
  });

  it('cuts summaries to 40 words', () => {
    expect(parse({ summary: words(60) })?.summary.split(/\s+/)).toHaveLength(40);
  });
});

describe('buildPrompt', () => {
  const prompt = buildPrompt({
    last7: [
      { date: '2026-12-19', sleepMin: 300, restingHr: 70, hrv: 30 },
      { date: '2026-12-20', sleepMin: null, restingHr: 71, hrv: 31 },
    ],
    baseline: { sleepMin: 440, restingHr: 62, hrv: 45 },
    mood: 2,
    options: ['sleep', 'low-energy'],
  });

  it('includes the numbers, medians, mood, options and every route', () => {
    expect(prompt).toContain('sleep (minutes) 300');
    expect(prompt).toContain('sleep (minutes) no data');
    expect(prompt).toContain('resting heart rate (bpm) 62');
    expect(prompt).toContain('Mood today: 2 out of 5');
    expect(prompt).toContain("What's going on: Sleep, Low energy.");
    for (const r of ROUTES) expect(prompt).toContain(`- ${r.id}: ${r.title}`);
  });

  it('tells the model not to diagnose and to keep it short', () => {
    expect(prompt).toMatch(/Never diagnose/);
    expect(prompt).toMatch(/under 40 words/);
    expect(prompt).toMatch(/under 15 words/);
    expect(prompt).toMatch(/kind/i);
  });

  it('does not include calendar dates', () => {
    expect(prompt).not.toContain('2026-12-19');
  });
});
