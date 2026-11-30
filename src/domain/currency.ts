import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react'
import type { MetricUnit } from './types'

export const DEFAULT_USD_TO_KES = 130.14
export const DEFAULT_RATE_DATE = '2026-11-27'
const RATE_STORAGE_KEY = 'office-kpi-tracker.usd-to-kes'
type CurrencyRateContextValue = { rate: number; setRate: (rate: number) => void }
const CurrencyRateContext = createContext<CurrencyRateContextValue | null>(null)

export function CurrencyRateProvider({ children }: { children: ReactNode }) {
  const [rate, setRate] = useState(readUsdToKesRate)
  useEffect(() => saveUsdToKesRate(rate), [rate])
  return createElement(CurrencyRateContext.Provider, { value: { rate, setRate } }, children)
}

export function useCurrencyRate(): CurrencyRateContextValue {
  const value = useContext(CurrencyRateContext)
  if (!value) throw new Error('CurrencyRateProvider is missing.')
  return value
}

export function readUsdToKesRate(): number {
  try {
    const saved = Number(localStorage.getItem(RATE_STORAGE_KEY))
    return Number.isFinite(saved) && saved > 0 ? saved : DEFAULT_USD_TO_KES
  } catch { return DEFAULT_USD_TO_KES }
}

export function saveUsdToKesRate(rate: number): void {
  try { localStorage.setItem(RATE_STORAGE_KEY, String(rate)) } catch { /* Storage may be unavailable in private browsing. */ }
}

/** USD KPIs are shown in KES for reporting; stored values and targets remain in their original unit. */
export function formatKpiValue(value: number, unit: MetricUnit, usdToKes = DEFAULT_USD_TO_KES): string {
  const numeric = (amount: number) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 }).format(amount)
  if (unit === '$') return `KSh ${numeric(value * usdToKes)}`
  if (unit === 'KES') return `KSh ${numeric(value)}`
  if (unit === '%') return `${numeric(value)}%`
  return unit ? `${numeric(value)} ${unit}` : numeric(value)
}
