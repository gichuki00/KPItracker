# Phase 3: KPI management

## Delivered foundation

- Authorized managers, HR admins and organization admins can create KPI definitions.
- Active employees and elevated roles can submit measurements.
- A submitted measurement creates a new immutable Firestore entry rather than
  overwriting a previous result.
- Each KPI card listens to its newest measurement and calculates its live status:
  on target (100%+), near target (75–99%), or off target (below 75%).
- A "lower is better" KPI flips the score calculation for cases such as cost,
  attrition, time, and defects.

## Security guarantees

The deployed rules validate the allowed fields and controlled values on KPI
definitions and entries. Viewers cannot submit measurements; entries must use
the current active KPI and its current target. The application displays score
feedback to users, but the Firestore rule layer is the authority for access.

## Next increment

The next KPI-management increment adds edit/archive controls for organization
admins, full measurement history, and the manager dashboard. Those controls
will be built against this immutable entry model rather than the old prototype's
browser-only data.
