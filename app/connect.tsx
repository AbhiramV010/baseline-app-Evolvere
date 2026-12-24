import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, List, ListRow, Notice, Screen, Title } from '../src/components/ui';
import { hasManualDays, startManualEntry } from '../src/lib/data';
import { DEMO_SCENARIOS } from '../src/lib/demoData';
import { GoogleHealthAuthError, GoogleHealthCancelledError } from '../src/lib/googleHealth';
import { useSession } from '../src/lib/session';
import { connectAndImportGoogleHealth, loadDemoData } from '../src/lib/sync';
import type { DemoScenario } from '../src/lib/types';
import { card, colors, spacing, type } from '../src/theme';

export default function Connect() {
  const { user, profile } = useSession();
  const uid = user?.uid;
  // Other screens send ?reason=expired when the Google login has run out.
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [busy, setBusy] = useState<'fitbit' | 'manual' | DemoScenario | null>(null);
  const [confirmDemo, setConfirmDemo] = useState<DemoScenario | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onConnectFitbit() {
    if (!uid) return;
    setBusy('fitbit');
    setError(null);
    try {
      const count = await connectAndImportGoogleHealth(uid);
      if (count === 0) {
        setError(
          "Connected, but Google Health didn't return any sleep or heart data for the last 5 weeks. Nothing you had stored was changed. Make sure your Fitbit has synced, then try again.",
        );
        setBusy(null);
        return;
      }
      router.replace('/today');
    } catch (e) {
      if (e instanceof GoogleHealthCancelledError) setError('Connection cancelled. You can try again any time.');
      else if (e instanceof GoogleHealthAuthError) setError(e.message);
      else {
        if (__DEV__) console.warn('Connect failed', e);
        setError("Couldn't connect to Google Health. Check your internet connection and try again.");
      }
      setBusy(null);
    }
  }

  async function onEnterSleep() {
    if (!uid) return;
    setBusy('manual');
    setError(null);
    try {
      await startManualEntry(uid);
      router.replace('/today');
    } catch (e) {
      if (__DEV__) console.warn('Manual entry failed', e);
      setError("Couldn't set that up. Check your connection and try again.");
      setBusy(null);
    }
  }

  async function onLoadDemo(scenario: DemoScenario, confirmed = false) {
    if (!uid) return;
    setBusy(scenario);
    setError(null);
    try {
      // Typed-in sleep can't be fetched again, so ask before replacing it.
      if (!confirmed && (await hasManualDays(uid))) {
        setConfirmDemo(scenario);
        setBusy(null);
        return;
      }
      await loadDemoData(uid, scenario);
      router.replace('/today');
    } catch (e) {
      if (__DEV__) console.warn('Demo load failed', e);
      setError("Couldn't load the demo data. Check your connection and try again.");
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Title>Connect your data</Title>
      <Body muted>Kilter needs a few weeks of daily numbers to learn what's usual for you.</Body>
      {reason === 'expired' && (
        <Notice tone="info">
          Your Fitbit connection has expired. While Kilter is in testing, Google asks you to sign in again every 7
          days. Tap "Connect Fitbit" to keep going.
        </Notice>
      )}
      {error && <Notice>{error}</Notice>}
      <View style={styles.fitbit}>
        <Text style={styles.fitbitTitle}>Use your Fitbit</Text>
        <Text style={styles.fitbitText}>Through Google Health. Kilter only asks to read sleep and heart data.</Text>
        <Button title="Connect Fitbit" onPress={onConnectFitbit} loading={busy === 'fitbit'} disabled={!!busy} compact />
      </View>
      <View style={styles.option}>
        <Text style={styles.optionTitle}>I don't have a wearable</Text>
        <Body muted>Enter how long you slept each morning. Kilter learns your usual from that alone.</Body>
        <Button
          title="Enter sleep myself"
          variant="secondary"
          onPress={onEnterSleep}
          loading={busy === 'manual'}
          disabled={!!busy}
          compact
        />
      </View>
      <Text style={styles.optionTitle}>Just looking?</Text>
      <Body muted>Explore with a made-up month. No Google login needed.</Body>
      <List>
        {(Object.keys(DEMO_SCENARIOS) as DemoScenario[]).map((scenario) => (
          <ListRow
            key={scenario}
            title={DEMO_SCENARIOS[scenario].title}
            supporting={DEMO_SCENARIOS[scenario].about}
            onPress={() => onLoadDemo(scenario)}
            loading={busy === scenario}
            disabled={!!busy}
          />
        ))}
      </List>
      {confirmDemo && (
        <>
          <Notice>Demo data deletes the sleep you entered yourself. This cannot be undone.</Notice>
          <Button
            title={`Delete my entries and load ${DEMO_SCENARIOS[confirmDemo].title}`}
            variant="danger"
            onPress={() => onLoadDemo(confirmDemo, true)}
            loading={busy === confirmDemo}
            disabled={!!busy}
          />
          <Button title="Keep my entries" variant="link" onPress={() => setConfirmDemo(null)} disabled={!!busy} />
        </>
      )}
      {/* Set when this screen was opened from inside the app, or Fitbit connected with nothing to import. */}
      {profile?.source && (
        <Button title="Go to Today" variant="link" onPress={() => router.replace('/today')} disabled={!!busy} />
      )}
      <Text style={styles.footnote}>Fitbit and demo data replace the daily numbers stored before. Sleep you entered yourself is kept when you connect a Fitbit.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fitbit: {
    ...card,
    backgroundColor: colors.primaryContainer,
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  fitbitTitle: { ...type.heading, color: colors.onPrimaryContainer, marginBottom: spacing.xs },
  fitbitText: { ...type.body, color: colors.onPrimaryContainer, marginBottom: spacing.lg },
  option: { paddingVertical: spacing.lg },
  optionTitle: { ...type.heading, color: colors.onSurface, marginBottom: spacing.xs },
  footnote: { ...type.caption, color: colors.onSurfaceVariant },
});
