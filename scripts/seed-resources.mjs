// Writes the resource list (src/config/resources.ts) into Firestore's `resources` collection.
// The app can't write there (see firestore.rules), so this runs on your computer with the
// Firebase Admin SDK, which bypasses security rules.
//
// Usage (needs Node 22.18+ to import the .ts file directly):
//   1. Sign in once:  gcloud auth application-default login
//      (or set GOOGLE_APPLICATION_CREDENTIALS to a service-account key kept OUTSIDE this repo)
//   2. npm run seed:resources
//
// The project id comes from EXPO_PUBLIC_FIREBASE_PROJECT_ID in .env.

import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { SEED_RESOURCES } from '../src/config/resources.ts';

const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
if (!projectId) {
  console.error('EXPO_PUBLIC_FIREBASE_PROJECT_ID is not set. Fill in .env first.');
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();

const batch = db.batch();
for (const { id, title, url, category } of SEED_RESOURCES) {
  batch.set(db.collection('resources').doc(id), { title, url, category });
}
await batch.commit();
console.log(`Seeded ${SEED_RESOURCES.length} resources into project ${projectId}.`);
