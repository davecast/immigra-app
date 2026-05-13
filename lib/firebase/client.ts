"use client";

import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { GoogleAuthProvider, getAuth, type Auth } from "firebase/auth";

type ClientFirebaseConfig = FirebaseOptions & {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

function requireClientEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        `Set it in your .env to initialize the Firebase Web SDK.`,
    );
  }
  return value;
}

function getClientFirebaseConfig(): ClientFirebaseConfig {
  // Next.js inlines `NEXT_PUBLIC_*` only at literal `process.env.NAME` references in
  // client bundles; dynamic `process.env[name]` access reads undefined in the browser.
  const config: ClientFirebaseConfig = {
    apiKey:     requireClientEnv("NEXT_PUBLIC_FIREBASE_API_KEY",     process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: requireClientEnv("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId:  requireClientEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID",  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    appId:      requireClientEnv("NEXT_PUBLIC_FIREBASE_APP_ID",      process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  };

  const storageBucket     = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const measurementId     = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

  if (storageBucket)     config.storageBucket     = storageBucket;
  if (messagingSenderId) config.messagingSenderId = messagingSenderId;
  if (measurementId)     config.measurementId     = measurementId;

  return config;
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

function getFirebaseApp(): FirebaseApp {
  if (firebaseApp) return firebaseApp;
  const existing = getApps()[0];
  firebaseApp = existing ?? initializeApp(getClientFirebaseConfig());
  return firebaseApp;
}

export function getFirebaseAuth(): Auth {
  if (firebaseAuth) return firebaseAuth;
  firebaseAuth = getAuth(getFirebaseApp());
  return firebaseAuth;
}

export const googleAuthProvider = new GoogleAuthProvider();
