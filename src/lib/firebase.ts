import { initializeApp, getApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// IMPORTANT: In Next.js client bundles, env vars are only inlined when accessed statically
// (e.g. `process.env.NEXT_PUBLIC_FOO`). Do not use dynamic indexing like `process.env[name]`.
function required(value: string | undefined, name: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  throw new Error(
    `[firebase] Missing required env var: ${name}. Add it to .env.local and restart \`npm run dev\`.`
  );
}

const apiKey = required(
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  'NEXT_PUBLIC_FIREBASE_API_KEY'
);
const authDomain = required(
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'
);
const projectId = required(
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID'
);
const storageBucket = required(
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET'
);
const messagingSenderId = required(
  process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'
);
const appId = required(
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  'NEXT_PUBLIC_FIREBASE_APP_ID'
);
const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || undefined;

const firebaseConfig = {
  apiKey,
  authDomain,
  projectId,
  storageBucket,
  messagingSenderId,
  appId,
  measurementId,
};

function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export const app = getFirebaseApp();
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
