# Kilter: features

Kilter is an Android app for students. It learns what is usual for one person from their sleep, resting heart rate and heart rate variability (HRV), and offers a check-in when those numbers stay off their usual for several days.

It never diagnoses. It only describes changes compared with the person's own usual.

This file describes what the code does today.

## 1. App flow

| Order | Screen | Shown when |
|---|---|---|
| 1 | Sign in / Sign up | Nobody is signed in |
| 2 | Consent | Signed in, consent not recorded |
| 3 | Connect | Consent recorded, no data source chosen |
| 4 | Today, History, Settings tabs, plus Check-in and Delete my data | A data source is set |

- Guards in `app/_layout.tsx` choose the screen from the signed-in user and their `users/{uid}` document. When either changes, the app moves on by itself.
- A spinner shows until both are known, so the wrong screen never flashes up.
- Connect stays reachable after setup, for an expired Fitbit login or to change source.

## 2. Accounts

Files: `src/lib/auth.ts`, `app/(auth)/`

- **Sign up:** optional first name, email, and a password of at least 6 characters. Creates `users/{uid}` straight away.
- **Sign in:** email and password. The password field clears after a failed attempt.
- **Forgot password:** sends a reset email to the address typed in. The confirmation is worded the same whether or not the account exists.
- **Stay signed in:** the session is kept in AsyncStorage after the app closes.
- **Sign out:** from Settings.
- **Delete account:** from Settings, after entering the password again (see section 11).
- **Error messages:** Firebase error codes are turned into plain English, including wrong password, email in use, too many attempts and no connection.

There is no Google sign-in for accounts. Google is only used to connect Fitbit data.

## 3. Consent

File: `app/consent.tsx`

Shown once, before any data is connected. It covers what is read, why, where it is stored, what is sent to Gemini, how to delete it, and that Kilter is not a medical device. "I understand, continue" saves `consentedAt`, and the screen does not come back unless the data is deleted.

## 4. Data sources

Files: `app/connect.tsx`, `src/lib/sync.ts`

There are three sources. Check-ins are kept when the source changes.

| Choice | Source | What happens to stored days |
|---|---|---|
| Connect Fitbit | `google-health` | Replaced by the import, but only once it has returned data. Sleep the user typed in is kept |
| I don't have a wearable | `manual` | Real days are kept, demo days are removed |
| Demo month | `demo` | Replaced. The app asks first if there is typed-in sleep |

New days are written before old ones are removed, so a lost connection can't leave the user with nothing.

### Fitbit, through the Google Health API

File: `src/lib/googleHealth.ts`

- Asks for two read-only scopes: sleep, and health metrics. If the user unticks one, the app asks again.
- Reads three daily values: minutes asleep, resting heart rate, and average HRV (RMSSD). Raw heart rate samples are never requested.
- Sleep counts towards the local date it ended on. Several sleeps on one day are added together.
- **First connection** imports the last 35 days.
- **Later refreshes** re-read the last 7 days, so late-syncing devices fill in. This happens when Today opens, at most every 15 minutes, or on pull to refresh.
- **No data returned:** Connect explains that the Fitbit may not have synced. Stored days are not touched. The source is set to Fitbit unless demo days are stored, which would then be mislabelled.
- **Expired or revoked login:** the user goes back to Connect. The message explains that Google requires a new sign-in every 7 days while the app is in testing mode.
- **Cancelled login:** a short message, and the user can try again.
- There is no client secret in the app.

### Manual sleep entry

Files: `src/components/SleepEntry.tsx`, `src/lib/manualSleep.ts`

- Today asks "How long did you sleep last night?" until that day's sleep is saved. It can be changed later the same day.
- Hours and minutes (in steps of 5) start at the user's usual sleep, or 8 hours before there is one. The most is 16 hours.
- Heart rate and HRV say "Connect a device to see this" and open Connect.
- The baseline and flags work from sleep alone.
- If a Fitbit is connected later, its sleep wins where it has some. Otherwise the typed-in sleep stays.

### Demo data

File: `src/lib/demoData.ts`

Three made-up months of 30 days. No Google login needed.

| Scenario | Days | Flag |
|---|---|---|
| Steady month | 30 usual days | No |
| Exam crunch | 26 usual days, then 4 off | Yes |
| Bouncing back | 20 usual days, 5 off, then 5 usual | No |

