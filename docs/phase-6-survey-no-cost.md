# Phase 6: No-cost employee survey

This final-year-project implementation stays on Firebase Spark-compatible
services: Authentication, Cloud Firestore and Hosting. It does **not** use
Cloud Functions, Cloud Run, or a Firebase billing account. A free Render Web
Service runs the trusted aggregate workflow using a service-account secret that
is stored in Render, never in the frontend or repository.

## Privacy model

- The client sends five survey answers over TLS to the trusted backend.
- The backend stores no raw answers. It stores a private UID-only receipt to
  prevent duplicate submissions plus cumulative totals for reporting.
- Firestore rules deny every client read/write of survey receipts and summaries.
- Only HR/admin API callers receive the aggregate, which remains unpublished
  until five responses exist.

## Limitation

The backend knows a user has submitted, but does not retain their answers. This
is pseudonymous submission control rather than strict cryptographic anonymity.
For an academic project, it is a safer compromise than exposing individual
answers to HR. A production HR system would require a formal privacy review.
