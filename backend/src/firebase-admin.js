import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

function serviceAccount() {
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!encoded) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.')
  try { return JSON.parse(encoded) } catch { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.') }
}

const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount()), projectId: process.env.FIREBASE_PROJECT_ID })
export const adminAuth = getAuth(app)
export const adminDb = getFirestore(app)
