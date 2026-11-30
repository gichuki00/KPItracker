import { useEffect, useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import type { MembershipInvitation, MembershipRole } from '../../domain/types'
import { acceptInvitation, createInvitation, subscribeToMyInvitations } from '../../repositories/invitations'

const roles: MembershipRole[] = ['employee', 'manager', 'hr_admin', 'viewer']

export function InvitationsPanel({ organizationId, user, isAdmin, onError }: { organizationId: string; user: User; isAdmin: boolean; onError: (error: unknown) => void }) {
  const [invitations, setInvitations] = useState<MembershipInvitation[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => { if (!user.email) return; return subscribeToMyInvitations(organizationId, user.email, setInvitations, onError) }, [organizationId, user.email, onError])
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true); setNotice(null)
    try { await createInvitation(organizationId, user, String(form.get('email') || ''), String(form.get('role')) as MembershipRole); event.currentTarget.reset(); setNotice('Invitation created. Share the join link with this colleague.') } catch (error) { onError(error) } finally { setBusy(false) }
  }
  async function accept(invitation: MembershipInvitation) {
    setBusy(true); setNotice(null)
    try { await acceptInvitation(organizationId, invitation, user); setNotice('Invitation accepted. Your workspace access is now active.') } catch (error) { onError(error) } finally { setBusy(false) }
  }
  const joinLink = `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(organizationId)}`
  return <section className="invitations"><h3>{isAdmin ? 'Invite colleagues' : 'Organization invitation'}</h3>{isAdmin && <form className="invite-form" onSubmit={invite}><label>Work email<input type="email" name="email" required placeholder="colleague@company.com" /></label><label>Role<select name="role">{roles.map((role) => <option key={role} value={role}>{role.replace('_', ' ')}</option>)}</select></label><button className="secondary-button" disabled={busy}>Create invitation</button></form>}{isAdmin && <p className="note">Join link: <code>{joinLink}</code></p>}{invitations.map((invitation) => <div className="invitation" key={invitation.id}><span><b>{invitation.role.replace('_', ' ')}</b> access invitation for {invitation.email}</span><button className="primary-button" disabled={busy} onClick={() => accept(invitation)}>Accept invitation</button></div>)}{notice && <p className="success">{notice}</p>}{!isAdmin && invitations.length === 0 && <p className="note">No active invitation was found for {user.email}. Ask your organization administrator to invite this email address.</p>}</section>
}
