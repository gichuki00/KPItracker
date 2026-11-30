import { useEffect, useMemo, useState } from 'react'
import type { KpiDefinition, KpiEntry, ScoreResult } from '../../domain/types'
import { scoreKpi, scoreStatusLabel } from '../../domain/scoring'
import { subscribeToKpiHistory, subscribeToLatestKpiEntry } from '../../repositories/kpis'
import { DEFAULT_RATE_DATE, DEFAULT_USD_TO_KES, formatKpiValue, useCurrencyRate } from '../../domain/currency'

type Props = { organizationId: string; kpis: KpiDefinition[]; onError: (error: unknown) => void }
type Latest = Record<string, KpiEntry | null>
const statuses: ScoreResult['status'][] = ['above_target', 'on_target', 'near_target', 'off_target']
const statusColors: Record<ScoreResult['status'], string> = { above_target: '#4454c3', on_target: '#0c8f7e', near_target: '#c28a1c', off_target: '#c1432d' }

export function KpiDashboard({ organizationId, kpis, onError }: Props) {
  const { rate: usdToKes, setRate: setUsdToKes } = useCurrencyRate()
  const [latest, setLatest] = useState<Latest>({})
  const [category, setCategory] = useState('all')
  const [selectedTrendKpiId, setSelectedTrendKpiId] = useState('')
  const [trendHistory, setTrendHistory] = useState<KpiEntry[]>([])
  const [rateDraft, setRateDraft] = useState(String(usdToKes))
  useEffect(() => setRateDraft(String(usdToKes)), [usdToKes])

  useEffect(() => {
    setLatest({})
    const unsubscribers = kpis.map((kpi) => subscribeToLatestKpiEntry(organizationId, kpi.id, (entry) => {
      setLatest((current) => ({ ...current, [kpi.id]: entry }))
    }, onError))
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }, [organizationId, kpis, onError])

  const activeKpis = kpis.filter((kpi) => kpi.active)
  const selectedTrendKpi = activeKpis.find((kpi) => kpi.id === selectedTrendKpiId) || activeKpis[0] || null
  useEffect(() => {
    setTrendHistory([])
    if (!selectedTrendKpi) return
    return subscribeToKpiHistory(organizationId, selectedTrendKpi.id, setTrendHistory, onError)
  }, [organizationId, selectedTrendKpi?.id, onError])
  const categories = useMemo(() => [...new Set(activeKpis.map((kpi) => kpi.category))].sort(), [activeKpis])
  const rows = useMemo(() => activeKpis.filter((kpi) => category === 'all' || kpi.category === category).map((kpi) => ({ kpi, entry: latest[kpi.id] || null, score: latest[kpi.id] ? safeScore(latest[kpi.id]!.value, kpi.target, kpi.lowerIsBetter) : null })).sort((a, b) => (a.score?.percent ?? -1) - (b.score?.percent ?? -1)), [activeKpis, latest, category])
  const scored = rows.filter((row) => row.score)
  const summary = scored.reduce((result, row) => {
    result[row.score!.status] += 1
    result.average += Math.min(row.score!.percent, 100)
    return result
  }, { above_target: 0, on_target: 0, near_target: 0, off_target: 0, average: 0 })
  const average = scored.length ? Math.round(summary.average / scored.length) : 0
  const categoryAverages = categories.map((name) => {
    const values = rows.filter((row) => row.kpi.category === name && row.score).map((row) => row.score!.percent)
    return { name, count: values.length, average: values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0 }
  }).filter((item) => item.count > 0)
  const targetGaps = rows.filter((row) => row.score).slice().sort((a, b) => a.score!.percent - b.score!.percent).slice(0, 5)

  function exportCsv() {
    const headers = ['KPI', 'Category', 'Latest value (KES for money)', 'Target (KES for money)', 'Display unit', 'Original unit', 'USD to KES rate', 'Score percent', 'Status', 'Measured on']
    const values = rows.map(({ kpi, entry, score }) => [kpi.title, kpi.category, entry ? (kpi.unit === '$' ? Number((entry.value * usdToKes).toFixed(2)) : entry.value) : '', kpi.unit === '$' ? Number((kpi.target * usdToKes).toFixed(2)) : kpi.target, kpi.unit === '$' || kpi.unit === 'KES' ? 'KES' : kpi.unit ?? '', kpi.unit ?? '', kpi.unit === '$' ? usdToKes : '', score ? Math.round(score.percent) : '', score ? scoreStatusLabel(score.status) : 'No data', entry?.measuredOn ?? ''])
    const csv = [headers, ...values].map((row) => row.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = `kpi-dashboard-${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  return <section className="dashboard" aria-labelledby="dashboard-title">
    <div className="workspace-head"><div><p className="eyebrow">Management reporting</p><h2 id="dashboard-title">Live KPI dashboard</h2><p className="note">Latest measurement per KPI. 100% means at par; above 100% exceeds target. Scores are capped at 100% for the average.</p></div><div className="dashboard-actions"><label className="filter-label">Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="filter-label">USD → KES rate<input aria-label="USD to Kenya shilling exchange rate" type="number" min="0.0001" step="0.01" value={rateDraft} onChange={(event) => setRateDraft(event.target.value)} onBlur={() => { const parsed = Number(rateDraft); if (Number.isFinite(parsed) && parsed > 0) setUsdToKes(parsed); else setRateDraft(String(usdToKes)) }} onKeyDown={(event) => { if (event.key === 'Enter') { const parsed = Number(rateDraft); if (Number.isFinite(parsed) && parsed > 0) setUsdToKes(parsed); else setRateDraft(String(usdToKes)); event.currentTarget.blur() } }} /></label><button className="secondary-button" onClick={exportCsv}>Export CSV</button></div></div>
    <p className="currency-note">USD figures are shown in KSh using {usdToKes.toFixed(2)} KES per USD. Default indicative rate: <a href="https://www.centralbank.go.ke/new-rates/" target="_blank" rel="noreferrer">Central Bank of Kenya</a>, {DEFAULT_RATE_DATE}; change it to your approved reporting rate. Recorded values are not changed.</p>
    <div className="visualization-heading"><h3>Visualization tools</h3><p className="note">Status mix, category score, selected KPI trend, and the five widest gaps to target.</p></div>
    <div className="chart-grid"><StatusPieChart counts={summary} colors={statusColors} /><CategoryBarChart categories={categoryAverages} colors={statusColors} /><TargetGapChart rows={targetGaps} /></div>
    <OrganizationTrendChart kpi={selectedTrendKpi} history={trendHistory} kpis={activeKpis} onSelect={setSelectedTrendKpiId} />
    <div className="summary-grid"><SummaryCard label="Tracked" value={String(rows.length)} /><SummaryCard label="Above target" value={String(summary.above_target)} tone="above_target" /><SummaryCard label="At par" value={String(summary.on_target)} tone="on_target" /><SummaryCard label="Near target" value={String(summary.near_target)} tone="near_target" /><SummaryCard label="Below target" value={String(summary.off_target)} tone="off_target" /><SummaryCard label="Average score" value={`${average}%`} /></div>
    <div className="dashboard-table-wrap"><table className="dashboard-table"><thead><tr><th>KPI</th><th>Latest</th><th>Target</th><th>Score</th><th>Status</th><th>Updated</th></tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={6} className="empty-cell">No KPIs match this category.</td></tr> : rows.map(({ kpi, entry, score }) => <tr key={kpi.id} className={score ? `kpi-row status-${score.status}` : 'kpi-row'}><td><strong>{kpi.title}</strong><span>{kpi.category}</span></td><td>{entry ? formatValue(entry.value, kpi.unit, usdToKes) : '—'}</td><td>{formatValue(kpi.target, kpi.unit, usdToKes)}</td><td>{score ? <ScoreMeter score={score} title={kpi.title} /> : '—'}</td><td>{score ? <span className={`status-pill status-${score.status}`}>{scoreStatusLabel(score.status)}</span> : <span className="status-pill">No data</span>}</td><td>{entry?.measuredOn || '—'}</td></tr>)}</tbody></table></div>
  </section>
}

function OrganizationTrendChart({ kpi, kpis, history, onSelect }: { kpi: KpiDefinition | null; kpis: KpiDefinition[]; history: KpiEntry[]; onSelect: (id: string) => void }) {
  const { rate } = useCurrencyRate()
  const points = [...history].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn)).flatMap((entry) => {
    if (!kpi) return []
    try { return [{ entry, score: scoreKpi(entry.value, entry.targetAtEntry, kpi.lowerIsBetter) }] }
    catch { return [] }
  })
  const current = points[points.length - 1]
  const previous = points[points.length - 2]
  const change = current && previous ? current.score.percent - previous.score.percent : null
  return <section className="chart-card organization-trend" aria-labelledby="organization-trend-title">
    <div className="trend-card-heading"><div><h3 id="organization-trend-title">Organization history comparison</h3><p className="note">Compare the latest result with the previous recorded period for the selected KPI.</p></div>
      <label className="filter-label">KPI<select aria-label="KPI history to compare" value={kpi?.id || ''} onChange={(event) => onSelect(event.target.value)}>{kpis.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
    </div>
    {!kpi ? <p className="chart-empty">Import or create KPIs to compare historical performance.</p> : !points.length ? <p className="chart-empty">No dated measurements found for {kpi.title}. Import entries with dates to start a history comparison.</p> : <>
      <p className="history-scope">History is read from this organization’s workspace only.</p>
      <div className="comparison-stats"><div><span>Previous · {previous?.entry.measuredOn || 'No earlier record'}</span><strong>{previous ? `${formatValue(previous.entry.value, kpi.unit, rate)} · ${Math.round(previous.score.percent)}% of target` : '—'}</strong></div><div><span>Latest · {current!.entry.measuredOn}</span><strong>{formatValue(current!.entry.value, kpi.unit, rate)} · {Math.round(current!.score.percent)}% of target</strong></div><div><span>Change vs previous</span><strong className={change === null ? '' : change >= 0 ? 'change-positive' : 'change-negative'}>{change === null ? 'Need 2 periods' : `${change >= 0 ? '+' : ''}${Math.round(change)} percentage points`}</strong></div></div>
      <PerformanceTrend title={kpi.title} unit={kpi.unit} points={points} usdToKes={rate} />
      <p className="note">Each point uses the target saved with that historical measurement. The dashed line marks 100% of target.</p>
    </>}
  </section>
}

function PerformanceTrend({ title, unit, points, usdToKes }: { title: string; unit: KpiDefinition['unit']; points: { entry: KpiEntry; score: ScoreResult }[]; usdToKes: number }) {
  const width = 760, height = 230, left = 48, right = 20, top = 20, bottom = 40
  const ceiling = Math.max(125, Math.ceil(Math.max(...points.map((item) => item.score.percent)) / 25) * 25)
  const plotWidth = width - left - right, plotHeight = height - top - bottom
  const x = (index: number) => left + (points.length === 1 ? plotWidth / 2 : index * plotWidth / (points.length - 1))
  const y = (value: number) => top + plotHeight - Math.min(value, ceiling) / ceiling * plotHeight
  return <div className="trend-chart-wrap"><svg className="trend-chart organization-trend-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title} trend over ${points.length} periods, measured against target`}><title>{title}: historical comparison against target</title>{[0, 100, ceiling].filter((value, index, array) => array.indexOf(value) === index).map((value) => <g key={value}><line x1={left} x2={width - right} y1={y(value)} y2={y(value)} className={value === 100 ? 'trend-target-line' : 'trend-grid-line'} /><text x={left - 8} y={y(value) + 4} textAnchor="end" className="trend-axis-label">{value}%</text></g>)}<polyline points={points.map((item, index) => `${x(index)},${y(item.score.percent)}`).join(' ')} fill="none" stroke="#0c8f7e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{points.map(({ entry, score }, index) => <g key={entry.id}><circle cx={x(index)} cy={y(score.percent)} r="5" fill={statusColors[score.status]} stroke="#fff" strokeWidth="2"><title>{entry.measuredOn}: {formatValue(entry.value, unit, usdToKes)} · {Math.round(score.percent)}% of target</title></circle>{(index === 0 || index === points.length - 1 || points.length <= 4) && <text x={x(index)} y={height - 12} textAnchor="middle" className="trend-axis-label">{entry.measuredOn.slice(5)}</text>}</g>)}</svg></div>
}

function StatusPieChart({ counts, colors }: { counts: Record<ScoreResult['status'], number>; colors: Record<ScoreResult['status'], string> }) {
  const total = statuses.reduce((sum, status) => sum + counts[status], 0)
  const circumference = 2 * Math.PI * 43
  let offset = 0
  return <section className="chart-card" aria-labelledby="status-chart-title"><h3 id="status-chart-title">Status distribution</h3><p className="note">Share of KPIs by latest result</p>{total ? <div className="pie-layout"><svg className="status-pie" viewBox="0 0 120 120" role="img" aria-label={`KPI status distribution across ${total} scored KPIs`}><title>KPI status distribution</title><circle cx="60" cy="60" r="43" fill="none" stroke="#eee8df" strokeWidth="18" />{statuses.map((status) => { const length = (counts[status] / total) * circumference; const currentOffset = offset; offset += length; return counts[status] ? <circle key={status} cx="60" cy="60" r="43" fill="none" stroke={colors[status]} strokeWidth="18" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-currentOffset} transform="rotate(-90 60 60)" /> : null })}<text x="60" y="57" textAnchor="middle" className="pie-total">{total}</text><text x="60" y="72" textAnchor="middle" className="pie-caption">KPIs</text></svg><ul className="chart-legend">{statuses.map((status) => <li key={status}><span className="legend-dot" style={{ backgroundColor: colors[status] }} />{scoreStatusLabel(status)}<strong>{counts[status]}</strong></li>)}</ul></div> : <p className="chart-empty">No KPI measurements found. Import rows with a Latest value (or Value), Target, and Date column to populate this chart.</p>}</section>
}

