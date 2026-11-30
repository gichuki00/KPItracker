import { collection, doc, onSnapshot, serverTimestamp, writeBatch, type Unsubscribe } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import type { Membership, Organization } from '../domain/types'
import { getFirebaseServices } from '../lib/firebase'
import { firestorePaths } from '../lib/firestore-paths'

export async function createOrganization(user: User, name: string, timezone: string): Promise<string> {
  const trimmedName = name.trim()
  if (!trimmedName || trimmedName.length > 100) throw new Error('Organization name must be between 1 and 100 characters.')

  const { db } = getFirebaseServices()
  const organizationReference = doc(collection(db, 'organizations'))
  const membershipReference = doc(db, firestorePaths.member(organizationReference.id, user.uid))
  const batch = writeBatch(db)
  const organization: Omit<Organization, 'id' | 'createdAt' | 'updatedAt'> & { createdAt: ReturnType<typeof serverTimestamp>; updatedAt: ReturnType<typeof serverTimestamp> } = { name: trimmedName, timezone, createdBy: user.uid, schemaVersion: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  const membership: Omit<Membership, 'createdAt' | 'updatedAt'> & { createdAt: ReturnType<typeof serverTimestamp>; updatedAt: ReturnType<typeof serverTimestamp> } = { userId: user.uid, email: user.email, displayName: user.displayName, role: 'org_admin', active: true, createdBy: user.uid, invitationId: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  batch.set(organizationReference, organization)
  batch.set(membershipReference, membership)
  await batch.commit()
  return organizationReference.id
}

export function subscribeToMyMembership(organizationId: string, userId: string, onData: (membership: Membership | null) => void, onError: (error: Error) => void): Unsubscribe {
  const { db } = getFirebaseServices()
  return onSnapshot(doc(db, firestorePaths.member(organizationId, userId)), (snapshot) => onData(snapshot.exists() ? ({ userId: snapshot.id, ...snapshot.data() } as Membership) : null), onError)
}