- Usual days are about 7 h 20 min of sleep, 62 bpm and 45 ms HRV, with day-to-day noise. Off days have about 90 min less sleep, 7 bpm more and 20% lower HRV.
- A fixed seed gives the same numbers every time. If the app is opened on a later day, the month is rebuilt to end today.
- Today shows a "Demo data" label.

## 5. Baseline rules

Files: `src/lib/baseline.ts` (pure functions), `src/config/thresholds.ts` (every number)

| Setting | Value | Meaning |
|---|---|---|
| `windowDays` | 28 | Days used to work out the usual value |
| `minDaysBeforeFlags` | 10 | Days with data needed before any flag |
| `streakDays` | 3 | Off days in a row that trigger a check-in |
| `maxDaysSinceLatest` | 1 | The newest data must be from today or yesterday to flag |
| `sleepDropMin` | 60 | Sleep is off when more than 60 min under usual |
| `restingHrRiseBpm` | 5 | Resting heart rate is off when more than 5 bpm over usual |
| `hrvDropRatio` | 0.85 | HRV is off when under 85% of usual |

These are starting points for testing, not clinical cutoffs.

- **Usual value:** the median of each metric over the 28 calendar days ending on the newest day with data. Missing values are ignored.
- **Off day:** any one metric crosses its threshold. Only the direction in the table counts, so extra sleep is never off.
- **Missing values** never count as off. A missing day breaks the streak.
- **Flagged:** at least 10 days have data, and the 3 calendar days ending on the newest day are all off. That newest day must be today or yesterday, so an old streak never flags.
- **Usual range:** the threshold on the watched side, mirrored on the other side. Charts and labels use it.

## 6. Today

File: `app/(tabs)/today.tsx`

- **Headline** on one line: "4 days off your usual", "A bit off your usual", "Close to your usual", "Learning your usual", "No recent numbers" or "No numbers yet".
- **Check-in panel** when flagged. It is the only solid block of colour on the screen. Otherwise there is a "Check in anyway" button once there is data. After checking in today, a thank-you message replaces both.
- **Sleep:** the latest night in very large type, how far it is from usual, and a 14-night bar chart with a dashed line at the usual value.
- **Resting heart rate and HRV:** side by side in one card, with how far each is from usual.
- Values and bars are bright when off the usual. The text says so too.
- Tapping a metric opens it in History.
- **Learning progress:** a 10-step bar and "Day X of 10" until there is enough data.
- The date of the newest numbers when they are not from today.
- Pull down to refresh.

## 7. Check-in

File: `app/check-in.tsx`

1. Pick a mood from 1 to 5: Very low, Low, Okay, Good, Very good. The chosen word shows in large type. This is required.
2. Add an optional note of up to 500 characters.
3. See a short summary and suggested resources, which open in the browser.

At mood 1, 9-8-8 and Kids Help Phone always come first, above the summary, with buttons to call or text. They come from the app itself, so nothing Gemini returns can change them (`src/lib/checkInResult.ts`). They also show while the summary is loading and if it fails.

The check-in is saved with its date, mood, note, summary and resource ids. If saving fails, the result still shows with a warning.

## 8. Gemini summary

File: `src/lib/gemini.ts`

- Uses Firebase AI Logic with the model `gemini-3.1-flash-lite`. The Gemini key is not in the app.
- Firebase App Check protects the calls: the debug provider in dev builds, Play Integrity in release builds.
- **Sent:** the last 7 days of numbers without dates, the usual values, the mood score, and resource ids with titles.
- **Never sent:** name, email or the note.
- **Prompt rules:** describe patterns only, never diagnose, guess causes or give medical advice, stay under 40 words, be kind, and pick 2 or 3 resources.

Every reply is checked before it is shown:

- It must be valid JSON with a summary and a list of resource ids.
- A summary containing a diagnostic word, such as "disorder" or "insomnia", is thrown away.
- Summaries over 40 words are cut.
- Unknown and repeated resource ids are dropped. At most 3 are shown, and defaults are added if there are fewer than 2.

If the call or the check fails, the user sees a fixed fallback message with Good2Talk and Kids Help Phone.

## 9. Resources

