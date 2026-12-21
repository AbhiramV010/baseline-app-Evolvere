import { router } from 'expo-router';
import { useState } from 'react';
import { Brand } from '../../src/components/Brand';
import { Body, Button, Field, Notice, Screen, Title } from '../../src/components/ui';
import { authErrorMessage, sendPasswordReset, signIn } from '../../src/lib/auth';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<'signin' | 'reset' | null>(null);

  async function onSignIn() {
    setError(null);
    setInfo(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy('signin');
    try {
      await signIn(email, password);
      // No navigation here: the sign-in guard in app/_layout.tsx moves the user on.
    } catch (e) {
      setError(authErrorMessage(e));
      setPassword(''); // so a retry starts clean
      setBusy(null);
    }
  }

  async function onForgotPassword() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Type your email above, then tap "Forgot password?" again.');
      return;
    }
    setBusy('reset');
    try {
      await sendPasswordReset(email);
      // Same message whether or not the account exists, so emails can't be probed.
      setInfo(`If an account uses ${email.trim()}, a password reset link is on its way. Check your inbox and spam folder.`);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Brand />
      <Title>Welcome back</Title>
      <Body muted>Sign in to see how you're doing compared with your usual.</Body>
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}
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
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={onSignIn}
      />
      <Button title="Sign in" onPress={onSignIn} loading={busy === 'signin'} disabled={!!busy} />
      <Button title="Forgot password?" variant="link" onPress={onForgotPassword} loading={busy === 'reset'} disabled={!!busy} />
      <Button title="New here? Create an account" variant="secondary" onPress={() => router.replace('/sign-up')} disabled={!!busy} />
    </Screen>
  );
}
