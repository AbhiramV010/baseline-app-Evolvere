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
} from 'firebase/firestore';
import { DEFAULT_RESOURCE_IDS, SEED_RESOURCES } from '../config/resources';
import { computeBaseline } from './baseline';
import { addDays, todayKey } from './dates';
import { db } from './firebase';
import type { CheckIn, DataSource, DayMetrics, Profile, Resource } from './types';

const BATCH_LIMIT = 450; // Firestore allows 500 writes per batch; stay under it.

const userDoc = (uid: string) => doc(db, 'users', uid);
const daysCol = (uid: string) => collection(db, 'users', uid, 'days');
const checkinsCol = (uid: string) => collection(db, 'users', uid, 'checkins');

export async function updateUserDoc(uid: string, fields: Partial<Profile>): Promise<void> {
  await setDoc(userDoc(uid), { ...fields, updatedAt: serverTimestamp() }, { merge: true });
}

export function recordConsent(uid: string): Promise<void> {
  return updateUserDoc(uid, { consentedAt: serverTimestamp() });
}

/** Days from `sinceDate` (inclusive) onwards, oldest first. */
export async function loadDays(uid: string, sinceDate: string): Promise<DayMetrics[]> {
  // Document IDs are YYYY-MM-DD, but we also store `date` as a field so it can be queried.
  const snap = await getDocs(query(daysCol(uid), where('date', '>=', sinceDate), orderBy('date')));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      date: d.id,
      sleepMin: data.sleepMin ?? null,
      restingHr: data.restingHr ?? null,
      hrv: data.hrv ?? null,
    };
  });
}

/** Writes daily summaries, then recomputes and stores the baseline from the last 35 days. */
export async function saveDays(uid: string, days: DayMetrics[], source: DataSource): Promise<void> {
  for (let i = 0; i < days.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const day of days.slice(i, i + BATCH_LIMIT)) {
      batch.set(doc(daysCol(uid), day.date), {
        date: day.date,
        sleepMin: day.sleepMin,
        restingHr: day.restingHr,
        hrv: day.hrv,
        source,
      });
    }
    await batch.commit();
  }
  const recent = await loadDays(uid, addDays(todayKey(), -35));
  await updateUserDoc(uid, { source, baseline: computeBaseline(recent) });
}

/** Replaces all stored days with a new set (used when switching data source). */
export async function replaceDays(uid: string, days: DayMetrics[], source: DataSource): Promise<void> {
  await deleteCollection(daysCol(uid));
  await saveDays(uid, days, source);
}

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

export function defaultResources(all: Resource[]): Resource[] {
  const pick = DEFAULT_RESOURCE_IDS.map((id) => all.find((r) => r.id === id) ?? SEED_RESOURCES.find((r) => r.id === id));
  return pick.filter((r): r is Resource => !!r);
}

/** Deletes users/{uid} and everything under it. */
export async function deleteAllUserData(uid: string): Promise<void> {
  await deleteCollection(daysCol(uid));
  await deleteCollection(checkinsCol(uid));
  await deleteDoc(userDoc(uid));
}

async function deleteCollection(col: CollectionReference): Promise<void> {
  const snap = await getDocs(col);
  for (let i = 0; i < snap.docs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + BATCH_LIMIT).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}
