# Frontend architecture

The TanStack Start application is organized around marketplace capabilities in
`src/features/`. Each feature owns its pages, components, and client-side rules.
Route files define routing and metadata and delegate screens to a feature. Shared
UI primitives live in `src/components/ui/`; other shared components are grouped
by responsibility in `src/components/`. App-wide providers live in `src/app/`,
and shared utilities live in `src/lib/`.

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

`src/styles.css` imports feature and shared styles in cascade order. Styles live
in `src/styles/` under the feature or shared concern they serve. Some features
appear more than once in the import list because later rules override earlier
ones. Keep that order stable unless a visual change is intended.

Frontend TypeScript, TSX, and CSS files must stay at or below 700 lines. The
frontend lint command checks this limit, including generated files; regenerate or
restructure those artifacts if they grow beyond it. Split code at meaningful
feature, component, or data boundaries rather than moving unrelated code into a
new catch-all file.
