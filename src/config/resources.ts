// The fixed list of outside resources on the Resources screen.
// Firestore's `resources` collection is the source of truth in the app; this file
// is what `npm run seed:resources` writes there, and the app falls back to it if
// the collection is empty (for example before you have seeded it).
// Review the titles and links before sharing the app.

import type { Resource } from '../lib/types';

export const SEED_RESOURCES: Resource[] = [
  { id: '988', title: '9-8-8 Suicide Crisis Helpline', url: 'https://988.ca', category: 'crisis' },
  { id: 'kids-help-phone', title: 'Kids Help Phone', url: 'https://kidshelpphone.ca', category: 'talk' },
  { id: 'good2talk', title: 'Good2Talk: support for post-secondary students', url: 'https://good2talk.ca', category: 'talk' },
  { id: 'hope-for-wellness', title: 'Hope for Wellness Helpline', url: 'https://www.hopeforwellness.ca', category: 'talk' },
  { id: 'bounceback', title: 'BounceBack: free skill-building coaching (CMHA)', url: 'https://bouncebackonline.ca', category: 'skills' },
  { id: 'anxiety-canada', title: 'Anxiety Canada: free tools and the MindShift app', url: 'https://www.anxietycanada.com', category: 'skills' },
  { id: 'sleep-foundation', title: 'Sleep Foundation: tips for better sleep', url: 'https://www.sleepfoundation.org', category: 'sleep' },
  { id: 'participaction', title: 'ParticipACTION: easy ways to move more', url: 'https://www.participaction.com', category: 'activity' },
  { id: 'jack-org', title: 'Jack.org: youth mental health resources', url: 'https://jack.org', category: 'learn' },
  { id: 'camh', title: 'CAMH: mental health information', url: 'https://www.camh.ca', category: 'learn' },
];

/** Links that open the phone or SMS app. */
export const CRISIS_LINES = [
  { id: '988', name: '9-8-8 Suicide Crisis Helpline', call: 'tel:988', callLabel: 'Call 9-8-8', text: 'sms:988', textLabel: 'Text 9-8-8' },
  {
    id: 'kids-help-phone',
    name: 'Kids Help Phone',
    call: 'tel:18006686868',
    callLabel: 'Call 1-800-668-6868',
    text: 'sms:686868?body=CONNECT',
    textLabel: 'Text CONNECT to 686868',
  },
];
