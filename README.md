# CamFlea Marketplace

React, TanStack Start, and Supabase.

Frontend structure and contributor boundaries are documented in [Frontend architecture](camflea-frontend/docs/frontend-architecture.md).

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
`camflea-backend/supabase/functions/` (`_shared/` plus individual `<domain>-<action>` endpoints).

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

CI deploys changes under `camflea-backend/supabase/functions/**` and `camflea-backend/supabase/config.toml`
automatically on pushes to `main` via `.github/workflows/deploy-edge-functions.yml`
(requires the `SUPABASE_ACCESS_TOKEN` repository secret).

Supabase injects `SUPABASE_URL` and `SUPABASE_ANON_KEY` into every function runtime
automatically. `verify_jwt = false` is configured per function in `camflea-backend/supabase/config.toml`
so publishable-key requests reach the function and each handler validates the caller JWT itself.

Configure Supabase Auth's custom SMTP in the dashboard under
`Authentication → Settings → SMTP` so confirmation and recovery emails use the Gmail account.
The custom CamFlea MFA challenge is sent by an Edge Function, so it also requires these
Gmail SMTP secrets:

- `GMAIL_SMTP_USER`: the Gmail or Google Workspace sender address.
- `GMAIL_SMTP_APP_PASSWORD`: a 16-character Google app password for that account.
- `GMAIL_SMTP_FROM`: optional display address; defaults to `GMAIL_SMTP_USER`.

The same SMTP settings are represented without credentials in
`camflea-backend/supabase/config.toml` for local/config-as-code use. Supabase Auth's built-in email
templates are configured in the hosted dashboard; the custom MFA email template is kept in
`camflea-backend/supabase/functions/_shared/mfa-email.ts` because this challenge is issued by CamFlea's
Edge Function rather than by a native Supabase Auth email endpoint.

Set them in the Supabase dashboard under Edge Function secrets, or with the CLI from the
repository root:

```sh
npx supabase@latest secrets set --workdir camflea-backend \
  GMAIL_SMTP_USER=camflea.security@gmail.com \
  GMAIL_SMTP_APP_PASSWORD=your-16-character-app-password \
  GMAIL_SMTP_FROM="CamFlea Security <camflea.security@gmail.com>"
```

Apply `20261216090000_email_mfa.sql` and then
`20261216100000_grandfather_existing_email_mfa.sql` before enabling email MFA in a profile.
The second migration disables any prior test enrollment for accounts that already existed at
rollout, so those users are not interrupted. The branded six-digit email is defined in
`camflea-backend/supabase/functions/_shared/mfa-email.ts`.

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
