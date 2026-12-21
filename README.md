# Baseline

Baseline is an Android app for students. It learns what's normal for *your* body from your Fitbit (sleep, resting heart rate and heart rate variability). If your numbers are off your usual for 3 days in a row, it gently checks in. After a check-in, Gemini writes a two-sentence summary and picks 2–3 resources from a fixed list.

Baseline never diagnoses anything. It only describes changes compared with your own usual, for example "lower than your usual".

## Screenshots

Demo mode, running against the local Firebase emulators (see below).

| Sign in | Consent | Connect | Today |
|---|---|---|---|
| ![Sign in](docs/screenshots/sign-in.png) | ![Consent](docs/screenshots/consent.png) | ![Connect](docs/screenshots/connect.png) | ![Today](docs/screenshots/today.png) |

| Check-in | Check-in result | History | Settings |
|---|---|---|---|
| ![Check-in](docs/screenshots/check-in.png) | ![Check-in result](docs/screenshots/check-in-result.png) | ![History](docs/screenshots/history.png) | ![Settings](docs/screenshots/settings.png) |

The check-in result shows the fallback text because Gemini can't run without a real Firebase project.

## How it works

1. **Sign up** with email and password. You stay signed in after closing the app.
2. **Consent**, shown once: what's read, why, where it's stored, and how to delete it.
3. **Connect**: either "Connect Fitbit" (Google Health API, read-only) or "Try demo data".
4. **Today** shows your latest sleep, resting heart rate and HRV next to your usual range. Until there's enough data it shows "Learning your baseline: day X of 10".
5. When the last 3 days are all **off** (any one metric past its threshold), a banner asks you to **check in**: pick a mood from 1 to 5 and add an optional note.
6. **History** shows 30-day charts with your usual range shaded and a dot on each check-in day.
7. **Settings**: disconnect Fitbit, delete all your data, or sign out.

Every screen has a crisis footer with tappable numbers for 9-8-8 and Kids Help Phone.

### The baseline rules

All numbers live in [`src/config/thresholds.ts`](src/config/thresholds.ts). They are starting points for testing, not clinical cutoffs.

- **Usual value** for each metric: the median of the last 28 days, ignoring missing days.
- **A day is off** if sleep is more than 60 min under the median, resting HR more than 5 bpm over it, or HRV under 85% of it.
- **Flagged**: the last 3 calendar days are all off, and there are at least 10 days of data. A missing day breaks the streak.

The logic is pure TypeScript in [`src/lib/baseline.ts`](src/lib/baseline.ts), with Jest tests in [`__tests__/`](__tests__).

## Tech stack

- Expo SDK 58 with TypeScript and Expo Router, run as a **development build** (not Expo Go)
- Firebase JS SDK: Auth (email/password, AsyncStorage persistence) and Firestore
- Firebase AI Logic (`@react-native-firebase/ai`) for Gemini, protected by Firebase App Check
- Google Health API for Fitbit data, with OAuth through `@react-native-google-signin/google-signin`
- `react-native-svg` for the History charts, Jest + `jest-expo` for tests

## Setup

You need Node 22.18 or newer, Android Studio with an emulator that has **Google Play** (Play services are required for Google sign-in), and a Firebase project.

### 1. Install

```bash
npm install
cp .env.example .env
```

### 2. Firebase

