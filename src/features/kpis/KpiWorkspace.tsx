import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import type { KpiDefinition, MembershipRole, MetricUnit, Priority, ReportingFrequency } from '../../domain/types'
import { scoreKpi, scoreStatusLabel } from '../../domain/scoring'
import { parseKpiCsv } from '../../domain/csv'
import { createKpiDefinition, importKpiCsvRows, replaceActiveKpiDataset, setKpiActive, submitKpiEntry, subscribeToLatestKpiEntry, updateKpiDefinition } from '../../repositories/kpis'
import { KpiHistory } from './KpiHistory'
import { formatKpiValue, useCurrencyRate } from '../../domain/currency'

const units: MetricUnit[] = [null, '%', 'KES', '$', 'count', 'days', 'hours', 'score', 'ratio', 'years', 'km', 'pts']
const priorities: Priority[] = ['high', 'medium', 'low']
const frequencies: ReportingFrequency[] = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly']
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }

type Props = { organizationId: string; user: User; role: MembershipRole; kpis: KpiDefinition[]; onError: (error: unknown) => void }

export function KpiWorkspace({ organizationId, user, role, kpis, onError }: Props) {
  const { rate } = useCurrencyRate()
  const [creating, setCreating] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importMessage, setImportMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [pendingImport, setPendingImport] = useState<{ fileName: string; rows: ReturnType<typeof parseKpiCsv>['rows'] } | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setImporting(true); setImportMessage(null); setPendingImport(null)
    try {
      const parsed = parseKpiCsv(await file.text())
      if (parsed.errors.length) {
        const remaining = parsed.errors.length > 4 ? ` And ${parsed.errors.length - 4} more row error(s).` : ''
        setImportMessage({ text: `CSV not imported: ${parsed.errors.slice(0, 4).join(' ')}${remaining}`, error: true })
        return
      }
      const activeByTitle = new Map(kpis.filter((kpi) => kpi.active).map((kpi) => [kpi.title.trim().toLowerCase(), kpi]))
      const rowsMatchActiveDefinitions = parsed.rows.length > 0 && parsed.rows.every((row) => {
        const existing = activeByTitle.get(row.title.trim().toLowerCase())
        return Boolean(existing && existing.category === row.category && existing.target === row.target && existing.unit === row.unit && existing.lowerIsBetter === row.lowerIsBetter && existing.frequency === row.frequency && existing.priority === row.priority)
      })
      if (role === 'org_admin' && kpis.some((kpi) => kpi.active) && rowsMatchActiveDefinitions) {
        const result = await importKpiCsvRows(organizationId, user, parsed.rows)
        setImportMessage({ text: `Added ${result.importedEntries} historical measurement(s); skipped ${result.skippedEntries} duplicate date(s). Existing KPI history was retained for comparison.`, error: false })
        return
      }
      if (role === 'org_admin' && kpis.some((kpi) => kpi.active)) {
        setPendingImport({ fileName: file.name, rows: parsed.rows })
        return
      }
      const result = await importKpiCsvRows(organizationId, user, parsed.rows)
      setImportMessage({ text: `Imported ${result.createdKpis} new KPI definition(s), restored ${result.reactivatedKpis} matching prior definition(s), and added ${result.importedEntries} measurement(s); skipped ${result.skippedEntries} duplicate date(s).`, error: false })
    } catch (error) {
      setImportMessage({ text: error instanceof Error ? error.message : 'CSV import failed.', error: true })
    } finally { setImporting(false); input.value = '' }
  }
  async function replaceImport() {
    if (!pendingImport) return
    setImporting(true); setImportMessage(null)
    try {
      const result = await replaceActiveKpiDataset(organizationId, user, pendingImport.rows)
      setImportMessage({ text: `Replaced the active KPI set with ${result.createdKpis} new and ${result.reactivatedKpis} restored KPI definition(s), plus ${result.importedEntries} measurement(s). Matching prior history was retained; other archived data remains available below.`, error: false })
      setPendingImport(null); setShowArchived(false)
    } catch (error) {
      setImportMessage({ text: error instanceof Error ? error.message : 'KPI data could not be replaced.', error: true })
    } finally { setImporting(false) }
  }
  async function createKpi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setCreating(true); setSaved(null)
    try {
      await createKpiDefinition(organizationId, user, {
        title: String(form.get('title') || ''), category: String(form.get('category') || ''),
        target: Number(form.get('target')), unit: (String(form.get('unit') || '') || null) as MetricUnit,
        lowerIsBetter: form.get('lowerIsBetter') === 'on', priority: String(form.get('priority')) as Priority,
        frequency: String(form.get('frequency')) as ReportingFrequency, description: String(form.get('description') || '') || null,
      })
      event.currentTarget.reset(); setSaved('KPI definition saved. It is now live for this organization.')
    } catch (error) { onError(error) } finally { setCreating(false) }
  }
  const canManage = ['manager', 'hr_admin', 'org_admin'].includes(role)
  const canSubmit = role !== 'viewer'
  const activeKpis = kpis.filter((kpi) => kpi.active)
  const archivedKpis = kpis.filter((kpi) => !kpi.active)
  return <section className="workspace" aria-labelledby="kpi-workspace-title">
    {canManage && <section className="import-panel" aria-labelledby="import-csv-heading"><div className="import-header"><h3 id="import-csv-heading">Import CSV</h3><label className="primary-button import-control">{importing ? 'Importing…' : 'Import CSV'}<input type="file" accept=".csv,text/csv" aria-label="Import CSV" disabled={importing} onChange={importCsv} /></label></div><p className="note">Upload an organization CSV. Imports are scoped to this workspace, and repeated measurements are skipped. If definitions differ from the active KPI set, you can replace it; the prior set is archived, not deleted.</p>{pendingImport && <div className="replace-confirm" role="group" aria-labelledby="replace-confirm-heading"><h4 id="replace-confirm-heading">Replace the active KPI set?</h4><p>This will archive {activeKpis.length} active KPI definition(s) and their measurement history, then load the data from <strong>{pendingImport.fileName}</strong>. The old data will remain under Archived KPI history.</p><div className="replace-actions"><button type="button" className="danger-button" disabled={importing} onClick={replaceImport}>Replace active KPI set</button><button type="button" className="secondary-button" disabled={importing} onClick={() => setPendingImport(null)}>Cancel</button></div></div>}{importMessage && <p className={importMessage.error ? 'error' : 'success'} role={importMessage.error ? 'alert' : 'status'}>{importMessage.text}</p>}</section>}
    <div className="workspace-head"><div><p className="eyebrow">Organization workspace</p><h2 id="kpi-workspace-title">KPI management</h2><p className="note">Definitions and measurement entries update in real time for authorized members.</p></div><span className="count-badge">{activeKpis.length} KPI{activeKpis.length === 1 ? '' : 's'}</span></div>
    {canManage && <form className="kpi-form" onSubmit={createKpi}><h3>Create a KPI</h3><div className="form-grid"><Field label="KPI name" name="title" required maxLength={80} placeholder="e.g. Monthly revenue" /><Field label="Category" name="category" required maxLength={60} placeholder="e.g. Sales" /><NumberField label="Target" name="target" min="0.000001" required /><Select label="Unit" name="unit" options={units.map((unit) => [unit || '', unit === '$' ? 'US dollar (USD)' : unit === 'KES' ? 'Kenya shilling (KES)' : unit || 'No unit'])} /><Select label="Priority" name="priority" options={priorities.map((priority) => [priority, priority])} /><Select label="Reporting frequency" name="frequency" options={frequencies.map((frequency) => [frequency, frequency])} /></div><label className="checkbox"><input type="checkbox" name="lowerIsBetter" /> Lower values are better</label><label>Description <textarea name="description" maxLength={300} rows={2} placeholder="What this metric measures (optional)" /></label><button className="primary-button" disabled={creating}>{creating ? 'Saving…' : 'Create KPI'}</button>{saved && <p className="success" role="status">{saved}</p>}</form>}
    <div className="kpi-list">{activeKpis.length === 0 ? <p className="empty">No active KPIs exist yet. {canManage ? 'Import a CSV or create the first KPI above.' : 'Ask a manager to add KPI data.'}</p> : activeKpis.map((kpi) => <KpiCard key={kpi.id} organizationId={organizationId} user={user} kpi={kpi} canSubmit={canSubmit} canManage={canManage} canArchive={role === 'org_admin'} onError={onError} />)}</div>
    {archivedKpis.length > 0 && <><button type="button" className="secondary-button archived-toggle" aria-expanded={showArchived} onClick={() => setShowArchived((value) => !value)}>{showArchived ? 'Hide' : 'Show'} archived KPI history ({archivedKpis.length})</button>{showArchived && <div className="archived-list" aria-label="Archived KPI history">{archivedKpis.map((kpi) => <KpiCard key={kpi.id} organizationId={organizationId} user={user} kpi={kpi} canSubmit={false} canManage={false} canArchive={false} onError={onError} />)}</div>}</>}
  </section>
}

