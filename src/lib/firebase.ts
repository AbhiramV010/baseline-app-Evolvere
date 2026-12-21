// Firebase JS SDK setup (Auth + Firestore). Config comes from .env.
// Expo only inlines EXPO_PUBLIC_* variables when they're read as
// `process.env.EXPO_PUBLIC_NAME` literally, so don't refactor these into a loop.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const missing = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);
if (missing.length) {
  throw new Error(
    `Firebase config missing: ${missing.join(', ')}. Copy .env.example to .env, fill it in, then restart Metro with "npx expo start --clear".`,
  );
}

// getApps() guard: Fast Refresh re-runs this file, and initializing twice throws.
const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
  try {
    // AsyncStorage persistence keeps the user signed in after the app is closed.
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    // Already initialized (Fast Refresh): reuse the existing instance.
    return getAuth(app);
  }
}

export const auth: Auth = createAuth();
export const db: Firestore = getFirestore(app);

// Optional, dev only: point at the local Firebase emulators instead of the real project
// (npm run emulators). 127.0.0.1 works on the Android emulator after `adb reverse`.
const emulatorFlag = globalThis as { __baselineEmulators?: boolean };
if (__DEV__ && process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === '1' && !emulatorFlag.__baselineEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  emulatorFlag.__baselineEmulators = true; // connecting twice throws on Fast Refresh
}
