import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth'
import { getFirebaseServices } from './firebase'

const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

export function observeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(getFirebaseServices().auth, callback)
}

export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(getFirebaseServices().auth, googleProvider)
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(getFirebaseServices().auth)
}
