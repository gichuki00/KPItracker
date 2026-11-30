# Phase 9: Firebase Hosting preparation

Firebase Hosting is configured as a single-page application host:

- It publishes the Vite `dist/` output.
- All application URLs rewrite to `index.html`, so organization join links such
  as `?join={organizationId}` remain usable after a refresh.
- Deployment runs `npm run build` first and only then calls Firebase Hosting.

Before the first Hosting deployment, add the final production hostname to the
Firebase Authentication authorized-domain list. Firebase's default Hosting
domain will be authorized automatically; any custom domain must be added in
Authentication settings before users can complete Google sign-in there.
