/** Firebase app + Firestore, initialised once from the EXPO_PUBLIC_FIREBASE_* variables (.env). */
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { inMemoryPersistence, initializeAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// EXPO_PUBLIC_* variables are inlined at build time; they must be read with literal names.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let db: Firestore | null = null;
let auth: Auth | null = null;

export function firebaseApp(): FirebaseApp {
  const missing = Object.entries(config)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) {
    throw new Error(`Firebase config missing in .env: ${missing.join(', ')}`);
  }
  return getApps().length ? getApp() : initializeApp(config);
}

export function firestore(): Firestore {
  if (!db) db = getFirestore(firebaseApp());
  return db;
}

/**
 * Anonymous sign-in, only when a report is sent (SPEC.md §10.2). In-memory persistence: no
 * account is stored on the phone; a new anonymous id per app session is fine for reports.
 */
export async function ensureAnonymousUser(): Promise<void> {
  if (!auth) auth = initializeAuth(firebaseApp(), { persistence: inMemoryPersistence });
  if (!auth.currentUser) await signInAnonymously(auth);
}
