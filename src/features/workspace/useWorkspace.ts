import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import type { KpiDefinition, Membership } from '../../domain/types'
import { observeAuth } from '../../lib/auth'
import { clearActiveOrganizationId, getActiveOrganizationId } from '../../lib/organization-store'
import { subscribeToKpis } from '../../repositories/kpis'
import { subscribeToMyMembership } from '../../repositories/organizations'

export function useWorkspace() {
  const [user, setUser] = useState<User | null>(null)
  const [organizationId, setOrganizationId] = useState<string | null>(getActiveOrganizationId)
  const [kpis, setKpis] = useState<KpiDefinition[]>([])
  const [membership, setMembership] = useState<Membership | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => observeAuth((currentUser) => {
    setUser(currentUser)
    if (!currentUser) {
      setKpis([])
    }
  }), [])
  useEffect(() => {
    if (!organizationId || !user) { setMembership(null); return }
    return subscribeToMyMembership(organizationId, user.uid, setMembership, (reason) => setError(reason.message))
  }, [organizationId, user])
  useEffect(() => {
    if (!organizationId || !user || !membership?.active) { setKpis([]); return }
    return subscribeToKpis(organizationId, setKpis, (reason) => {
      // A saved organization may belong to a different Google account on a shared browser.
      if (reason.code === 'permission-denied') {
        clearActiveOrganizationId()
        setOrganizationId(null)
        setKpis([])
        setError('You do not have access to the previously selected workspace. Create or join an organization to continue.')
        return
      }
      setError(reason.message)
    })
  }, [organizationId, user, membership])
  return { user, organizationId, setOrganizationId, membership, kpis, error, setError }
}
