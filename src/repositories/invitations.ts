import { addDoc, collection, doc, onSnapshot, query, serverTimestamp, where, writeBatch, type Unsubscribe } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import type { Membership, MembershipInvitation, MembershipRole } from '../domain/types'
import { getFirebaseServices } from '../lib/firebase'
import { firestorePaths } from '../lib/firestore-paths'

export async function createInvitation(organizationId: string, user: User, email: string, role: MembershipRole): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase()
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) throw new Error('Enter a valid work email address.')
  if (!['employee', 'manager', 'hr_admin', 'viewer'].includes(role)) throw new Error('Choose a valid invitation role.')
  const { db } = getFirebaseServices()
  await addDoc(collection(db, firestorePaths.invitations(organizationId)), { email: normalizedEmail, role, active: true, createdBy: user.uid, createdAt: serverTimestamp() })
}

export function subscribeToMyInvitations(organizationId: string, email: string, onData: (invitations: MembershipInvitation[]) => void, onError: (error: Error) => void): Unsubscribe {
  const { db } = getFirebaseServices()
  return onSnapshot(query(collection(db, firestorePaths.invitations(organizationId)), where('email', '==', email.toLowerCase()), where('active', '==', true)), (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as MembershipInvitation)), onError)
}

export async function acceptInvitation(organizationId: string, invitation: MembershipInvitation, user: User): Promise<void> {
  if (!user.email || user.email.toLowerCase() !== invitation.email.toLowerCase()) throw new Error('This invitation does not match the signed-in account.')
  const { db } = getFirebaseServices()
  const batch = writeBatch(db)
  const membership: Omit<Membership, 'createdAt' | 'updatedAt'> & { createdAt: ReturnType<typeof serverTimestamp>; updatedAt: ReturnType<typeof serverTimestamp> } = { userId: user.uid, email: user.email.toLowerCase(), displayName: user.displayName, role: invitation.role, active: true, createdBy: user.uid, invitationId: invitation.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  batch.set(doc(db, firestorePaths.member(organizationId, user.uid)), membership)
  batch.delete(doc(db, firestorePaths.invitation(organizationId, invitation.id)))
  await batch.commit()
}
