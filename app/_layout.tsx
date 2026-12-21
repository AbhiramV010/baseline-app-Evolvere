import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingScreen } from '../src/components/ui';
import { SessionProvider, useSession } from '../src/lib/session';
import { colors } from '../src/theme';

function RootStack() {
  const { user, profile, leaving } = useSession();

  // Wait until we know who's signed in and what their profile says, so no screen flashes up wrongly.
  if (leaving) return <LoadingScreen label="Deleting your data…" />;
  if (user === undefined || (user && profile === undefined)) return <LoadingScreen />;

  const signedIn = !!user;
  const consented = !!profile?.consentedAt;
  const connected = !!profile?.source;

  // Stack.Protected hides screens whose guard is false. When a guard flips (sign in, consent,
  // connect, sign out), Expo Router moves the user to the first screen below that's allowed,
  // so the order here is the order of the onboarding flow.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !consented}>
        <Stack.Screen name="consent" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && consented && connected}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="check-in" options={{ headerShown: true, title: 'Check in', presentation: 'modal' }} />
        <Stack.Screen name="index" />
      </Stack.Protected>
      {/* Reachable while connected too: for an expired Fitbit login or switching source. */}
      <Stack.Protected guard={signedIn && consented}>
        <Stack.Screen name="connect" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootStack />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
