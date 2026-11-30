import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'

/** This module is the only client-side Firebase configuration boundary. */
const requiredConfigKeys = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_APP_ID'] as const

export const firebaseConfigured = requiredConfigKeys.every((key) => Boolean(import.meta.env[key]))

export type FirebaseServices = {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let services: FirebaseServices | null = null
let emulatorConnected = false

export function getFirebaseServices(): FirebaseServices {
  if (!firebaseConfigured) {
    throw new Error('Firebase is not configured. Add the VITE_FIREBASE_* values to .env.local.')
  }

  if (!services) {
    const app = getApps().length ? getApp() : initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    })
    services = { app, auth: getAuth(app), db: getFirestore(app) }
  }

  if (import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true' && !emulatorConnected) {
    connectAuthEmulator(services.auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(services.db, '127.0.0.1', 8080)
    emulatorConnected = true
  }

  return services
}
