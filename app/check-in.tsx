import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Notice, Screen, SectionLabel } from '../src/components/ui';
import { evaluate } from '../src/lib/baseline';
import { defaultResources, loadDays, loadResources, saveCheckIn } from '../src/lib/data';
import { addDays, dateRange, todayKey } from '../src/lib/dates';
import { getCheckInSummary } from '../src/lib/gemini';
import { useUid } from '../src/lib/session';
import type { Resource } from '../src/lib/types';
import { colors, radius, spacing } from '../src/theme';

const MOODS = [
  { value: 1, label: 'Very low' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Very good' },
];

export default function CheckIn() {
  const uid = useUid();
  const [mood, setMood] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ summary: string; resources: Resource[]; saved: boolean } | null>(null);

  async function onSubmit() {
    if (!uid || mood == null) return;
    setBusy(true);
    setError(null);
    try {
      const today = todayKey();
      // 28-day window + this week, so the medians match what Today shows.
      const [days, resources] = await Promise.all([loadDays(uid, addDays(today, -40)), loadResources()]);
      const { baseline } = evaluate(days);
      const byDate = new Map(days.map((d) => [d.date, d]));
      const newest = days.length ? days[days.length - 1].date : today;
      const last7 = dateRange(addDays(newest, -6), newest).map(
        (date) => byDate.get(date) ?? { date, sleepMin: null, restingHr: null, hrv: null },
      );

      // Only numbers, medians, the mood score and resource titles go to Gemini (never the note).
      const fallbackIds = defaultResources(resources).map((r) => r.id);
      const summary = await getCheckInSummary(
        { last7, baseline, mood, resources: resources.map(({ id, title }) => ({ id, title })) },
        fallbackIds,
      );
      const all = [...resources, ...defaultResources(resources)];
      const picked = summary.resourceIds
        .map((id) => all.find((r) => r.id === id))
        .filter((r): r is Resource => !!r);

      let saved = true;
      try {
        await saveCheckIn(uid, { date: today, mood, note: note.trim(), summary: summary.summary, resourceIds: picked.map((r) => r.id) });
      } catch (e) {
        if (__DEV__) console.warn('Saving check-in failed', e);
        saved = false;
      }
      setResult({ summary: summary.summary, resources: picked, saved });
    } catch (e) {
      if (__DEV__) console.warn('Check-in failed', e);
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Screen edges={['bottom']} bottom={<Button title="Done" onPress={() => router.back()} />}>
        <Card style={styles.summaryCard}>
          <Text style={styles.eyebrow}>Thanks for checking in</Text>
          <Text style={styles.summary}>{result.summary}</Text>
        </Card>
        {!result.saved && <Notice>We couldn't save this check-in. Check your connection.</Notice>}
        <SectionLabel>Might help</SectionLabel>
        {result.resources.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="link"
            accessibilityHint="Opens in your browser"
            onPress={() => Linking.openURL(r.url).catch(() => {})}
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <Card style={styles.resource}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resourceTitle}>{r.title}</Text>
                <Text style={styles.resourceUrl}>{r.url.replace(/^https?:\/\//, '')}</Text>
              </View>
              <Text style={styles.resourceArrow}>↗</Text>
            </Card>
          </Pressable>
        ))}
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <Text style={styles.heading}>How are you feeling today?</Text>
      <View style={styles.moods} accessibilityRole="radiogroup">
        {MOODS.map((m) => (
          <Pressable
            key={m.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: mood === m.value }}
            accessibilityLabel={`${m.value}, ${m.label}`}
            onPress={() => setMood(m.value)}
            style={[styles.mood, mood === m.value && styles.moodSelected]}
          >
            <Text style={[styles.moodNumber, mood === m.value && styles.moodTextSelected]}>{m.value}</Text>
            <Text style={[styles.moodLabel, mood === m.value && styles.moodTextSelected]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Anything you want to note? (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
        placeholder="Only you can see this. It's never sent to the AI."
        placeholderTextColor={colors.muted}
        style={styles.note}
        accessibilityLabel="Optional note"
      />
      {error && <Notice>{error}</Notice>}
      <Button title={busy ? 'Writing your summary…' : 'Check in'} onPress={onSubmit} loading={busy} disabled={mood == null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  moods: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  mood: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  moodSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  moodNumber: { fontSize: 22, fontWeight: '700', color: colors.text },
  moodLabel: { fontSize: 11, color: colors.muted, marginTop: 2, textAlign: 'center' },
  moodTextSelected: { color: colors.primaryText },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  note: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  summaryCard: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  eyebrow: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: spacing.xs },
  summary: { fontSize: 18, lineHeight: 26, color: colors.text },
  resource: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  resourceTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  resourceUrl: { fontSize: 13, color: colors.muted, marginTop: 2 },
  resourceArrow: { fontSize: 20, color: colors.primary },
});
