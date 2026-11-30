# Phase 5: KPI lifecycle and history

KPI definitions can be edited by managers, HR admins, and organization admins.
Edits update the current target/definition only; existing measurement entries
retain `targetAtEntry`, preserving historical scores.

Only an organization admin can archive or reactivate a KPI. An archived KPI
remains visible with its history but cannot receive new entries. Firestore rules
enforce this policy and also preserve the original creator, creation timestamp,
and schema version whenever a definition is changed.