In the [Firebase console](https://console.firebase.google.com):

1. **Authentication** → Sign-in method → enable **Email/Password**.
2. **Firestore Database** → create a database.
3. **Project settings** → add a **Web app**, then copy its config values into `.env`.
4. **Project settings** → add an **Android app** with package name `com.baseline.app` and your debug SHA-1 (see step 4 below). Download `google-services.json` into the project root. It is gitignored. Or put it elsewhere and set `GOOGLE_SERVICES_JSON` in `.env` to its path.
5. **AI Logic** → get started with the **Gemini Developer API**. This keeps the Gemini key on Google's servers, never in the app.
6. Deploy the security rules: `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`
7. Seed the resource list (the app can't write it): `gcloud auth application-default login`, then `npm run seed:resources`.

### 3. App Check (needed for Gemini)

AI Logic enforces App Check. Dev builds use the App Check **debug provider**:

1. Run the app and do one check-in.
2. Find the debug token in logcat: `adb logcat | grep -i "debug secret"` (PowerShell: `adb logcat | Select-String "debug secret"`).
3. Firebase console → App Check → Apps → your Android app → ⋮ → **Manage debug tokens** → add it.

Until the token is added, check-ins still work and save. They just show the fallback summary.

### 4. Google Health API (Fitbit)

In the [Google Cloud console](https://console.cloud.google.com), use the project behind your Firebase project:

1. **APIs & Services → Library** → enable the **Google Health API**.
2. **OAuth consent screen**: External, **Testing** mode, add your Gmail as a test user, and add the scopes
   `https://www.googleapis.com/auth/googlehealth.sleep.readonly` and
   `https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly`.
3. **Credentials → Create OAuth client ID → Android**: package `com.baseline.app`, plus the SHA-1 of the debug keystore. To get it, run `npx expo prebuild -p android`, then `cd android && ./gradlew signingReport` (use the `debug` variant). No client secret is created or needed.

In testing mode Google expires the login every 7 days. Baseline then sends you back to Connect with a message saying so.

### 5. Run

**Windows only:** in Android Studio, open SDK Manager → SDK Tools, tick *Show Package Details*, and install **CMake 3.31.6**. Expo Router pulls in Reanimated, whose C++ build paths are longer than the 260 characters the default CMake's ninja can handle. The config plugin [`plugins/withWindowsLongPathCMake.js`](plugins/withWindowsLongPathCMake.js) switches native builds to 3.31.6 when it's installed.

Start the emulator, then:

```bash
npx expo run:android   # builds and installs the dev build, then starts Metro
```

After the first build, `npx expo start` is enough unless you add a native package or change `app.config.ts`. Metro won't serve the app until `google-services.json` exists, because Expo checks that the file is there. On first launch the dev build may ask for "nearby devices" permission. That's the Expo dev launcher looking for Metro on your network, and the release app doesn't ask.

### Demo mode

Tap **Try demo data** on the Connect screen. It needs no Google login, so reviewers can use it. It loads 30 days of realistic values: around 7 h 20 min of sleep, a resting heart rate around 62 bpm and HRV around 45 ms, with normal day-to-day noise. The last 3 days are clearly off, so the check-in banner appears. If you open the app on a later day, the demo data is regenerated so it always ends today.

### Try it without a Firebase project (local emulators)

To click through the whole app (sign-up, consent, demo data, check-ins, delete) before setting up Firebase:

1. Start the emulators: `npm run emulators`. This needs Java 21 or newer, and the first run downloads `firebase-tools`.
2. In `.env`, set `EXPO_PUBLIC_USE_FIREBASE_EMULATORS=1` and `EXPO_PUBLIC_FIREBASE_PROJECT_ID=demo-baseline`. Any non-empty placeholder works for the other `EXPO_PUBLIC_FIREBASE_*` values.
3. Forward the emulator ports to the Android emulator: `adb reverse tcp:9099 tcp:9099` and `adb reverse tcp:8080 tcp:8080`.
4. Run the app. Gemini needs a real project, so check-ins show the fallback summary and resources. The native build still needs a `google-services.json`, but for this mode a placeholder file with package `com.baseline.app` is enough.

The emulators also enforce `firestore.rules`, so you can check them there. In testing, a second account got `403` when it tried to read or write the first account's data.

### Tests

```bash
npm test          # Jest: baseline math, demo data, Gemini parsing, Google Health parsing
npm run typecheck
```

## Privacy

- **What's stored:** one summary row per day (minutes asleep, resting HR, HRV) under `users/{uid}/days`. Check-ins (date, mood, note, summary, resource ids) go under `users/{uid}/checkins`, and your profile and usual values under `users/{uid}`. Raw heart rate samples are never requested or stored.
- **Who can read it:** only you. [`firestore.rules`](firestore.rules) lets a signed-in user read and write only their own `users/{uid}` tree. The `resources` list is read-only.
- **What Gemini sees:** the last 7 days of numbers (without dates), your median values, your mood score and the resource titles. It never sees your name, email or note.
- **Delete button:** Settings → **Delete my data** removes your whole `users/{uid}` tree, revokes Google access and signs you out. **Disconnect Fitbit** revokes Google access right away.
- **No diagnosis:** the prompt forbids it, and the app also throws away any summary that names a condition and shows a neutral fallback instead.
- **No secrets in the app:** Firebase web config values are public identifiers and live in `.env`. There is no OAuth client secret or Gemini API key anywhere in the app.

## Project structure

```
app/                    Expo Router screens
  _layout.tsx           sign-in guard (Stack.Protected)
  index.tsx             routes to sign-in / consent / connect / today
  (auth)/sign-in.tsx, (auth)/sign-up.tsx
  consent.tsx, connect.tsx, check-in.tsx
  (tabs)/today.tsx, (tabs)/history.tsx, (tabs)/settings.tsx
src/
  config/thresholds.ts  every tunable number
  config/resources.ts   the fixed resource list (seeded to Firestore)
  lib/firebase.ts       Firebase init
  lib/auth.ts           sign up / in / out, reset, error messages
  lib/baseline.ts       the baseline math (pure)
  lib/googleHealth.ts   OAuth + Google Health API fetching
  lib/gemini.ts         prompt, Gemini call, response checks
  lib/demoData.ts       demo data generator
  lib/data.ts, sync.ts, session.tsx, useUserData.ts
  components/CrisisFooter.tsx, MetricChart.tsx, ui.tsx
firestore.rules
scripts/seed-resources.mjs
plugins/withWindowsLongPathCMake.js   Windows build fix (see Run)
```

## What I'd build next

- **Background sync and a notification** when a check-in is suggested, so the app doesn't have to be opened first.
- **Server-side Google Health sync** (Cloud Functions plus webhooks) so tokens never live on the phone and data is fresh.
- **Per-user threshold tuning**, for example using each person's own day-to-day variation (standard deviation) instead of fixed offsets, validated with a clinician.
- **Delete the Firebase Auth account too**, after recent-login re-authentication, from the same delete flow.
- **Accessibility and localization pass** (French first, for Canadian students), plus dark mode.
- **Play Integrity App Check and Google OAuth verification** for a production release.
