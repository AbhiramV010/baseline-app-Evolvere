import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Body, Button, CloseBar, Field, Notice, Screen, Title } from '../src/components/ui';
import { authErrorMessage } from '../src/lib/auth';
import { deleteEverything } from '../src/lib/deleteEverything';
import { useSession } from '../src/lib/session';

const close = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

function passwordError(e: unknown): string {
  const code = typeof e === 'object' && e && 'code' in e ? String(e.code) : '';
  // Firebase uses the same code for a wrong password and an unknown email; here the email is known.
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') return 'Wrong password. Nothing was deleted.';
  return `${authErrorMessage(e)} Nothing was deleted.`;
}

export default function DeleteAccount() {
  const { user, setLeaving } = useSession();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!user || !password) return;
    setBusy(true);
    setError(null);
    let confirmed = false;
    try {
      await deleteEverything(user.uid, password, () => {
        confirmed = true;
        setLeaving(true); // show a spinner instead of screens reacting to the half-deleted profile
      });
      // The sign-in guard then shows the sign-in screen.
    } catch (e) {
      if (__DEV__) console.warn('Delete failed', e);
      if (confirmed) {
        // The spinner replaced this screen, so its own error message would never be seen.
        setLeaving(false);
        Alert.alert("Couldn't delete everything", 'Check your connection, then delete your data again to finish.');
      } else {
        setError(passwordError(e));
        setPassword('');
        setBusy(false);
      }
    }
  }

  return (
    <Screen top={<CloseBar onClose={close} />}>
      <Title>Delete my data</Title>
      <Body>
        This permanently deletes your daily numbers, your check-ins and your Kilter account ({user?.email}). It cannot be
        undone.
      </Body>
      {error && <Notice>{error}</Notice>}
      <Field
        label="Enter your password to confirm"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <Button title="Delete everything" variant="danger" onPress={onDelete} loading={busy} disabled={!password} />
      <Button title="Cancel" variant="link" onPress={close} disabled={busy} />
    </Screen>
  );
}
