# Frontend architecture

The TanStack Start application is organized around marketplace capabilities in
`src/features/`. Each feature owns its pages, components, and client-side rules.
Route files define routing and metadata and delegate screens to a feature. Shared
UI primitives live in `src/components/ui/`; application-wide providers and
utilities live in `src/components/` and `src/lib/`.

Components use `src/lib/camflea-api.ts` and its transport for marketplace data.
Database, storage, and RPC queries remain in domain-scoped Supabase Edge
Functions, where the caller's JWT and Supabase authorization remain authoritative.
Do not put database queries or staff authorization decisions in React components.

React Query owns the shared bootstrap cache. Sign-in and sign-out cancel and
clear that cache so an earlier account's response cannot populate a later
session. The existing bootstrap endpoint still supplies several features; a
feature can move to narrower queries when its endpoints and invalidation needs
are clear. Local form, dialog, and presentation state belongs near the UI that
uses it.

`src/styles.css` imports the stylesheet parts in cascade order. The numbered
parts preserve the existing order, including later overrides. When editing them,
keep the order stable unless a visual change is intended.

Frontend TypeScript, TSX, and CSS files must stay at or below 700 lines. The
frontend lint command checks this limit, including generated files; regenerate or
restructure those artifacts if they grow beyond it. Split code at meaningful
feature, component, or data boundaries rather than moving unrelated code into a
new catch-all file.
