import { Fraunces_400Regular } from '@expo-google-fonts/fraunces/400Regular';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Appearance, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingScreen } from '../src/components/ui';
import { hasConsented } from '../src/lib/consent';
import { SessionProvider, useSession } from '../src/lib/session';
import { colors } from '../src/theme';

// The app is always dark; this makes system dialogs and the keyboard match.
Appearance.setColorScheme?.('dark');

function RootStack() {
  const { user, profile, leaving } = useSession();

  // Wait until we know who's signed in and what their profile says, so no screen flashes up wrongly.
  if (leaving) return <LoadingScreen label="Deleting your data…" />;
  if (user === undefined || (user && profile === undefined)) return <LoadingScreen />;

  const signedIn = !!user;
  const consented = hasConsented(profile);
  const connected = !!profile?.source;

  // Stack.Protected hides screens whose guard is false. When a guard flips (sign in, consent,
  // connect, sign out), Expo Router moves the user to the first screen below that's allowed,
  // so the order here is the order of the onboarding flow.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !consented}>
        <Stack.Screen name="consent" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && consented && connected}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="check-in" options={{ presentation: 'modal' }} />
        <Stack.Screen name="wind-down" />
        <Stack.Screen name="brain-dump" />
        <Stack.Screen name="reach-out" />
        <Stack.Screen name="reset" />
        <Stack.Screen name="resources" />
        <Stack.Screen name="delete-account" options={{ presentation: 'modal' }} />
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
  const [fontsLoaded, fontError] = useFonts({
    // Bolder than Doto's heaviest official weight; see scripts/build-doto-heavy.py.
    DotoHeavy: require('../assets/fonts/DotoHeavy.ttf'),
    Fraunces_400Regular,
    Fraunces_600SemiBold,
  });
  // If a font can't load, carry on with the system font rather than blocking the app.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: colors.surface }} />;

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="light" />
        <RootStack />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
