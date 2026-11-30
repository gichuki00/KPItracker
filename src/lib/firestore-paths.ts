/** Keeps all multi-tenant Firestore paths centralized and reviewable. */
export const firestorePaths = {
  organization: (organizationId: string) => `organizations/${organizationId}`,
  members: (organizationId: string) => `organizations/${organizationId}/members`,
  member: (organizationId: string, userId: string) => `organizations/${organizationId}/members/${userId}`,
  invitations: (organizationId: string) => `organizations/${organizationId}/invitations`,
  invitation: (organizationId: string, invitationId: string) => `organizations/${organizationId}/invitations/${invitationId}`,
  kpis: (organizationId: string) => `organizations/${organizationId}/kpis`,
  kpi: (organizationId: string, kpiId: string) => `organizations/${organizationId}/kpis/${kpiId}`,
  kpiEntries: (organizationId: string, kpiId: string) => `organizations/${organizationId}/kpis/${kpiId}/entries`,
  surveyResponses: (organizationId: string) => `organizations/${organizationId}/surveyResponses`,
  auditEvents: (organizationId: string) => `organizations/${organizationId}/auditEvents`,
} as const
