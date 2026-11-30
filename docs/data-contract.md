# Data contract: Phase 2

The source-of-truth TypeScript contract is in `src/domain/types.ts`.

## Firestore structure

```text
organizations/{organizationId}
  members/{userId}
  kpis/{kpiId}
    entries/{entryId}
  auditEvents/{eventId}
```

## Important decisions

- A KPI definition contains its ongoing target, owner and reporting settings.
- Every measured KPI reading is a separate entry; history is never overwritten.
- Each entry captures `targetAtEntry`, so historic score calculations remain
  accurate when a target later changes.
- Dates are ISO `YYYY-MM-DD`; creation/update fields use Firestore server timestamps.
- Audit records will be written only by trusted server-side workflows in a later phase.
- Employee survey responses are intentionally not included in this first write
  contract. Their anonymity and access model will be designed separately in the
  HR survey phase, rather than being treated as ordinary KPI data.

## Live data layer

`src/repositories/kpis.ts` supplies a real-time Firestore subscription scoped to
one organization. The client never chooses an unrestricted collection path;
`src/lib/firestore-paths.ts` centralizes tenant-scoped paths.

## KPI workflow

`KpiWorkspace` creates a definition first, then adds separate immutable entries.
The Firestore rules validate allowed fields, value types, controlled priority and
frequency values, and require the submitted entry target to match the KPI target
at the instant it is written. Client validation supports usability; the rules
remain the security boundary.
