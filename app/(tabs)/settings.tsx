import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { Button, Card, Notice, Screen, SectionLabel } from '../../src/components/ui';
import { signOut } from '../../src/lib/auth';
import { deleteAllUserData, updateUserDoc } from '../../src/lib/data';
import { disconnectGoogleHealth } from '../../src/lib/googleHealth';
import { useSession } from '../../src/lib/session';
import { colors, spacing } from '../../src/theme';

export default function Settings() {
  const { user, profile, setLeaving } = useSession();
  const uid = user?.uid;
  const [busy, setBusy] = useState<'disconnect' | 'delete' | 'signout' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isFitbit = profile?.source === 'google-health';

  async function onDisconnect() {
    if (!uid) return;
    setBusy('disconnect');
    setError(null);
    try {
      if (isFitbit) await disconnectGoogleHealth(); // revokes Baseline's Google access
      // Clearing the source closes the tabs; the guards in _layout.tsx then open Connect.
      await updateUserDoc(uid, { source: null });
    } catch {
      setError("Couldn't disconnect. Check your connection and try again.");
      setBusy(null);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete all your data?',
      'This permanently deletes your daily numbers, check-ins and settings from Baseline, then signs you out. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ],
    );
  }

  async function onDelete() {
    if (!uid) return;
    setBusy('delete');
    setError(null);
    setLeaving(true); // show a spinner instead of screens reacting to the half-deleted profile
    try {
      await disconnectGoogleHealth();
      await deleteAllUserData(uid);
      await signOut(); // the sign-in guard then shows the sign-in screen
    } catch (e) {
      if (__DEV__) console.warn('Delete failed', e);
      setLeaving(false);
      setError("Couldn't delete everything. Check your connection and try again.");
      setBusy(null);
    }
  }

  async function onSignOut() {
    setBusy('signout');
    try {
      await signOut();
    } catch {
      setError("Couldn't sign out. Try again.");
      setBusy(null);
    }
  }

  const sourceLabel = isFitbit ? 'Fitbit (Google Health)' : profile?.source === 'demo' ? 'Demo data' : 'Not connected';

  return (
    <Screen edges={[]}>
      {error && <Notice>{error}</Notice>}

      <SectionLabel>Account</SectionLabel>
      <Card>
        <Text style={styles.rowLabel}>Signed in as</Text>
        <Text style={styles.rowValue}>{user?.email}</Text>
        <Button
          title="Sign out"
          variant="secondary"
          onPress={onSignOut}
          loading={busy === 'signout'}
          disabled={!!busy}
          style={styles.cardButton}
        />
      </Card>

      <SectionLabel>Data source</SectionLabel>
      <Card>
        <Text style={styles.rowLabel}>Connected</Text>
        <Text style={styles.rowValue}>{sourceLabel}</Text>
        <Text style={styles.help}>
          {isFitbit
            ? 'Disconnecting revokes Baseline’s access to Google Health right away. Your past daily numbers stay until you delete them.'
            : 'Switch to your Fitbit, or reload the demo data.'}
        </Text>
        <Button
          title={isFitbit ? 'Disconnect Fitbit' : 'Change data source'}
          variant="secondary"
          onPress={onDisconnect}
          loading={busy === 'disconnect'}
          disabled={!!busy}
          style={styles.cardButton}
        />
      </Card>

      <SectionLabel>Your data</SectionLabel>
      <Card>
        <Text style={styles.help}>
          Permanently deletes your daily numbers, check-ins and settings from Baseline, then signs you out.
        </Text>
        <Button
          title="Delete my data"
          variant="danger"
          onPress={confirmDelete}
          loading={busy === 'delete'}
          disabled={!!busy}
          style={styles.cardButton}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowLabel: { fontSize: 13, color: colors.muted },
  rowValue: { fontSize: 16, fontWeight: '600', color: colors.text, marginTop: 2 },
  help: { fontSize: 14, lineHeight: 20, color: colors.muted, marginTop: spacing.sm },
  cardButton: { marginTop: spacing.md, marginBottom: 0 },
});
