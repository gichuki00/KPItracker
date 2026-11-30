import type { User } from 'firebase/auth'

export const secureApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL)

function apiBaseUrl(): string {
  const url = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '')
  if (!url) throw new Error('The secure API is not configured yet. Add VITE_API_BASE_URL after deploying the Render backend.')
  return url
}

export async function apiRequest<T>(user: User, path: string, init: RequestInit = {}): Promise<T> {
  const token = await user.getIdToken()
  const response = await fetch(`${apiBaseUrl()}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers } })
  const body = await response.json().catch(() => ({})) as { error?: string } & T
  if (!response.ok) throw new Error(body.error || 'The secure API request failed.')
  return body
}
