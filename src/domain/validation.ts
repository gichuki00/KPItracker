import type { KpiDefinition, KpiEntry } from './types'

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function validateKpiDefinition(input: Pick<KpiDefinition, 'title' | 'category' | 'target'>): string[] {
  const errors: string[] = []
  if (!input.title.trim() || input.title.trim().length > 80) errors.push('KPI name must be between 1 and 80 characters.')
  if (!input.category.trim() || input.category.trim().length > 60) errors.push('Category must be between 1 and 60 characters.')
  if (!Number.isFinite(input.target) || input.target <= 0) errors.push('Target must be a number greater than zero.')
  return errors
}

export function validateKpiEntry(input: Pick<KpiEntry, 'value' | 'targetAtEntry' | 'measuredOn'>): string[] {
  const errors: string[] = []
  if (!Number.isFinite(input.value)) errors.push('Value must be a valid number.')
  if (!Number.isFinite(input.targetAtEntry) || input.targetAtEntry <= 0) errors.push('Target must be a number greater than zero.')
  if (!isIsoDate(input.measuredOn)) errors.push('Measurement date must use YYYY-MM-DD.')
  return errors
}
