/** Shared data contract for the multi-tenant office product. */
export type MembershipRole = 'employee' | 'manager' | 'hr_admin' | 'org_admin' | 'viewer'

export type Priority = 'low' | 'medium' | 'high'
export type ReportingFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
export type MetricUnit = '%' | '$' | 'KES' | 'count' | 'days' | 'hours' | 'score' | 'ratio' | 'years' | 'km' | 'pts' | null

export type TimestampValue = Date | null

export interface Organization {
  id: string
  name: string
  timezone: string
  createdAt: TimestampValue
  updatedAt: TimestampValue
  createdBy: string
  schemaVersion: 1
}

export interface Membership {
  userId: string
  email: string | null
  displayName: string | null
  role: MembershipRole
  active: boolean
  createdAt: TimestampValue
  updatedAt: TimestampValue
  createdBy: string
  invitationId: string | null
}

export interface MembershipInvitation {
  id: string
  email: string
  role: MembershipRole
  active: boolean
  createdBy: string
  createdAt: TimestampValue
}

export interface KpiDefinition {
  id: string
  title: string
  category: string
  ownerId: string | null
  ownerName: string | null
  priority: Priority
  frequency: ReportingFrequency
  unit: MetricUnit
  lowerIsBetter: boolean
  target: number
  description: string | null
  active: boolean
  createdAt: TimestampValue
  updatedAt: TimestampValue
  createdBy: string
  schemaVersion: 1
}

export interface KpiEntry {
  id: string
  kpiId: string
  value: number
  targetAtEntry: number
  measuredOn: string // ISO date: YYYY-MM-DD
  notes: string | null
  submittedAt: TimestampValue
  submittedBy: string
  updatedAt: TimestampValue
  schemaVersion: 1
}

export interface AuditEvent {
  id: string
  type: 'kpi.created' | 'kpi.updated' | 'kpi.entry_created' | 'member.role_changed'
  actorId: string
  entityType: 'kpi' | 'kpi_entry' | 'member'
  entityId: string
  createdAt: TimestampValue
  metadata: Record<string, string | number | boolean | null>
}

export interface ScoreResult {
  percent: number
  status: 'above_target' | 'on_target' | 'near_target' | 'off_target'
}