function KpiCard({ organizationId, user, kpi, canSubmit, canManage, canArchive, onError }: { organizationId: string; user: User; kpi: KpiDefinition; canSubmit: boolean; canManage: boolean; canArchive: boolean; onError: (error: unknown) => void }) {
  const { rate } = useCurrencyRate()
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [latest, setLatest] = useState<{ value: number; measuredOn: string } | null>(null)
  useEffect(() => subscribeToLatestKpiEntry(organizationId, kpi.id, setLatest, onError), [organizationId, kpi.id, onError])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = Number(form.get('value'))
    setSubmitting(true); setResult(null)
    try {
      const score = scoreKpi(value, kpi.target, kpi.lowerIsBetter)
      await submitKpiEntry(organizationId, kpi.id, user, { value, targetAtEntry: kpi.target, measuredOn: String(form.get('measuredOn')), notes: String(form.get('notes') || '') || null })
      event.currentTarget.reset(); setResult(`Saved at ${Math.round(score.percent)}% — ${scoreStatusLabel(score.status)}.`)
    } catch (error) { onError(error) } finally { setSubmitting(false) }
  }
  async function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setSubmitting(true)
    try {
      await updateKpiDefinition(organizationId, kpi, { title: String(form.get('title') || ''), category: String(form.get('category') || ''), target: Number(form.get('target')), unit: (String(form.get('unit') || '') || null) as MetricUnit, lowerIsBetter: form.get('lowerIsBetter') === 'on', priority: String(form.get('priority')) as Priority, frequency: String(form.get('frequency')) as ReportingFrequency, description: String(form.get('description') || '') || null })
      setResult('KPI definition updated. Previous measurements remain unchanged.')
    } catch (error) { onError(error) } finally { setSubmitting(false) }
  }
  async function toggleActive() {
    setSubmitting(true)
    try { await setKpiActive(organizationId, kpi.id, !kpi.active); setResult(kpi.active ? 'KPI archived. It can no longer receive entries.' : 'KPI reactivated.') } catch (error) { onError(error) } finally { setSubmitting(false) }
  }
  const latestScore = latest ? scoreKpi(latest.value, kpi.target, kpi.lowerIsBetter) : null
  return <article className={`kpi-card${kpi.active ? '' : ' archived'}`}><div className="kpi-card-head"><div><h3>{kpi.title} {!kpi.active && <span className="archived-badge">Archived</span>}</h3><p className="note">{kpi.category} · {kpi.frequency} · {kpi.priority} priority</p></div><span className="target">Target: {formatValue(kpi.target, kpi.unit, rate)}</span></div>{latest && latestScore ? <div className={`latest status-${latestScore.status}`}><span><b>Latest:</b> {formatValue(latest.value, kpi.unit, rate)} on {latest.measuredOn}</span><strong>{Math.round(latestScore.percent)}% · {latestScore.status.replace('_', ' ')}</strong></div> : <p className="note">No measurement submitted yet.</p>}{canSubmit && kpi.active ? <form className="entry-form" onSubmit={submit}><NumberField label={`Measurement (${kpi.unit === '$' ? 'USD; shown as KSh' : kpi.unit === 'KES' ? 'KES' : kpi.unit || 'unit'})`} name="value" required /><Field label="Date" name="measuredOn" type="date" required defaultValue={today()} /><Field label="Notes" name="notes" maxLength={300} placeholder="Optional context" /><button className="secondary-button" disabled={submitting}>{submitting ? 'Saving…' : 'Submit measurement'}</button></form> : <p className="note">{kpi.active ? 'Viewer accounts can review results but cannot submit measurements.' : 'Archived KPIs keep their history but cannot receive new measurements.'}</p>}<KpiHistory organizationId={organizationId} kpi={kpi} onError={onError} />{canManage && <details className="editor"><summary>Edit KPI definition</summary><form className="kpi-form compact" onSubmit={edit}><div className="form-grid"><Field label="KPI name" name="title" required maxLength={80} defaultValue={kpi.title} /><Field label="Category" name="category" required maxLength={60} defaultValue={kpi.category} /><NumberField label="Target" name="target" min="0.000001" required defaultValue={String(kpi.target)} /><Select label="Unit" name="unit" selected={kpi.unit || ''} options={units.map((unit) => [unit || '', unit === '$' ? 'US dollar (USD)' : unit === 'KES' ? 'Kenya shilling (KES)' : unit || 'No unit'])} /><Select label="Priority" name="priority" selected={kpi.priority} options={priorities.map((priority) => [priority, priority])} /><Select label="Reporting frequency" name="frequency" selected={kpi.frequency} options={frequencies.map((frequency) => [frequency, frequency])} /></div><label className="checkbox"><input type="checkbox" name="lowerIsBetter" defaultChecked={kpi.lowerIsBetter} /> Lower values are better</label><label>Description <textarea name="description" maxLength={300} rows={2} defaultValue={kpi.description || ''} /></label><button className="secondary-button" disabled={submitting}>Save changes</button></form></details>}{canArchive && <button className="danger-button" disabled={submitting} onClick={toggleActive}>{kpi.active ? 'Archive KPI' : 'Reactivate KPI'}</button>}{result && <p className="success" role="status">{result}</p>}</article>
}

function Field({ label, name, type = 'text', ...props }: { label: string; name: string; type?: string; required?: boolean; maxLength?: number; placeholder?: string; defaultValue?: string }) { return <label>{label}<input name={name} type={type} {...props} /></label> }
function NumberField({ label, name, ...props }: { label: string; name: string; required?: boolean; min?: string; defaultValue?: string }) { return <label>{label}<input name={name} type="number" step="any" inputMode="decimal" {...props} /></label> }
function Select({ label, name, options, selected }: { label: string; name: string; options: string[][]; selected?: string }) { return <label>{label}<select name={name} defaultValue={selected}>{options.map(([value, text]) => <option key={value || 'none'} value={value}>{text}</option>)}</select></label> }
function formatValue(value: number, unit: MetricUnit, rate: number) { return formatKpiValue(value, unit, rate) }
