// Shares "who is signed in" and their users/{uid} document with every screen.
// `undefined` means still loading; `null` means signed out / no document yet.

import type { User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { subscribeToAuth } from './auth';
import { auth, db } from './firebase';
import type { Profile } from './types';

interface Session {
  user: User | null | undefined;
  profile: Profile | null | undefined;
  /** True while deleting data and signing out, so the app shows a spinner instead of half-deleted screens. */
  leaving: boolean;
  setLeaving: (leaving: boolean) => void;
}

const SessionContext = createContext<Session>({
  user: undefined,
  profile: undefined,
  leaving: false,
  setLeaving: () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  // Remember whose document this is, so a new sign-in never briefly sees the previous user's profile.
  const [profileState, setProfileState] = useState<{ uid: string; profile: Profile | null } | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => subscribeToAuth(setUser), []);

  useEffect(() => {
    if (!user) {
      setProfileState(null);
      setLeaving(false); // sign-out finished
      return;
    }
    // Live listener, so consent / connect / delete changes reach every screen at once.
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => setProfileState({ uid: user.uid, profile: snap.exists() ? (snap.data() as Profile) : null }),
      (error) => {
        // Signing out briefly leaves this listener running without permission; ignore that.
        if (auth.currentUser) console.warn('Profile listener error', error);
      },
    );
  }, [user]);

  const profile =
    user === undefined ? undefined : user === null ? null : profileState?.uid === user.uid ? profileState.profile : undefined;

  return (
    <SessionContext.Provider value={{ user, profile, leaving, setLeaving }}>{children}</SessionContext.Provider>
  );
}

export function useSession(): Session {
  return useContext(SessionContext);
}

/**
 * The signed-in user's id. Screens behind the sign-in guard can still render once
 * with null while signing out, so callers should skip work when it's null.
 */
export function useUid(): string | null {
  return useSession().user?.uid ?? null;
}
