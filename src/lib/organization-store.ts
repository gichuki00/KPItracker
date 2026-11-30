const storageKey = 'office-kpi-tracker.active-organization'
const joinOrganizationId = new URLSearchParams(window.location.search).get('join')

export function getActiveOrganizationId(): string | null { return joinOrganizationId || window.localStorage.getItem(storageKey) }
export function setActiveOrganizationId(organizationId: string): void { window.localStorage.setItem(storageKey, organizationId) }
export function clearActiveOrganizationId(): void { window.localStorage.removeItem(storageKey) }
