import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { apiRequest } from '../../lib/api'

type Summary = { responseCount: number; published: boolean; jobSatisfaction?: number; workLifeBalance?: number; environmentSatisfaction?: number; intentToStay?: number; manageableWorkloadPercent?: number }

export function SurveyResults({ organizationId, user }: { organizationId: string; user: User }) {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setSummary(null)
    setLoadError(null)
    apiRequest<Summary>(user, `/api/organizations/${encodeURIComponent(organizationId)}/survey-summary`).then((result) => { if (active) setSummary(result) }).catch((reason: unknown) => { if (active) setLoadError(reason instanceof Error ? reason.message : 'Survey results are unavailable.') })
    return () => { active = false }
  }, [organizationId, user])
  if (loadError) return <section className="survey results"><p className="eyebrow">HR reporting</p><h2>Employee survey results</h2><p className="note" role="status">Survey summary is unavailable: {loadError}</p></section>
  if (!summary) return <section className="survey results"><p className="note">Loading secure survey summary…</p></section>
  return <section className="survey results" aria-labelledby="survey-results-title"><p className="eyebrow">HR reporting</p><h2 id="survey-results-title">Employee survey results</h2><p className="note">{summary.published ? `${summary.responseCount} anonymous contributions.` : `${summary.responseCount} response${summary.responseCount === 1 ? '' : 's'} received. Results remain hidden until 5 responses protect anonymity.`}</p>{summary.published && <div className="summary-grid"><Metric label="Job satisfaction" value={String(summary.jobSatisfaction)} /><Metric label="Work-life balance" value={String(summary.workLifeBalance)} /><Metric label="Environment" value={String(summary.environmentSatisfaction)} /><Metric label="Intent to stay" value={String(summary.intentToStay)} /><Metric label="Manageable workload" value={`${summary.manageableWorkloadPercent}%`} /></div>}</section>
}
function Metric({ label, value }: { label: string; value: string }) { return <div className="summary-card"><strong>{value}</strong><span>{label}</span></div> }
