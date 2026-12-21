import { Redirect } from 'expo-router';

/**
 * The app's start URL ("/"). Only reachable once signed in, consented and connected
 * (see the guards in _layout.tsx); otherwise Expo Router opens the first allowed screen.
 */
export default function Index() {
  return <Redirect href="/today" />;
}
