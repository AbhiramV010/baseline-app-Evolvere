import { CRISIS_PHRASES } from '../src/config/crisisPhrases';
import { hasCrisisPhrase, needsCrisisScreen } from '../src/lib/crisis';

describe('crisis phrases', () => {
  it.each(CRISIS_PHRASES)('matches "%s"', (phrase) => {
    expect(hasCrisisPhrase(`Honestly, ${phrase.toUpperCase()}.`)).toBe(true);
  });

  it.each(["I can't go on", 'I can’t go on', 'thinking about self-harm', 'I want\nto   die', "I don't feel safe at home"])(
    'ignores punctuation, case and spacing: %j',
    (note) => expect(hasCrisisPhrase(note)).toBe(true),
  );

  it.each(['', 'Two exams tomorrow', 'My skill set is fine', 'This diet is hard', 'I feel safe'])(
    'does not match %j',
    (note) => expect(hasCrisisPhrase(note)).toBe(false),
  );
});

describe('needsCrisisScreen', () => {
  const calm = { mood: 3, options: [], note: '' };
  it('is triggered by any one of the three checks', () => {
    expect(needsCrisisScreen(calm)).toBe(false);
    expect(needsCrisisScreen({ ...calm, mood: 1 })).toBe(true);
    expect(needsCrisisScreen({ ...calm, mood: 5, options: ['school', 'unsafe'] })).toBe(true);
    expect(needsCrisisScreen({ ...calm, mood: 5, note: 'I want to die' })).toBe(true);
  });
});
