# CamFlea Marketplace

React, TanStack Start, and Supabase.

## Running locally

```sh
cd camflea-frontend
npm install
npm run dev
```

The available scripts include `build`, `lint`, `test`, and `format`; run them from
`camflea-frontend/` with `npm run <script>`.

## Supabase Edge Functions & Deployment

All UI data queries live in domain-scoped Supabase Edge Functions under
`camflea-supabase/functions/` (`_shared/` plus individual `<domain>-<action>` endpoints).

1. Authenticate once with `npx supabase@latest login` (or set `SUPABASE_ACCESS_TOKEN` in your shell).
2. Deploy every Edge Function using the Supabase Management API (no Docker required):
   ```sh
   npm run supabase:deploy
   ```
   Or deploy specific functions:
   ```sh
   npm run supabase:deploy -- listings-list auth-session
   ```
3. Serve Edge Functions locally:
   ```sh
   npm run supabase:functions
   ```

CI deploys changes under `camflea-supabase/functions/**` and `camflea-supabase/config.toml`
automatically on pushes to `main` via `.github/workflows/deploy-edge-functions.yml`
(requires the `SUPABASE_ACCESS_TOKEN` repository secret).

Supabase injects `SUPABASE_URL` and `SUPABASE_ANON_KEY` into every function runtime
automatically. `verify_jwt = false` is configured per function in `camflea-supabase/config.toml`
so publishable-key requests reach the function and each handler validates the caller JWT itself.
