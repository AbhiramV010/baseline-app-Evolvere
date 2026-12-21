import { router } from 'expo-router';
import { useState } from 'react';
import { Brand } from '../../src/components/Brand';
import { Body, Button, Field, Notice, Screen, Title } from '../../src/components/ui';
import { authErrorMessage, signUp } from '../../src/lib/auth';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSignUp() {
    setError(null);
    if (!email.trim()) return setError('Enter your email address.');
    if (password.length < 6) return setError('Use a password with at least 6 characters.');
    setBusy(true);
    try {
      await signUp(email, password, name);
      // The sign-in guard moves the user on to the consent screen.
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Brand />
      <Title>Create your account</Title>
      <Body muted>Baseline learns what's usual for you and checks in when things change.</Body>
      {error && <Notice>{error}</Notice>}
      <Field label="First name (optional)" value={name} onChangeText={setName} autoComplete="given-name" />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Field
        label="Password (at least 6 characters)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={onSignUp}
      />
      <Button title="Create account" onPress={onSignUp} loading={busy} />
      <Button title="Already have an account? Sign in" variant="link" onPress={() => router.replace('/sign-in')} disabled={busy} />
    </Screen>
  );
}
