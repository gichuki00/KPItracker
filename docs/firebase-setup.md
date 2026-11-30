# New Firebase project setup

This codebase has no legacy Firebase configuration. It is ready for a completely new project.

## Create the project

1. In the Firebase Console, create a new project with a globally unique project ID.
2. Register a **Web** app and copy its Firebase configuration object.
3. Create a Cloud Firestore database in **production mode**. Choose the region carefully; a database location cannot be changed later.
4. Enable Firebase Authentication. Do not enable anonymous or Google sign-in until the corresponding Phase 3 flows and rules are implemented.
5. Create `.env.local` from `.env.example`, then enter the six `VITE_FIREBASE_*` values from the Web app configuration.

The web-app configuration identifies a Firebase project; it is not an administrator secret. Service-account keys, private keys, and credentials must never be placed in this repository or frontend environment files.

## Repository baseline

- `firebase.json` points the Firebase CLI to the local rules and indexes.
- `firestore.rules` is intentionally default-deny. Deploying it is safe but the app cannot read or write Firestore until Phase 3 introduces tested, role-aware access rules.
- `src/lib/firebase.ts` exposes the modular Firebase App, Authentication, and Firestore services through one module only.
- Emulator support is opt-in through `VITE_USE_FIREBASE_EMULATORS=true` and is only used during Vite development.

## Current security baseline

The deployed `firestore.rules` provide organization-scoped access. A signed-in
user can atomically create an organization and their own `org_admin`
membership. Existing organization admins manage memberships; managers, HR
admins and organization admins manage KPI definitions; active members submit
immutable KPI entries. All other data is denied, including survey responses and
audit events until their dedicated access model exists.

## Connected project

The application is linked locally to the Firebase project `office-kpi-tracker`.
Its web configuration belongs only in `.env.local`, which is ignored by Git.

The production Cloud Firestore database is located in `eur3` (Europe). This
location is permanent for the database and is now the project baseline.

Before deploying any rules or application data, confirm the selected Firestore
region. Region choice and production-mode setup are console-level decisions.
