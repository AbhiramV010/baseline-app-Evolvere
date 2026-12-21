import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Body, Button, Card, Notice, Screen, Title } from '../src/components/ui';
import { GoogleHealthAuthError, GoogleHealthCancelledError } from '../src/lib/googleHealth';
import { useUid } from '../src/lib/session';
import { connectAndImportGoogleHealth, loadDemoData } from '../src/lib/sync';
import { colors, spacing } from '../src/theme';

export default function Connect() {
  const uid = useUid();
  // Other screens send ?reason=expired when the Google login has run out.
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [busy, setBusy] = useState<'fitbit' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onConnectFitbit() {
    if (!uid) return;
    setBusy('fitbit');
    setError(null);
    try {
      const count = await connectAndImportGoogleHealth(uid);
      if (count === 0) {
        setError(
          "Connected, but Google Health didn't return any sleep or heart data for the last 5 weeks. Make sure your Fitbit has synced, then try again.",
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

  async function onTryDemo() {
    if (!uid) return;
    setBusy('demo');
    setError(null);
    try {
      await loadDemoData(uid);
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
      <Body muted>Baseline needs a few weeks of daily numbers to learn what's usual for you.</Body>
      {reason === 'expired' && (
        <Notice tone="info">
          Your Fitbit connection has expired. While Baseline is in testing, Google asks you to sign in again every 7
          days. Tap "Connect Fitbit" to keep going.
        </Notice>
      )}
      {error && <Notice>{error}</Notice>}
      <Card>
        <Text style={styles.cardTitle}>Fitbit</Text>
        <Body muted>Through Google Health. Baseline only asks to read sleep and heart data.</Body>
        <Button
          title="Connect Fitbit"
          onPress={onConnectFitbit}
          loading={busy === 'fitbit'}
          disabled={!!busy}
          style={styles.cardButton}
        />
      </Card>
      <Card>
        <Text style={styles.cardTitle}>Demo data</Text>
        <Body muted>No Fitbit? Explore with 30 days of made-up numbers. No Google login needed.</Body>
        <Button
          title="Try demo data"
          variant="secondary"
          onPress={onTryDemo}
          loading={busy === 'demo'}
          disabled={!!busy}
          style={styles.cardButton}
        />
      </Card>
      <Text style={styles.footnote}>Either choice replaces any data you connected before.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  cardButton: { marginTop: spacing.sm, marginBottom: 0 },
  footnote: { fontSize: 13, color: colors.muted, textAlign: 'center' },
});
