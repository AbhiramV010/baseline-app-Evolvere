import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { saveManualSleep } from '../lib/data';
import { todayKey } from '../lib/dates';
import { formatMetric } from '../lib/format';
import { MINUTE_STEP, clampSleep, startingSleep } from '../lib/manualSleep';
import { card, colors, spacing, type } from '../theme';
import { Stepper } from './Stepper';
import { Button, Notice } from './ui';

/** Asks for last night's sleep. `saved` is today's entry when the user is changing it. */
export function SleepEntry({
  uid,
  saved,
  usual,
  onSaved,
  onCancel,
}: {
  uid: string;
  saved: number | null;
  usual: number | null;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [minutes, setMinutes] = useState(saved ?? startingSleep(usual));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (by: number) => setMinutes((m) => clampSleep(m + by));

  async function onSave() {
    setBusy(true);
    setError(null);
    try {
      await saveManualSleep(uid, todayKey(), minutes);
      onSaved();
    } catch (e) {
      if (__DEV__) console.warn('Saving sleep failed', e);
      setError("Couldn't save your sleep. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>How long did you sleep last night?</Text>
      <Stepper label="hours" value={String(Math.floor(minutes / 60))} step={60} onChange={change} />
      <Stepper label="minutes" value={String(minutes % 60)} step={MINUTE_STEP} onChange={change} />
      {error && <Notice>{error}</Notice>}
      <Button title={`Save ${formatMetric('sleepMin', minutes)}`} onPress={onSave} loading={busy} disabled={minutes === 0} />
      {onCancel && <Button title="Cancel" variant="link" onPress={onCancel} disabled={busy} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...card, padding: 20, marginBottom: spacing.lg },
  title: { ...type.strong, color: colors.onSurface, marginBottom: spacing.md },
});
