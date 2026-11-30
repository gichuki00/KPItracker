import { useCallback, useState, type FormEvent } from 'react'
import { firebaseConfigured } from '../lib/firebase'
import { signInWithGoogle, signOut } from '../lib/auth'
import { clearActiveOrganizationId, setActiveOrganizationId } from '../lib/organization-store'
import { createOrganization } from '../repositories/organizations'
import { useWorkspace } from '../features/workspace/useWorkspace'
import { KpiWorkspace } from '../features/kpis/KpiWorkspace'
import { KpiDashboard } from '../features/dashboard/KpiDashboard'
import { InvitationsPanel } from '../features/members/InvitationsPanel'
import { HelpChatbot } from '../features/help/HelpChatbot'
import { CurrencyRateProvider } from '../domain/currency'

export function App() {
  return <CurrencyRateProvider><AppContent /></CurrencyRateProvider>
}

function AppContent() {
  const { user, organizationId, setOrganizationId, membership, kpis, error, setError } = useWorkspace()
  const [organizationName, setOrganizationName] = useState('')
  const [busy, setBusy] = useState(false)
  const showError = useCallback((reason: unknown) => setError(reason instanceof Error ? reason.message : 'An unexpected error occurred.'), [])

  async function handleSignIn() {
    setBusy(true); setError(null)
    try { await signInWithGoogle() } catch (reason) { showError(reason) } finally { setBusy(false) }
  }
  async function handleSignOut() {
    setBusy(true)
    try { await signOut(); clearActiveOrganizationId(); setOrganizationId(null) } catch (reason) { showError(reason) } finally { setBusy(false) }
  }
  async function handleCreateOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setBusy(true); setError(null)
    try {
      const id = await createOrganization(user, organizationName, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
      setActiveOrganizationId(id); setOrganizationId(id)
    } catch (reason) { showError(reason) } finally { setBusy(false) }
  }
  function leaveJoinWorkspace() {
    clearActiveOrganizationId()
    window.history.replaceState({}, '', window.location.pathname)
    setOrganizationId(null)
  }

  if (!firebaseConfigured) return <FoundationNotice />
  return <main className="app-shell"><section className={`foundation-card${user ? '' : ' login-card'}`} aria-labelledby="foundation-title">
    <header className="app-header"><div className="brand-block"><img className="brand-logo" src="/brand/kpi-mark.svg" alt="KPI Tracker logo" /><p className="app-tagline">Targets, results, and performance trends in one workspace.</p></div>{user && <button className="secondary-button" disabled={busy} onClick={handleSignOut}>Switch Google account</button>}</header>
    <h1 id="foundation-title">{user && organizationId ? 'Organization performance' : 'Set up your workspace'}</h1>
    {!user && <div className="login-actions"><p>Sign in to create or join a secure office KPI workspace.</p><button className="primary-button" disabled={busy} onClick={handleSignIn}>Continue with Google</button><span className="login-footnote">Secure access for your organization</span></div>}
    {user && !organizationId && <form onSubmit={handleCreateOrganization} className="setup-form"><p>Signed in as <strong>{user.email}</strong>. Create the first organization workspace.</p><label htmlFor="organization-name">Organization name</label><input id="organization-name" value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} maxLength={100} required placeholder="e.g. Acme Office" /><button className="primary-button" disabled={busy}>Create secure workspace</button></form>}
    {user && organizationId && !membership && <><InvitationsPanel organizationId={organizationId} user={user} isAdmin={false} onError={showError} /><button className="secondary-button" onClick={leaveJoinWorkspace}>Use another workspace</button></>}
    {user && organizationId && membership && <><p className="status ready">Connected as {membership.role.replace('_', ' ')} to a secured real-time workspace.</p><nav className="workspace-nav" aria-label="Workspace sections"><a href="#project-overview-title">Overview</a><a href="#dashboard-title">Dashboard</a><a href="#kpi-workspace-title">KPI management</a></nav><section className="presentation-overview" aria-labelledby="project-overview-title"><div><p className="eyebrow">Project overview</p><h2 id="project-overview-title">From targets to action</h2><p>Import organization KPIs, compare the latest results with targets, and review status, category performance, and history in one place.</p></div><div className="presentation-steps"><div><strong>01</strong><span>Import KPI data</span></div><div><strong>02</strong><span>Compare with targets</span></div><div><strong>03</strong><span>Review trends and gaps</span></div></div></section><KpiDashboard organizationId={organizationId} kpis={kpis} onError={showError} />{membership.role === 'org_admin' && <InvitationsPanel organizationId={organizationId} user={user} isAdmin onError={showError} />}<KpiWorkspace organizationId={organizationId} user={user} role={membership.role} kpis={kpis} onError={showError} /><button className="secondary-button" disabled={busy} onClick={handleSignOut}>Sign out</button></>}
    {error && <p className="error" role="alert">{error}</p>}
  </section><HelpChatbot /></main>
}

function FoundationNotice() {
  return <main className="app-shell"><section className="foundation-card login-card"><header className="app-header"><div className="brand-block"><img className="brand-logo" src="/brand/kpi-mark.svg" alt="KPI Tracker logo" /></div></header><h1>Firebase configuration is required.</h1><p>Add the project’s values to <code>.env.local</code> before launching the application.</p></section><HelpChatbot /></main>
}
