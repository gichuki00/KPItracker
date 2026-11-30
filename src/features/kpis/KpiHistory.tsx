import { useEffect, useState } from 'react'
import type { KpiDefinition, KpiEntry, MetricUnit, ScoreResult } from '../../domain/types'
import { scoreKpi, scoreStatusLabel } from '../../domain/scoring'
import { subscribeToKpiHistory } from '../../repositories/kpis'
import { formatKpiValue, useCurrencyRate } from '../../domain/currency'

const chartColors: Record<ScoreResult['status'], string> = { above_target: '#4454c3', on_target: '#0c8f7e', near_target: '#c28a1c', off_target: '#c1432d' }

export function KpiHistory({ organizationId, kpi, onError }: { organizationId: string; kpi: KpiDefinition; onError: (error: unknown) => void }) {
  const { rate } = useCurrencyRate()
  const [entries, setEntries] = useState<KpiEntry[]>([])
  useEffect(() => subscribeToKpiHistory(organizationId, kpi.id, setEntries, onError), [organizationId, kpi.id, onError])
  const history = [...entries].reverse()
  const performance = history.flatMap((entry) => {
    try { return [{ entry, score: scoreKpi(entry.value, entry.targetAtEntry, kpi.lowerIsBetter) }] }
    catch { return [] }
  })
  const invalidCount = history.length - performance.length
  const latest = performance[performance.length - 1]
  const previous = performance[performance.length - 2]
  const scores = performance.map((item) => item.score.percent)
  const change = latest && previous ? latest.score.percent - previous.score.percent : null
  const minimum = scores.length ? Math.min(...scores) : 0
  const maximum = scores.length ? Math.max(...scores) : 0

  return <details className="history"><summary>Performance history ({entries.length} measurements)</summary>{invalidCount > 0 && <p className="note" role="status">{invalidCount} measurement{invalidCount === 1 ? '' : 's'} with invalid values or targets were excluded from the analysis.</p>}{!performance.length ? <p className="note">No valid measurements yet.</p> : <div className="history-analysis"><div className="history-insights"><div className={`history-current status-${latest.score.status}`}><span>Current status</span><strong>{scoreStatusLabel(latest.score.status)}</strong><b>{Math.round(latest.score.percent)}% of target</b></div><div className="history-stat"><span>Change since previous</span><strong className={change === null ? '' : change >= 0 ? 'change-positive' : 'change-negative'}>{change === null ? 'No earlier record' : `${change >= 0 ? '+' : ''}${Math.round(change)} pts`}</strong></div><div className="history-stat"><span>Historical range</span><strong>{Math.round(minimum)}%–{Math.round(maximum)}%</strong></div></div><TrendChart title={kpi.title} history={performance} color={chartColors[latest.score.status]} /><p className="note">Target line = 100%. Scores account for whether higher or lower values are better.</p><div className="history-table-wrap"><table className="history-table"><thead><tr><th>Date</th><th>Value</th><th>Target</th><th>Score</th><th>Status</th><th>Notes</th></tr></thead><tbody>{performance.slice().reverse().map(({ entry, score }) => <tr key={entry.id}><td>{entry.measuredOn}</td><td>{formatValue(entry.value, kpi.unit, rate)}</td><td>{formatValue(entry.targetAtEntry, kpi.unit, rate)}</td><td>{Math.round(score.percent)}%</td><td><span className={`status-pill status-${score.status}`}>{scoreStatusLabel(score.status)}</span></td><td>{entry.notes || '—'}</td></tr>)}</tbody></table></div></div>}</details>
}

function TrendChart({ title, history, color }: { title: string; history: { entry: KpiEntry; score: ScoreResult }[]; color: string }) {
  const width = 640, height = 210, left = 42, right = 16, top = 18, bottom = 38
  const maxScore = Math.max(125, Math.ceil(Math.max(...history.map((item) => item.score.percent)) / 25) * 25)
  const plotWidth = width - left - right, plotHeight = height - top - bottom
  const x = (index: number) => left + (history.length === 1 ? plotWidth / 2 : index * plotWidth / (history.length - 1))
  const y = (value: number) => top + plotHeight - (Math.min(value, maxScore) / maxScore) * plotHeight
  const points = history.map((item, index) => `${x(index)},${y(item.score.percent)}`).join(' ')
  return <div className="trend-chart-wrap"><svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title} performance trend over ${history.length} dated measurements`}><title>{title} performance history</title>{[0, 100, maxScore].filter((value, index, array) => array.indexOf(value) === index).map((value) => <g key={value}><line x1={left} x2={width - right} y1={y(value)} y2={y(value)} className={value === 100 ? 'trend-target-line' : 'trend-grid-line'} /><text x={left - 8} y={y(value) + 4} textAnchor="end" className="trend-axis-label">{value}%</text></g>)}<polyline points={points} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{history.map((item, index) => <g key={item.entry.id}><circle cx={x(index)} cy={y(item.score.percent)} r="5" fill={chartColors[item.score.status]} stroke="#fff" strokeWidth="2"><title>{item.entry.measuredOn}: {Math.round(item.score.percent)}%, {scoreStatusLabel(item.score.status)}</title></circle>{(index === 0 || index === history.length - 1 || history.length <= 4) && <text x={x(index)} y={height - 10} textAnchor="middle" className="trend-axis-label">{item.entry.measuredOn.slice(5)}</text>}</g>)}</svg></div>
}
function formatValue(value: number, unit: MetricUnit, rate: number) { return formatKpiValue(value, unit, rate) }
