import { isIsoDate } from './validation'
import type { MetricUnit, Priority, ReportingFrequency } from './types'

export type KpiCsvRow = {
  title: string
  category: string
  value: number
  target: number
  measuredOn: string
  unit: MetricUnit
  lowerIsBetter: boolean
  frequency: ReportingFrequency
  priority: Priority
  description: string | null
}

const units = new Set(['', '%', '$', 'KES', 'count', 'days', 'hours', 'score', 'ratio', 'years', 'km', 'pts'])
const frequencies = new Set<ReportingFrequency>(['daily', 'weekly', 'monthly', 'quarterly', 'yearly'])
const priorities = new Set<Priority>(['low', 'medium', 'high'])
const aliases: Record<string, string[]> = {
  title: ['title', 'kpi', 'kpi name', 'metric', 'indicator'],
  category: ['category', 'department', 'area'],
  value: ['value', 'latest value', 'latest figure', 'latest figure value', 'latest figure values', 'actual', 'actual value', 'result'],
  target: ['target', 'target value', 'goal'],
  measuredOn: ['date', 'measured on', 'measurement date', 'latest date', 'timestamp', 'period', 'month'],
  unit: ['unit'],
  lowerIsBetter: ['lower is better', 'lowerisbetter', 'lower'],
  frequency: ['frequency', 'reporting frequency'],
  priority: ['priority'],
  description: ['description', 'notes'],
}

export function parseKpiCsv(input: string): { rows: KpiCsvRow[]; errors: string[] } {
  const errors: string[] = []
  let table: string[][]
  try { table = parseCsv(input.replace(/^\uFEFF/, '')) } catch (error) {
    return { rows: [], errors: [error instanceof Error ? error.message : 'CSV could not be read.'] }
  }
  if (table.length < 2) return { rows: [], errors: ['Add a header row and at least one measurement row.'] }
  const headers = table[0].map((cell) => cell.trim().toLowerCase())
  const columns = Object.fromEntries(Object.entries(aliases).map(([key, names]) => [key, headers.findIndex((header) => names.includes(header))])) as Record<keyof typeof aliases, number>
  const required: (keyof KpiCsvRow)[] = ['title', 'category', 'value', 'target', 'measuredOn']
  const missing = required.filter((key) => columns[key] < 0)
  if (missing.length) return { rows: [], errors: [`Missing required columns: ${missing.join(', ')}.`] }
  if (table.length - 1 > 200) return { rows: [], errors: ['A CSV import is limited to 200 measurements at a time.'] }

  const rows: KpiCsvRow[] = []
  const seen = new Set<string>()
  const definitions = new Map<string, string>()
  table.slice(1).forEach((cells, index) => {
    const rowNumber = index + 2
    const get = (key: keyof typeof aliases) => columns[key] >= 0 ? (cells[columns[key]] ?? '').trim() : ''
    const title = get('title')
    const category = get('category')
    const numeric = (key: 'value' | 'target') => {
      const raw = get(key).replace(/[,$%\s]/g, '')
      return raw ? Number(raw) : Number.NaN
    }
    const value = numeric('value')
    const target = numeric('target')
    const measuredOn = get('measuredOn')
    const unitText = get('unit')
    const lowerText = get('lowerIsBetter').toLowerCase()
    const frequencyText = (get('frequency') || 'monthly').toLowerCase() as ReportingFrequency
    const priorityText = (get('priority') || 'medium').toLowerCase() as Priority
    const rowErrors: string[] = []
    if (!title || title.length > 80) rowErrors.push('KPI name must be between 1 and 80 characters')
    if (!category || category.length > 60) rowErrors.push('category must be between 1 and 60 characters')
    if (!Number.isFinite(value)) rowErrors.push('value must be a finite number')
    if (!Number.isFinite(target) || target <= 0) rowErrors.push('target must be greater than zero')
    if (!isIsoDate(measuredOn)) rowErrors.push('date must be a real YYYY-MM-DD date')
    if (unitText && !units.has(unitText)) rowErrors.push(`unit "${unitText}" is not supported`)
    if (lowerText && !['true', 'false', 'yes', 'no', '1', '0'].includes(lowerText)) rowErrors.push('lowerIsBetter must be yes or no')
    if (!frequencies.has(frequencyText)) rowErrors.push(`frequency "${frequencyText}" is not supported`)
    if (!priorities.has(priorityText)) rowErrors.push(`priority "${priorityText}" is not supported`)
    if (get('description').length > 300) rowErrors.push('description must be 300 characters or fewer')
    const key = `${title.toLowerCase()}|${measuredOn}`
    if (seen.has(key)) rowErrors.push('duplicate KPI and date in this CSV')
    const signature = JSON.stringify([category, target, unitText, ['true', 'yes', '1'].includes(lowerText), frequencyText, priorityText])
    const priorSignature = definitions.get(title.toLowerCase())
    if (priorSignature && priorSignature !== signature) rowErrors.push('definition fields must stay the same for every row of a KPI')
    if (rowErrors.length) { errors.push(`Row ${rowNumber}: ${rowErrors.join('; ')}.`); return }
    seen.add(key)
    definitions.set(title.toLowerCase(), signature)
    rows.push({ title, category, value, target, measuredOn, unit: (unitText || null) as MetricUnit, lowerIsBetter: ['true', 'yes', '1'].includes(lowerText), frequency: frequencyText, priority: priorityText, description: get('description') || null })
  })
  return { rows, errors }
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (char === '"') quoted = false
      else field += char
    } else if (char === '"' && field.length === 0) quoted = true
    else if (char === ',') { row.push(field); field = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some((cell) => cell.trim())) rows.push(row)
      row = []
    } else field += char
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.')
  row.push(field)
  if (row.some((cell) => cell.trim())) rows.push(row)
  return rows
}