Files: `src/config/resources.ts`, `scripts/seed-resources.mjs`

A fixed list of 10 Canadian and general resources covering crisis lines, someone to talk to, skills, sleep, activity and learning. Gemini can only choose from this list.

The app reads the list from Firestore and uses the bundled copy if that is empty or unreachable. `npm run seed:resources` writes it to Firestore, because the app itself cannot.

## 10. History

File: `app/(tabs)/history.tsx`

- A switch between Sleep, Heart rate and HRV, showing one 30-day chart at a time.
- The usual value and the number of days off it.
- Sleep is a bar chart with a dashed line at the usual value. The others are line charts over the shaded usual range.
- Days off the usual are bright, missing days are gaps, and dots under the chart mark check-in days.
- The 10 most recent check-ins from the last 35 days, with date, mood and summary.
- Pull down to reload.

## 11. Settings

Files: `app/(tabs)/settings.tsx`, `app/delete-account.tsx`, `src/lib/deleteEverything.ts`

- **Data source:** shows the current one.
- **Disconnect Fitbit:** revokes Google access and returns to Connect. Stored days stay until they are deleted or replaced.
- **Change data source:** shown for the other sources. Returns to Connect.
- **Account:** shows the email, with sign out.
- **Delete my data:** asks for the password again, and nothing is deleted unless it is right. It then revokes Google access, deletes all days, check-ins and the profile, and last of all the sign-in account.
- If the connection drops part-way through deleting, the account is still there and the user is told to delete again to finish.

## 12. Crisis footer

File: `src/components/CrisisFooter.tsx`

Pinned to the bottom of every screen, including loading screens. Every link opens the phone or SMS app:

- Call or text 9-8-8
- Kids Help Phone: call 1-800-668-6868, or text CONNECT to 686868

## 13. Design: Material 3, always dark

Files: `src/theme.ts`, `src/components/`

- **Always dark.** There is no light theme or theme setting. System dialogs are set to dark too.
- **Colour:** one fixed green Material 3 dark scheme, the same on every phone. Wallpaper colours (Material You) are not used.
- **Off the usual:** bright (`primary`), while usual days are muted.
- **Shape:** Material 3 corners, with pill buttons, 28 px cards and pill-shaped selected options. Depth comes from surface tones, not shadows.
- **Fonts:** a custom bolder cut of Doto (`assets/fonts/DotoHeavy.ttf`, built by `scripts/build-doto-heavy.py`) for headings and big numbers, never under 20 px. Fraunces for everything else.
- **Errors and deleting** use the Material error colours.
- **Wide screens:** content is capped at 480 px and centred.

## 14. Stored data and access

| Path | Fields |
|---|---|
| `users/{uid}` | `displayName`, `source`, `demoScenario`, `baseline`, `consentedAt`, `updatedAt` |
| `users/{uid}/days/{YYYY-MM-DD}` | `date`, `sleepMin`, `restingHr`, `hrv`, `source` (`google-health`, `manual` or `demo`) |
| `users/{uid}/checkins/{id}` | `date`, `mood`, `note`, `summary`, `resourceIds` |
| `resources/{id}` | `title`, `url`, `category` |

`firestore.rules` lets users read and write only their own `users/{uid}` data. Signed-in users can read resources, and nobody can write them from the app. Everything else is denied. The rules do not restrict which source values are used.

## 15. Developer features

- **Local emulators:** `npm run emulators` with `EXPO_PUBLIC_USE_FIREBASE_EMULATORS=1` runs Auth and Firestore locally, in dev builds only.
- **Config check:** the app stops with a clear error if a Firebase value is missing from `.env`.
- **Windows build fix:** `plugins/withWindowsLongPathCMake.js` uses CMake 3.31.6 when it is installed, to avoid long-path errors.
- **Tests:** `npm test` covers the baseline rules, demo scenarios, manual sleep, Fitbit import, crisis lines, deleting, Gemini prompt and reply checks, and Google Health parsing. `npm run typecheck` checks types.

## 16. Current limits

- Android is the main target. On web, check-ins always use the fallback summary.
- Sleep can only be typed in for today, not for earlier nights.
- Data only syncs while the app is open. There are no notifications.
- Notes are saved but not shown anywhere in the app.
- The home screen icon still uses the old indigo colour.
