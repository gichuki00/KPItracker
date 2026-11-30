# Phase 4: Management dashboard

The dashboard is built from live KPI and entry subscriptions scoped to the
currently selected organization. It shows one latest measurement per KPI,
counts on/near/off-target KPIs, calculates a capped average score, and filters
by category.

No aggregate documents are written to Firestore by the browser. This prevents
an untrusted client from fabricating management results; summaries are derived
from the authorized source entries in real time. When usage grows, this can be
replaced with server-maintained aggregates without changing the source-of-truth
entry model.

The CSV export contains the currently filtered latest-value report and includes
formula-injection protection for spreadsheet applications. It is generated in
the browser from already-authorized dashboard data; it does not create a new
cloud export or disclose data outside the signed-in user's session.
