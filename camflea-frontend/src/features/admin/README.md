# Admin feature

- `workspace/`: dashboard composition, workspace data, and admin action adapters.
- `overview/`: marketplace metrics and analytics charts.
- `users/`: account directory, user details, and restriction controls.
- `listings/`: listing moderation and previews shared with reports.
- `reports/`: report review UI, actions, and staff-access helpers.
- `transactions/`: transaction monitoring.
- `api-docs/`: API documentation, execution helpers, and endpoint specifications
  grouped by domain under `endpoints/`.
- `shared/`: controls reused by multiple admin sections.

The `.server.ts` compatibility helpers stay server-only. Marketplace requests
from the active admin UI go through `camflea-api.ts` to Supabase Edge Functions;
Supabase remains the authority for staff access and moderation actions.
