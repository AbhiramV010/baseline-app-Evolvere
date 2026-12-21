// The native Firebase modules can't load in Jest, and these tests only cover the
// pure prompt and parsing functions, so stub them out.
jest.mock('@react-native-firebase/ai', () => ({}));
jest.mock('@react-native-firebase/app', () => ({}));
jest.mock('@react-native-firebase/app-check', () => ({}));

import { buildPrompt, parseGeminiResponse } from '../src/lib/gemini';

const allowed = ['good2talk', 'sleep-foundation', 'bounceback'];

describe('parseGeminiResponse', () => {
  it('accepts valid JSON', () => {
    const out = parseGeminiResponse('{"summary":"Sleep was lower than your usual.","resourceIds":["good2talk"]}', allowed);
    expect(out).toEqual({ summary: 'Sleep was lower than your usual.', resourceIds: ['good2talk'] });
  });

  it('accepts JSON wrapped in code fences', () => {
    const out = parseGeminiResponse('```json\n{"summary":"Kind words.","resourceIds":[]}\n```', allowed);
    expect(out?.summary).toBe('Kind words.');
  });

  it('drops ids that are not in the list, and duplicates', () => {
    const out = parseGeminiResponse(
      '{"summary":"Ok.","resourceIds":["good2talk","made-up","good2talk","bounceback"]}',
      allowed,
    );
    expect(out?.resourceIds).toEqual(['good2talk', 'bounceback']);
  });

  it('returns null when the reply is not usable JSON', () => {
    expect(parseGeminiResponse('Sorry, I cannot help with that.', allowed)).toBeNull();
    expect(parseGeminiResponse('{"summary": 5, "resourceIds": []}', allowed)).toBeNull();
    expect(parseGeminiResponse('{"summary": "hi"}', allowed)).toBeNull();
  });

  it('rejects summaries that name a condition', () => {
    const out = parseGeminiResponse('{"summary":"This could be depression.","resourceIds":[]}', allowed);
    expect(out).toBeNull();
  });

  it('cuts summaries to 40 words', () => {
    const long = Array.from({ length: 60 }, () => 'word').join(' ');
    const out = parseGeminiResponse(JSON.stringify({ summary: long, resourceIds: [] }), allowed);
    expect(out?.summary.split(/\s+/)).toHaveLength(40);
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
    resources: [{ id: 'good2talk', title: 'Good2Talk' }],
  });

  it('includes the numbers, medians, mood and resource ids', () => {
    expect(prompt).toContain('sleep (minutes) 300');
    expect(prompt).toContain('sleep (minutes) no data');
    expect(prompt).toContain('resting heart rate (bpm) 62');
    expect(prompt).toContain('Mood today: 2 out of 5');
    expect(prompt).toContain('- good2talk: Good2Talk');
  });

  it('tells the model not to diagnose and to keep it short', () => {
    expect(prompt).toMatch(/Never diagnose/);
    expect(prompt).toMatch(/under 40 words/);
    expect(prompt).toMatch(/kind/i);
  });

  it('does not include calendar dates', () => {
    expect(prompt).not.toContain('2026-12-19');
  });
});
