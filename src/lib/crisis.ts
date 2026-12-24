// Crisis checks. Plain code that runs before anything else on a check-in: no AI and no network.

import type { OptionId } from '../config/checkInOptions';
import { CRISIS_PHRASES } from '../config/crisisPhrases';

const LOWEST_MOOD = 1;

/** Lower case, no accents or apostrophes, and single spaces: "I can’t  GO on!" -> "i cant go on". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’‘`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** True when the note contains a crisis phrase as whole words. */
export function hasCrisisPhrase(note: string): boolean {
  const text = ` ${normalize(note)} `;
  return CRISIS_PHRASES.some((phrase) => text.includes(` ${phrase} `));
}

export function needsCrisisScreen({ mood, options, note }: { mood: number; options: OptionId[]; note: string }): boolean {
  return mood === LOWEST_MOOD || options.includes('unsafe') || hasCrisisPhrase(note);
}
