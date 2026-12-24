import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Choice, Notice, Screen, Title } from '../src/components/ui';
import { GEMINI_PAID } from '../src/config/ai';
import { recordConsent } from '../src/lib/data';
import { useUid } from '../src/lib/session';
import { colors, spacing, type } from '../src/theme';

function Section({ heading, children }: { heading: string; children: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const SENT = 'your mood, what you picked, the last 7 days of numbers and your usual values';
const NEVER = 'Your name, email and note are never sent. If you are under 18, nothing is sent.';
const AI_TEXT = {
  paid: `After a check-in, Google's Gemini AI can suggest something to try. It is sent ${SENT}. ${NEVER}`,
  free: `After a check-in, Kilter suggests something to try from a fixed list. With your own data, nothing is sent to AI. With demo data, Google's Gemini AI makes the suggestion and is sent ${SENT}. Google may use that to improve its products, so use made-up answers with demo data. ${NEVER}`,
};

/** Shown before connecting any data, and again if what it says has changed (see hasConsented). */
export default function Consent() {
  const uid = useUid();
  const [isAdult, setIsAdult] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAgree() {
    if (!uid || isAdult == null) return;
    setBusy(true);
    setError(null);
    try {
      await recordConsent(uid, isAdult);
      // No navigation here: once consent is saved, the guards in _layout.tsx open Connect.
    } catch {
      setError("Couldn't save that. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <Screen bottom={<Button title="I understand, continue" onPress={onAgree} loading={busy} disabled={isAdult == null} />}>
      <Title>Before you connect</Title>
      <Body muted>Here's exactly what Kilter does with your data.</Body>
      <View>
        <Section heading="What we read">
          Three numbers per day from your Fitbit, through Google Health, with read-only access: minutes asleep, resting
          heart rate, and heart rate variability (HRV). Without a Fitbit, you can enter your sleep yourself or try made-up demo data.
        </Section>
        <Section heading="Why">
          To learn what's usual for you over the last 4 weeks, and to check in if your numbers are off your usual for 3
          days in a row.
        </Section>
        <Section heading="Where it's stored">
          Daily summaries and your check-ins (mood, what you picked, and optional note) are saved to your account in Google Firebase. Only
          you can read them. We never store second-by-second heart rate data.
        </Section>
        <Section heading="Check-in suggestions">{GEMINI_PAID ? AI_TEXT.paid : AI_TEXT.free}</Section>
        <Section heading="If you might be in crisis">
          If you pick the lowest mood or "I don't feel safe", or your note has certain words in it, Kilter shows crisis
          lines straight away. That check happens on your phone, not with AI. Nobody is alerted.
        </Section>
        <Section heading="How to delete it">
          Settings → Delete my data erases everything we've stored, including your account. Settings → Disconnect Fitbit stops
          all reading at any time.
        </Section>
        <Section heading="What Kilter is not">
          Kilter is not a medical device and never diagnoses anything. It only describes changes compared with your
          own usual.
        </Section>
      </View>
      <Text style={styles.heading}>Are you 18 or older?</Text>
      <Body muted>Either answer is fine. Under 18, suggestions never use AI.</Body>
      <View style={styles.answers} accessibilityRole="radiogroup">
        <Choice role="radio" label="Yes, 18 or older" selected={isAdult === true} onPress={() => setIsAdult(true)} />
        <Choice role="radio" label="No, under 18" selected={isAdult === false} onPress={() => setIsAdult(false)} />
      </View>
      {error && <Notice>{error}</Notice>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  section: { paddingVertical: spacing.md, borderTopWidth: 1, borderTopColor: colors.outlineVariant },
  heading: { ...type.heading, color: colors.onSurface, marginBottom: spacing.xs },
  text: { ...type.body, color: colors.onSurfaceVariant },
});