function CategoryBarChart({ categories, colors }: { categories: { name: string; count: number; average: number }[]; colors: Record<ScoreResult['status'], string> }) {
  return <section className="chart-card" aria-labelledby="category-chart-title"><h3 id="category-chart-title">Average score by category</h3><p className="note">The marker shows the 100% target line</p>{categories.length ? <div className="category-bars">{categories.map((item) => { const status = statusForPercent(item.average); return <div className="category-bar-row" key={item.name}><div className="category-bar-label"><strong>{item.name}</strong><span>{item.count} KPI{item.count === 1 ? '' : 's'}</span></div><div className="category-bar-track" role="meter" aria-label={`${item.name} average KPI score`} aria-valuemin={0} aria-valuemax={200} aria-valuenow={item.average}><span className="category-bar-fill" style={{ width: `${Math.min(item.average, 200) / 2}%`, backgroundColor: colors[status] }} /><span className="category-target-marker" aria-hidden="true" /></div><strong className={`category-bar-value status-text-${status}`}>{item.average}%</strong></div> })}</div> : <p className="chart-empty">No scored KPI measurements yet. Import values to calculate category averages.</p>}</section>
}

function TargetGapChart({ rows }: { rows: { kpi: KpiDefinition; entry: KpiEntry | null; score: ScoreResult | null }[] }) {
  return <section className="chart-card" aria-labelledby="gap-chart-title"><h3 id="gap-chart-title">Largest gaps to target</h3><p className="note">Five lowest current scores; bars show percent of target.</p>{rows.length ? <div className="gap-bars">{rows.map(({ kpi, score }) => { const result = score!; return <div className="gap-row" key={kpi.id}><div className="category-bar-label"><strong>{kpi.title}</strong><span>{kpi.category}</span></div><div className="category-bar-track" role="meter" aria-label={`${kpi.title}: ${Math.round(result.percent)} percent of target`} aria-valuemin={0} aria-valuemax={200} aria-valuenow={Math.round(result.percent)}><span className="category-bar-fill" style={{ width: `${Math.min(result.percent, 200) / 2}%`, backgroundColor: statusColors[result.status] }} /><span className="category-target-marker" aria-hidden="true" /></div><strong className={`category-bar-value status-text-${result.status}`}>{Math.round(result.percent)}%</strong></div> })}</div> : <p className="chart-empty">No KPI scores are available yet.</p>}</section>
}

