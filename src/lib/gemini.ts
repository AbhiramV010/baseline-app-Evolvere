// The check-in summary: builds the prompt, calls Gemini through Firebase AI Logic,
// and checks the reply before anything reaches the screen.
//
// Privacy: Gemini only ever gets the last 7 days of numbers, the user's usual
// (median) values, today's mood score and the resource list (ids + titles).
// No name, no email, no dates, and never the free-text note.
//
// Firebase AI Logic in React Native is the @react-native-firebase/ai package. It
// reads the Firebase project from google-services.json, so no Gemini API key is in
// the app. App Check proves requests come from this real app (debug provider in dev).
//
// Those packages are loaded with import() on the first check-in, not at the top of the
// file: @react-native-firebase/ai has a circular import that crashes the web app at
// startup. This app has no Gemini setup for web, so web always shows the fallback.

import type { AI } from '@react-native-firebase/ai';
import { Platform } from 'react-native';
import { METRICS } from './baseline';
import type { Baseline, DayMetrics, MetricKey, Resource } from './types';

// Model ids change often; check the Firebase AI Logic "models" page if this one is retired.
export const GEMINI_MODEL = 'gemini-3.1-flash-lite';
const MAX_WORDS = 40;
const MAX_RESOURCES = 3;

export interface CheckInInput {
  last7: DayMetrics[]; // oldest first
  baseline: Baseline;
  mood: number; // 1-5
  resources: Pick<Resource, 'id' | 'title'>[];
}

export interface CheckInResult {
  summary: string;
  resourceIds: string[];
  usedFallback: boolean;
}

export const FALLBACK_SUMMARY =
  "We couldn't write a summary right now, but your check-in is saved. Here are a couple of places that can help.";

const LABELS: Record<MetricKey, string> = {
  sleepMin: 'sleep (minutes)',
  restingHr: 'resting heart rate (bpm)',
  hrv: 'heart rate variability (ms)',
};

const fmt = (v: number | null) => (v == null ? 'no data' : String(Math.round(v * 10) / 10));

/** Builds the exact text sent to Gemini. Pure, so tests can check what is (and isn't) sent. */
export function buildPrompt({ last7, baseline, mood, resources }: CheckInInput): string {
  const days = last7.map((day, i) => {
    const ago = last7.length - 1 - i;
    const label = ago === 0 ? 'Most recent day' : `${ago} day${ago === 1 ? '' : 's'} before`;
    return `- ${label}: ${METRICS.map((k) => `${LABELS[k]} ${fmt(day[k])}`).join(', ')}`;
  });

  return [
    'You write a short note for a student wellbeing app after the student checks in.',
    '',
    'Rules:',
    '- Describe patterns in the numbers only, compared with the usual values. Use phrases like "lower than your usual" or "higher than your usual".',
    '- Never diagnose. Never name or suggest any medical or mental health condition. Never guess causes. Never give medical advice.',
    `- Keep the summary under ${MAX_WORDS} words, in two short sentences.`,
    '- Be kind and warm, and acknowledge the mood score gently.',
    `- Choose 2 or 3 resources from the list that fit, using only the ids given.`,
    '- Reply with JSON only, in this shape: {"summary": string, "resourceIds": string[]}',
    '',
    `Usual values (median of recent weeks): ${METRICS.map((k) => `${LABELS[k]} ${fmt(baseline[k])}`).join(', ')}.`,
    '',
    'Last 7 days, oldest first:',
    ...days,
    '',
    `Mood today: ${mood} out of 5 (1 = very low, 5 = very good).`,
    '',
    'Resources (id: title):',
    ...resources.map((r) => `- ${r.id}: ${r.title}`),
  ].join('\n');
}

// A last line of defence: if the model names a condition anyway, don't show it.
const DIAGNOSTIC_WORDS =
  /\b(diagnos\w*|disorder\w*|depress\w*|anxiety disorder|bipolar|ptsd|adhd|insomnia|illness|disease|symptom\w*|patholog\w*|clinical\w*)\b/i;

/**
 * Parses and checks Gemini's reply. Returns null if it can't be used, so the caller
 * shows the fallback. Only ids that are in `allowedIds` survive.
 */
export function parseGeminiResponse(
  text: string,
  allowedIds: string[],
): { summary: string; resourceIds: string[] } | null {
  let data: unknown;
  try {
    // Models sometimes wrap JSON in ```json fences even when asked not to.
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    data = JSON.parse(cleaned);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const { summary, resourceIds } = data as { summary?: unknown; resourceIds?: unknown };
  if (typeof summary !== 'string' || !summary.trim() || !Array.isArray(resourceIds)) return null;
  if (DIAGNOSTIC_WORDS.test(summary)) return null;

  const allowed = new Set(allowedIds);
  const ids = [...new Set(resourceIds.filter((id): id is string => typeof id === 'string' && allowed.has(id)))];

  // Enforce the word limit even if the model ignored it.
  const words = summary.trim().split(/\s+/);
  const trimmed = words.length > MAX_WORDS ? `${words.slice(0, MAX_WORDS).join(' ')}…` : summary.trim();

  return { summary: trimmed, resourceIds: ids.slice(0, MAX_RESOURCES) };
}

let ai: AI | null = null;
async function getAIInstance(): Promise<AI> {
  if (ai) return ai;
  const [{ getAI }, { getApp }, { initializeAppCheck, ReactNativeFirebaseAppCheckProvider }] = await Promise.all([
    import('@react-native-firebase/ai'),
    import('@react-native-firebase/app'),
    import('@react-native-firebase/app-check'),
  ]);
  if (ai) return ai; // another call finished setting up while the packages loaded
  const app = getApp();
  const provider = new ReactNativeFirebaseAppCheckProvider();
  // Emulators can't pass Play Integrity, so dev builds use the debug provider.
  // Its token is printed in logcat on first run; register it in Firebase console > App Check.
  provider.configure({ android: { provider: __DEV__ ? 'debug' : 'playIntegrity' } });
  const appCheck = initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true });
  ai = getAI(app, { appCheck });
  return ai;
}

/** Asks Gemini for the summary. Never throws: on any problem it returns the fallback. */
export async function getCheckInSummary(input: CheckInInput, defaultIds: string[]): Promise<CheckInResult> {
  const allowedIds = input.resources.map((r) => r.id);
  const fallback: CheckInResult = { summary: FALLBACK_SUMMARY, resourceIds: defaultIds, usedFallback: true };
  if (Platform.OS === 'web') return fallback;
  try {
    const { getGenerativeModel, Schema } = await import('@react-native-firebase/ai');
    const model = getGenerativeModel(await getAIInstance(), {
      model: GEMINI_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        // The schema limits resourceIds to the known ids; parseGeminiResponse checks again anyway.
        responseSchema: Schema.object({
          properties: {
            summary: Schema.string(),
            resourceIds: Schema.array({ items: Schema.enumString({ enum: allowedIds }) }),
          },
        }),
      },
    });
    const result = await model.generateContent(buildPrompt(input));
    const parsed = parseGeminiResponse(result.response.text(), allowedIds);
    if (!parsed) return fallback;
    // Always show at least 2 resources: top up from the defaults if the model picked fewer.
    const ids = [...parsed.resourceIds];
    for (const id of defaultIds) if (ids.length < 2 && !ids.includes(id)) ids.push(id);
    return { summary: parsed.summary, resourceIds: ids, usedFallback: false };
  } catch (e) {
    if (__DEV__) console.warn('Gemini check-in failed, showing fallback', e);
    return fallback;
  }
}
