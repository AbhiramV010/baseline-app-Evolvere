import { GEMINI_PAID } from '../config/ai';
import type { ConsentScope, Profile } from './types';

/** What the consent text says may be sent to Gemini, given the current setting. */
export const consentScope = (paid: boolean = GEMINI_PAID): ConsentScope => (paid ? 'real-data' : 'sample-data');

/**
 * Whether to skip the consent screen. It shows again for people who were never asked their age,
 * and for people who agreed when the text said their real numbers are never sent, if they now can be.
 */
export function hasConsented(profile: Profile | null | undefined, paid: boolean = GEMINI_PAID): boolean {
  if (!profile?.consentedAt || typeof profile.isAdult !== 'boolean') return false;
  return !paid || profile.consentScope === 'real-data';
}
