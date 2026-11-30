# Office KPI Tracker

Staged rebuild of the local KPI Tracker prototype into a multi-user office product.

## Phase 1

- Legacy prototype preserved in `kpi-local/`.
- React, TypeScript and Vite application foundation in `src/`.
- Firebase environment boundary in `src/lib/firebase.ts`.
- Data architecture and role model in `docs/architecture.md`.
- Firebase project/bootstrap instructions in `docs/firebase-setup.md`.

## Run

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` after the Firebase project is created.
3. Run `npm run dev`.

Firebase setup is being completed in Phase 2. Never commit `.env.local`.

## Phase 3 status

The new application now has an authenticated, real-time KPI workspace. Create
an organization after signing in, then create KPI definitions and submit
measurements. See `docs/phase-3-kpi-management.md` for the authorization model.

The employee survey is implemented without paid server services. Its privacy
model and limitations are documented in `docs/phase-6-survey-no-cost.md`.

### Windows package-install recovery

If npm reports `ENOTEMPTY` or `EPERM` while installing Firebase, close any
terminal or development server using this folder, then run the following once
in an elevated PowerShell from the repository root:

```powershell
Remove-Item -LiteralPath .\node_modules -Recurse -Force
npm ci --ignore-scripts
```

The lockfile is the source of truth for the exact package versions. After a
successful install, verify the project with `npm run build`.


## Sample organization data

The synthetic medium-business CSV dataset is supplied separately in
`sample-data-downloads/KPI_Sample_Data_Medium_Businesses_2026`, outside the
website's `public` folder. It contains 20 files: four demo organizations across
five periods (February, April, June, August and October 2026), with 22 KPI
measurements per file. Import one organization's February file first, then the
other four months to build its five-period trend. Money values use KES. All
figures and organization profiles are synthetic and are not real business data.

The sample profiles assume 51–250 staff and KES 5–100 million annualized
turnover, a published CBK statistical reference for medium enterprises. This is
a demo-data design assumption, not a certification of any real business.

Existing KPIs recorded in USD (`$`) are displayed in KES using an editable
USD-to-KES reporting rate. The default is the Central Bank of Kenya indicative
rate of 130.14 KES per USD, published 27 November 2026. This is display-only:
the application keeps original stored amounts and uses the original unit for
scoring. New KES KPIs are stored in KES. CSV dashboard exports include converted
KES values, original unit and the applied rate for USD measures. The app does
not expose sample-data downloads on the public website.
