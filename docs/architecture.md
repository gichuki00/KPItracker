# Office KPI Tracker architecture

## Current state

`kpi-local/index.html` is an all-in-one prototype. It combines UI, business rules, sample data, a localStorage adapter, dashboard charts and survey handling. Its local storage works for a one-computer demo, not an office deployment.

## Target architecture

```text
React + TypeScript + Vite
  ├─ UI modules: KPI entry, dashboard, survey, admin tools
  ├─ domain modules: scoring, validation, reporting, import/export
  ├─ Firebase Authentication: Google and employee flows
  ├─ Cloud Firestore: real-time operational data
  └─ Firebase Hosting: production delivery
```

## Planned Firestore collections

| Collection | Purpose | Access model |
| --- | --- | --- |
| `organizations` | Tenant/company settings | Member-only |
| `organizations/{orgId}/members` | User role and membership | Self-readable; admin-managed |
| `organizations/{orgId}/kpis` | KPI definitions and ownership | Role-controlled |
| `organizations/{orgId}/kpiEntries` | KPI measurement history | Contributor creates; controlled edits |
| `organizations/{orgId}/surveyResponses` | Employee-survey data | Employee write; aggregate HR access |
| `organizations/{orgId}/auditEvents` | Administrative activity | Admin read |

Every business record will include organization, author, server-created and server-updated timestamps.

The initial Firestore shape is intentionally nested by organization. This makes
tenant isolation explicit in both application code and Security Rules. KPI
definitions own their entries, which preserves measurement history without
allowing a dashboard update to overwrite previous readings.

## Roles

- Employee: submits approved KPIs and survey responses.
- Manager: views their team and assigned KPIs.
- HR admin: manages surveys and organization-wide HR reports.
- Organization admin: manages members, roles, data settings and exports.
- Viewer: read-only reporting access.

## Migration principles

1. Preserve `kpi-local/` unchanged until each feature is rebuilt and tested.
2. Do not connect Firebase with open test-mode rules.
3. Enforce authorization in Firestore rules and trusted server functions, not only in the browser.
4. Migrate sample or historic data only after the Firestore schema is approved.
