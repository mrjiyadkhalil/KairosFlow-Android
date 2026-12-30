import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, type Firestore } from "firebase/firestore";
import type {
  DailyStatsMap,
  SessionRecord,
  Settings,
  TaskItem,
} from "../types/kairos";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let db: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
  } catch (err) {
    console.warn("Firebase initialization warning:", err);
  }
}

export interface CloudUserPayload {
  settings?: Partial<Settings>;
  stats?: DailyStatsMap;
  sessions?: SessionRecord[];
  tasks?: TaskItem[];
  activeTaskId?: string | null;
  achievements?: string[];
  displayName?: string;
  photoURL?: string;
  updatedAt?: string;
}

export async function fetchCloudUserData(
  userId: string
): Promise<CloudUserPayload | null> {
  if (!db || !userId) return null;
  try {
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) return {};
    return snap.data() as CloudUserPayload;
  } catch (err) {
    console.warn("Firestore fetch failed (offline or network error):", err);
    return null;
  }
}

export async function pushCloudUserData(
  userId: string,
  payload: CloudUserPayload
): Promise<boolean> {
  if (!db || !userId) return false;
  try {
    await setDoc(
      doc(db, "users", userId),
      {
        ...payload,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn("Firestore sync failed (will retry when online):", err);
    return false;
  }
}

export { db };
