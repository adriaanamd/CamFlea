## Application architecture

- Keep the marketplace UI in the existing TanStack Start React app. Per the project owner, `.tsx` files must contain NO database, storage, or RPC queries: every query lives in domain-scoped Supabase Edge Functions under `camflea-backend/supabase/functions/` (`_shared/` + individual `<domain>-<action>` functions), which act as the backend. Components call them only through `camflea-frontend/src/lib/camflea-api.ts` and `camflea-frontend/src/lib/api/transport.ts`. Edge Functions forward the caller's JWT so Supabase RLS/RPC stay the authority for every action.
- Keep marketplace roles in `public.user_roles`, separate from editable student profiles, and authorize staff actions from Supabase rather than browser state.

## Repository layout

The planned repository boundaries are:

```text
CamFlea-SE2/
  camflea-frontend/       # TanStack Start React application
  camflea-backend/        # Backend workspace (Supabase project under supabase/)
    supabase/             # Supabase CLI config, Edge Functions, migrations, and seeds
  camflea-legacy/
    camflea-new-main/     # Read-only reference clone for parity and brand assets
```

- Frontend source, package scripts, Vite/TanStack configuration, and frontend tests belong under `camflea-frontend/` after the repository move.
- Supabase CLI configuration and database artifacts belong under `camflea-backend/supabase/`. The hosted project reference remains in `camflea-backend/supabase/config.toml`; do not replace `project_id` with the directory name.
- Run Supabase CLI commands with `--workdir camflea-backend` or the equivalent `SUPABASE_WORKDIR` environment variable. CI must set the Supabase working directory explicitly.
- Run frontend install, lint, test, build, and dev commands with `camflea-frontend/` as the working directory. Deployment configuration must use the same frontend root.
- `camflea-legacy/camflea-new-main/` is read-only source material. Do not import it into the frontend bundle, deploy it as application code, or modify it as part of the rebuild.
- Preserve the reference application's CamFlea logo assets and color palette. Improve layout, typography, accessibility, responsiveness, and interaction quality without rebranding the product.