function safeScore(value: number, target: number, lowerIsBetter: boolean): ScoreResult | null { try { return scoreKpi(value, target, lowerIsBetter) } catch { return null } }
function statusForPercent(percent: number): ScoreResult['status'] { return percent > 100 ? 'above_target' : percent === 100 ? 'on_target' : percent >= 75 ? 'near_target' : 'off_target' }
function SummaryCard({ label, value, tone }: { label: string; value: string; tone?: ScoreResult['status'] }) { return <div className={`summary-card ${tone ? `summary-${tone}` : ''}`}><strong>{value}</strong><span>{label}</span></div> }
function ScoreMeter({ score, title }: { score: ScoreResult; title: string }) { return <div className="score-visual"><strong>{Math.round(score.percent)}%</strong><div className="score-meter" role="meter" aria-label={`${title} score`} aria-valuemin={0} aria-valuemax={200} aria-valuenow={Math.round(score.percent)} aria-valuetext={`${Math.round(score.percent)}% of target, ${scoreStatusLabel(score.status)}`}><span className={`score-meter-fill status-${score.status}`} style={{ width: `${score.percent / 2}%` }} /><span className="score-meter-marker" aria-hidden="true" /></div></div> }
function formatValue(value: number, unit: KpiDefinition['unit'], usdToKes = DEFAULT_USD_TO_KES) { return formatKpiValue(value, unit, usdToKes) }
function csvCell(value: string | number) { const text = String(value); const guarded = /^[=+@]|^-(?!\d)/.test(text) ? `'${text}` : text; return /[",\r\n]/.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded }
