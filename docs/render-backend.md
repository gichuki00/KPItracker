# Render backend: no-cost deployment path

The backend is a separate Node/Express service in `backend/`. Firebase remains
the database and identity provider; Render only runs trusted application logic.

## Why this avoids paid Firebase services

The project uses Firebase Authentication, Cloud Firestore, and Firebase Hosting
within Spark-plan no-cost quotas. It does not use Cloud Functions, Cloud Run,
or a Firebase billing account. Render's Free Web Service is suitable for the
academic/demo backend, with a cold start after 15 minutes of inactivity.

## What the backend does

- Verifies Firebase ID tokens.
- Checks the caller's organization membership and role using Firebase Admin.
- Accepts one survey submission per signed-in user.
- Stores a private submission receipt with no answers.
- Stores only cumulative survey totals and exposes only aggregate results after
  five responses.

Raw survey answers are never stored. The receipt contains a Firebase UID, but
is accessible only to the server and is used solely to prevent duplicates.

## Deploy later with Render

1. Push this repository to GitHub.
2. In Render, create a **Blueprint** from the repository. It reads `render.yaml`.
3. Keep the `free` compute plan and do not attach a payment method.
4. Create a Firebase service account in Google Cloud IAM for this project, with
   only the permissions required by Firebase Admin/Firestore. Download its JSON
   once and put the full one-line JSON value in Render's secret environment
   variable `FIREBASE_SERVICE_ACCOUNT_JSON`. Never add it to this repository.
5. Set `API_ALLOWED_ORIGINS` to your Firebase Hosting URL, for example
   `https://office-kpi-tracker.web.app`. Include `http://localhost:5173` while
   developing locally.
6. Copy the Render `https://...onrender.com` URL into `VITE_API_BASE_URL` in
   `.env.local`, then rebuild and deploy the frontend.

Render's free service sleeps after 15 idle minutes, so the first survey request
after inactivity can take roughly a minute. This is acceptable for a project
demo but should be stated as a limitation in the final report.

The backend blueprint currently uses `npm install` rather than `npm ci` because
the backend lockfile has not yet been generated in the local Windows workspace.
Generate and commit `backend/package-lock.json` later when npm can complete
normally, then change the Render build command to `npm ci` for fully pinned
server dependencies.
