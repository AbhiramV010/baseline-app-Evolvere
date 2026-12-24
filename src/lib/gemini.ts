// Asks Gemini which screen could help after a check-in: builds the prompt, calls Gemini
// through Firebase AI Logic, and checks the reply before anything reaches the screen.
// Whether Gemini may be called at all is decided in checkInRouter.ts.
//
// Privacy: Gemini only ever gets the mood score, the options picked, the last 7 days of
// numbers, the usual (median) values and the route list. No name, no email, no dates, and
// never the free-text note.
//
// Firebase AI Logic in React Native is the @react-native-firebase/ai package. It
// reads the Firebase project from google-services.json, so no Gemini API key is in
// the app. App Check proves requests come from this real app (debug provider in dev).
//
// Those packages are loaded with import() on the first check-in, not at the top of the
// file: @react-native-firebase/ai has a circular import that crashes the web app at
// startup. This app has no Gemini setup for web, so web always uses the lookup table.

import type { AI } from '@react-native-firebase/ai';
import { Platform } from 'react-native';
import { optionLabel, type OptionId } from '../config/checkInOptions';
import { ROUTES, isRouteId } from '../config/routes';
import { METRICS } from './baseline';
import type { Suggestion } from './checkInRouter';
import type { Baseline, DayMetrics, MetricKey } from './types';

// Model ids change often; check the Firebase AI Logic "models" page if this one is retired.
export const GEMINI_MODEL = 'gemini-3.1-flash-lite';
const MAX_SUMMARY_WORDS = 40;
const REASON_WORD_LIMIT = 15; // the reason must be shorter than this

export interface GeminiInput {
  mood: number; // 1-5
  options: OptionId[];
  last7: DayMetrics[]; // oldest first
  baseline: Baseline;
}

const LABELS: Record<MetricKey, string> = {
  sleepMin: 'sleep (minutes)',
  restingHr: 'resting heart rate (bpm)',
  hrv: 'heart rate variability (ms)',
};

const fmt = (v: number | null) => (v == null ? 'no data' : String(Math.round(v * 10) / 10));

/** Builds the exact text sent to Gemini. Pure, so tests can check what is (and isn't) sent. */
export function buildPrompt({ mood, options, last7, baseline }: GeminiInput): string {
  const days = last7.map((day, i) => {
    const ago = last7.length - 1 - i;
    const label = ago === 0 ? 'Most recent day' : `${ago} day${ago === 1 ? '' : 's'} before`;
    return `- ${label}: ${METRICS.map((k) => `${LABELS[k]} ${fmt(day[k])}`).join(', ')}`;
  });

  return [
    'You help a student wellbeing app suggest one small next step after a student checks in.',
    '',
    'Rules:',
    '- Describe patterns in the numbers only, compared with the usual values. Use phrases like "lower than your usual" or "higher than your usual".',
    '- Never diagnose. Never name or suggest any medical or mental health condition. Never guess causes. Never give medical advice.',
    `- Keep the summary under ${MAX_SUMMARY_WORDS} words, in two short sentences.`,
    '- Be kind and warm, and acknowledge the mood score gently.',
    '- Choose the screen that fits best as primaryRouteId and a different one as backupRouteId, using only the ids given.',
    `- In reason, say why the first one could help, in under ${REASON_WORD_LIMIT} words.`,
    '- Reply with JSON only, in this shape: {"summary": string, "primaryRouteId": string, "backupRouteId": string, "reason": string}',
    '',
    `Usual values (median of recent weeks): ${METRICS.map((k) => `${LABELS[k]} ${fmt(baseline[k])}`).join(', ')}.`,
    '',
    'Last 7 days, oldest first:',
    ...days,
    '',
    `Mood today: ${mood} out of 5 (1 = very low, 5 = very good).`,
    `What's going on: ${options.length ? options.map(optionLabel).join(', ') : 'nothing picked'}.`,
    '',
    'Screens (id: title, what it does):',
    ...ROUTES.map((r) => `- ${r.id}: ${r.title}, ${r.description}`),
  ].join('\n');
}

// A last line of defence: if the model names a condition anyway, don't show it.
const DIAGNOSTIC_WORDS =
  /\b(diagnos\w*|disorder\w*|depress\w*|anxiety disorder|bipolar|ptsd|adhd|insomnia|illness|disease|symptom\w*|patholog\w*|clinical\w*)\b/i;

const words = (text: string) => text.split(/\s+/);

/** Parses and checks Gemini's reply. Returns null if any part can't be used, so the caller uses the lookup table. */
export function parseGeminiResponse(text: string): Suggestion | null {
  let reply: unknown;
  try {
    // Models sometimes wrap JSON in ```json fences even when asked not to.
    reply = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    return null;
  }
  if (!reply || typeof reply !== 'object') return null;
  const { summary, primaryRouteId, backupRouteId, reason } = reply as Record<string, unknown>;
  if (typeof summary !== 'string' || !summary.trim() || typeof reason !== 'string' || !reason.trim()) return null;
  if (!isRouteId(primaryRouteId) || !isRouteId(backupRouteId) || primaryRouteId === backupRouteId) return null;
  if (DIAGNOSTIC_WORDS.test(summary) || DIAGNOSTIC_WORDS.test(reason)) return null;
  if (words(reason.trim()).length >= REASON_WORD_LIMIT) return null;

  // Enforce the summary's word limit even if the model ignored it.
  const summaryWords = words(summary.trim());
  return {
    summary:
      summaryWords.length > MAX_SUMMARY_WORDS ? `${summaryWords.slice(0, MAX_SUMMARY_WORDS).join(' ')}…` : summary.trim(),
    primaryRouteId,
    backupRouteId,
    reason: reason.trim(),
  };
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

/** Asks Gemini for a suggestion. Never throws: on any problem it returns null. */
export async function askGemini(input: GeminiInput): Promise<Suggestion | null> {
  if (Platform.OS === 'web') return null;
  try {
    const { getGenerativeModel, Schema } = await import('@react-native-firebase/ai');
    // The schema limits both ids to the known ones; parseGeminiResponse checks again anyway.
    const routeId = () => Schema.enumString({ enum: ROUTES.map((r) => r.id) });
    const model = getGenerativeModel(await getAIInstance(), {
      model: GEMINI_MODEL,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: Schema.object({
          properties: {
            summary: Schema.string(),
            primaryRouteId: routeId(),
            backupRouteId: routeId(),
            reason: Schema.string(),
          },
        }),
      },
    });
    const result = await model.generateContent(buildPrompt(input));
    return parseGeminiResponse(result.response.text());
  } catch (e) {
    if (__DEV__) console.warn('Gemini check-in failed, using the lookup table', e);
    return null;
  }
}
