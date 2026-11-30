import type { ScoreResult } from './types'

/** Calculates score consistently for cards, reports, exports and alerts. */
export function scoreKpi(value: number, target: number, lowerIsBetter: boolean): ScoreResult {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) {
    throw new Error('A KPI value must be finite and its target must be greater than zero.')
  }

  const raw = lowerIsBetter ? (value === 0 ? 200 : (target / value) * 100) : (value / target) * 100
  const percent = Math.max(0, Math.min(200, raw))

  return {
    percent,
    status: percent > 100 ? 'above_target' : percent === 100 ? 'on_target' : percent >= 75 ? 'near_target' : 'off_target',
  }
}

export function scoreStatusLabel(status: ScoreResult['status']): string {
  switch (status) {
    case 'above_target': return 'above target'
    case 'on_target': return 'at par'
    case 'near_target': return 'near target'
    case 'off_target': return 'below target'
  }
}