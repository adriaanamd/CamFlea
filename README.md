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

Email MFA delivery also requires these Edge Function secrets:

- `RESEND_API_KEY`: API key for the transactional email provider.
- `MFA_EMAIL_FROM`: a verified sender, such as `CamFlea Security <security@camflea.example>`.

Set them in the Supabase dashboard under Edge Function secrets, or with the CLI from the
repository root:

```sh
npx supabase@latest secrets set --workdir camflea-supabase \
  RESEND_API_KEY=your-resend-key \
  MFA_EMAIL_FROM="CamFlea Security <security@your-domain.example>"
```

The migration `20261216090000_email_mfa.sql` must be applied before enabling email MFA in a
profile. The branded six-digit email is defined in
`camflea-supabase/functions/_shared/mfa-email.ts`.

## Vercel Deployment (Frontend)

The TanStack Start frontend uses Nitro, which automatically emits Vercel Build Output API v3
(`.vercel/output`) when built on Vercel.

1. In your Vercel project settings, set **Root Directory** to `camflea-frontend`.
2. `camflea-frontend/vercel.json` configures the `tanstack-start` framework preset, `npm ci`, and
   `npm run build`.
3. Configure the environment variables from `camflea-frontend/.env.example` in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Optionally `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for server-side overrides
4. Add your deployed Vercel URL (for example `https://<project>.vercel.app/**`) to Supabase Auth
   **Redirect URLs** so sign-up confirmation and password reset links redirect back to your site.
