import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Notice, Screen, Title } from '../src/components/ui';
import { recordConsent } from '../src/lib/data';
import { useUid } from '../src/lib/session';
import { colors, spacing } from '../src/theme';

function Section({ heading, children, last }: { heading: string; children: string; last?: boolean }) {
  return (
    <View style={[styles.section, !last && styles.sectionDivider]}>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

/** Shown once, before connecting any data. */
export default function Consent() {
  const uid = useUid();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onAgree() {
    if (!uid) return;
    setBusy(true);
    setError(null);
    try {
      await recordConsent(uid);
      // No navigation here: once consent is saved, the guards in _layout.tsx open Connect.
    } catch {
      setError("Couldn't save that. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <Screen bottom={<Button title="I understand, continue" onPress={onAgree} loading={busy} />}>
      <Title>Before you connect</Title>
      <Body muted>Here's exactly what Baseline does with your data.</Body>
      <Card style={{ paddingVertical: spacing.xs }}>
        <Section heading="What we read">
          Three numbers per day from your Fitbit, through Google Health, with read-only access: minutes asleep, resting
          heart rate, and heart rate variability (HRV). You can also try the app with made-up demo data instead.
        </Section>
        <Section heading="Why">
          To learn what's usual for you over the last 4 weeks, and to check in if your numbers are off your usual for 3
          days in a row.
        </Section>
        <Section heading="Where it's stored">
          Daily summaries and your check-ins (mood and optional note) are saved to your account in Google Firebase. Only
          you can read them. We never store second-by-second heart rate data.
        </Section>
        <Section heading="Check-in summaries">
          When you check in, your daily numbers, your usual values and your mood score are sent to Google's Gemini AI to
          write a short summary. Your name, email and note are never sent.
        </Section>
        <Section heading="How to delete it">
          Settings → Delete my data erases everything we've stored and signs you out. Settings → Disconnect Fitbit stops
          all reading at any time.
        </Section>
        <Section heading="What Baseline is not" last>
          Baseline is not a medical device and never diagnoses anything. It only describes changes compared with your
          own usual.
        </Section>
      </Card>
      {error && <Notice>{error}</Notice>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: spacing.sm + 4 },
  sectionDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
});
