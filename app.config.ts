import type { ConfigContext, ExpoConfig } from 'expo/config';

// Dynamic config so build-time paths can come from .env instead of being hard-coded.
// google-services.json is gitignored; GOOGLE_SERVICES_JSON lets you keep it anywhere.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Kilter',
  slug: 'kilter',
  scheme: 'kilter',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  android: {
    // Must match the Android app in Firebase and the Android OAuth client in Google Cloud,
    // so it keeps the app's old name.
    package: 'com.baseline.app',
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json',
    adaptiveIcon: {
      backgroundColor: '#3D5AFE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    '@react-native-firebase/app',
    '@react-native-firebase/app-check',
    '@react-native-google-signin/google-signin',
    './plugins/withWindowsLongPathCMake', // fixes Windows long-path C++ build errors
  ],
});
