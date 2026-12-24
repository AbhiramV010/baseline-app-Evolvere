// Firestore reads and writes, kept in one place so screens stay simple.
// Only daily summaries are stored; raw heart rate samples never reach Firestore.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { SEED_RESOURCES } from '../config/resources';
import { computeBaseline } from './baseline';
import { consentScope } from './consent';
import { addDays, todayKey } from './dates';
import { db } from './firebase';
import { keepManualSleep, type StoredDay } from './manualSleep';
import type { CheckIn, DataSource, DayMetrics, Profile, Resource } from './types';

const BATCH_LIMIT = 450; // Firestore allows 500 writes per batch; stay under it.

const userDoc = (uid: string) => doc(db, 'users', uid);
const daysCol = (uid: string) => collection(db, 'users', uid, 'days');
const checkinsCol = (uid: string) => collection(db, 'users', uid, 'checkins');

export async function updateUserDoc(uid: string, fields: Partial<Profile>): Promise<void> {
  await setDoc(userDoc(uid), { ...fields, updatedAt: serverTimestamp() }, { merge: true });
}

export function recordConsent(uid: string, isAdult: boolean): Promise<void> {
  return updateUserDoc(uid, { consentedAt: serverTimestamp(), isAdult, consentScope: consentScope() });
}

function toDay(d: QueryDocumentSnapshot): DayMetrics {
  const data = d.data();
  return { date: d.id, sleepMin: data.sleepMin ?? null, restingHr: data.restingHr ?? null, hrv: data.hrv ?? null };
}

/** Days from `sinceDate` (inclusive) onwards, oldest first. */
export async function loadDays(uid: string, sinceDate: string): Promise<DayMetrics[]> {
  // Document IDs are YYYY-MM-DD, but we also store `date` as a field so it can be queried.
  const snap = await getDocs(query(daysCol(uid), where('date', '>=', sinceDate), orderBy('date')));
  return snap.docs.map(toDay);
}

const daysFrom = (uid: string, source: DataSource) => getDocs(query(daysCol(uid), where('source', '==', source)));

async function writeDays(uid: string, days: DayMetrics[], source: DataSource): Promise<void> {
  const rows: StoredDay[] =
    source === 'google-health'
      ? keepManualSleep(days, (await daysFrom(uid, 'manual')).docs.map(toDay))
      : days.map((day) => ({ ...day, source }));
  for (let i = 0; i < rows.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const { date, sleepMin, restingHr, hrv, source: from } of rows.slice(i, i + BATCH_LIMIT)) {
      batch.set(doc(daysCol(uid), date), { date, sleepMin, restingHr, hrv, source: from });
    }
    await batch.commit();
  }
}

/** Recomputes the baseline from the last 35 days and stores it with the data source. */
async function updateBaseline(uid: string, source: DataSource): Promise<void> {
  const recent = await loadDays(uid, addDays(todayKey(), -35));
  await updateUserDoc(uid, { source, baseline: computeBaseline(recent) });
}

/** Adds or updates daily summaries, then refreshes the baseline. */
export async function saveDays(uid: string, days: DayMetrics[], source: DataSource): Promise<void> {
  await writeDays(uid, days, source);
  await updateBaseline(uid, source);
}

/**
 * Replaces all stored days with a new set (used when switching data source).
 * The new days are written before old ones are removed, so a lost connection can't leave
 * the user with nothing. An empty set is refused: it would only delete.
 */
export async function replaceDays(uid: string, days: DayMetrics[], source: DataSource): Promise<void> {
  if (days.length === 0) throw new Error('replaceDays needs at least one day');
  await writeDays(uid, days, source);
  const newDates = new Set(days.map((d) => d.date));
  const stored = await getDocs(daysCol(uid));
  // Sleep the user typed in can't be fetched again, so a Fitbit import never removes it.
  const keep = (d: QueryDocumentSnapshot) =>
    newDates.has(d.id) || (source === 'google-health' && d.data().source === 'manual');
  await deleteDocs(stored.docs.filter((d) => !keep(d)).map((d) => d.ref));
  await updateBaseline(uid, source);
}

/** Switches to typed-in sleep. Real days are kept; made-up ones are removed. */
export async function startManualEntry(uid: string): Promise<void> {
  await deleteDocs((await daysFrom(uid, 'demo')).docs.map((d) => d.ref));
  await updateBaseline(uid, 'manual');
}

/** Saves one night's typed-in sleep, leaving any heart data already stored for that day. */
export async function saveManualSleep(uid: string, date: string, sleepMin: number): Promise<void> {
  await setDoc(doc(daysCol(uid), date), { date, sleepMin, source: 'manual' }, { merge: true });
  await updateBaseline(uid, 'manual');
}

/** True when made-up days are stored, which must never be shown as the user's own. */
export const hasDemoDays = async (uid: string) => !(await daysFrom(uid, 'demo')).empty;

/** True when typed-in sleep is stored, which can't be fetched again once it's gone. */
export const hasManualDays = async (uid: string) => !(await daysFrom(uid, 'manual')).empty;

export async function loadCheckIns(uid: string, sinceDate: string): Promise<CheckIn[]> {
  const snap = await getDocs(query(checkinsCol(uid), where('date', '>=', sinceDate), orderBy('date', 'desc'), limit(100)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CheckIn, 'id'>) }));
}

export async function saveCheckIn(uid: string, checkIn: Omit<CheckIn, 'id'>): Promise<void> {
  await addDoc(checkinsCol(uid), checkIn);
}

/** The resource list from Firestore, or the bundled list if the collection hasn't been seeded. */
export async function loadResources(): Promise<Resource[]> {
  try {
    const snap = await getDocs(collection(db, 'resources'));
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Resource, 'id'>) }));
    if (list.length > 0) return list;
  } catch (e) {
    if (__DEV__) console.warn('Could not load resources from Firestore, using bundled list', e);
  }
  return SEED_RESOURCES;
}

/** Deletes users/{uid} and everything under it. */
export async function deleteAllUserData(uid: string): Promise<void> {
  await deleteCollection(daysCol(uid));
  await deleteCollection(checkinsCol(uid));
  // Last, so that after a failure part-way the user still has a profile and can try again.
  await deleteDoc(userDoc(uid));
}

async function deleteCollection(col: CollectionReference): Promise<void> {
  await deleteDocs((await getDocs(col)).docs.map((d) => d.ref));
}

async function deleteDocs(refs: DocumentReference[]): Promise<void> {
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    refs.slice(i, i + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}
