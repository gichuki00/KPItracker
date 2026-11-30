import { useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import { apiRequest } from '../../lib/api'

export function EmployeeSurvey({ organizationId, user, onError }: { organizationId: string; user: User; onError: (error: unknown) => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true)
    try {
      await apiRequest(user, `/api/organizations/${encodeURIComponent(organizationId)}/survey-responses`, { method: 'POST', body: JSON.stringify({ jobSatisfaction: Number(form.get('jobSatisfaction')), workLifeBalance: Number(form.get('workLifeBalance')), environmentSatisfaction: Number(form.get('environmentSatisfaction')), intentToStay: Number(form.get('intentToStay')), workloadManageable: form.get('workloadManageable') === 'yes' }) })
      event.currentTarget.reset(); setSubmitted(true)
    } catch (error) { onError(error) } finally { setBusy(false) }
  }
  return <section className="survey" aria-labelledby="survey-title"><p className="eyebrow">Employee pulse</p><h2 id="survey-title">Anonymous workplace survey</h2><p className="note">The secure server records one private submission receipt per account but stores only combined survey totals. HR can see results once at least five responses are present.</p><form onSubmit={submit} className="survey-form"><Rating label="Job satisfaction" name="jobSatisfaction" /><Rating label="Work-life balance" name="workLifeBalance" /><Rating label="Work environment" name="environmentSatisfaction" /><Rating label="Likelihood of staying" name="intentToStay" /><fieldset><legend>Is your workload manageable?</legend><label><input type="radio" name="workloadManageable" value="yes" required /> Yes</label><label><input type="radio" name="workloadManageable" value="no" /> No</label></fieldset><button className="primary-button" disabled={busy}>{busy ? 'Submitting…' : 'Submit anonymous response'}</button>{submitted && <p className="success">Thank you. Your response has been included in the combined results.</p>}</form></section>
}

function Rating({ label, name }: { label: string; name: string }) { return <label>{label}<select name={name} required defaultValue=""><option value="" disabled>Select a score</option>{[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score} — {['Very low', 'Low', 'Neutral', 'Good', 'Excellent'][score - 1]}</option>)}</select></label> }
