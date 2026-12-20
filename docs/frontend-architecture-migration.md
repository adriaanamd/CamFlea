# CamFlea Frontend Architecture Migration

This document records the repository assessment, baseline measurements, target
Feature-Sliced Design (FSD) architecture, dependency rules, incremental TDD
migration plan, progress log, and architectural decisions for refactoring
`camflea-frontend/`.

## 1. Non-Negotiable Constraints

- Retain TanStack Start, React 19, TypeScript 5.8, TanStack Router, TanStack
  React Query, Vite 8, Nitro, Tailwind CSS v4, and the existing Vercel
  deployment configuration.
- Do not modify `camflea-backend/`, Supabase Edge Functions, database schemas,
  migrations, RLS policies, or RPC implementations.
- Preserve all existing API contracts, Edge Function endpoint names, business
  rules, recommendation ranking behavior, authentication, email MFA, admin
  authorization, and transaction workflows.
- Preserve UI, branding, CamFlea logo assets, program themes, typography,
  responsiveness, animations, and accessibility behavior.
- Enforce the maximum of 700 lines per frontend `.ts`, `.tsx`, and `.css` file.
- Execute changes exclusively via Test-Driven Development (TDD): write/update
  failing tests first, make the minimal implementation pass, refactor, verify,
  and commit incrementally (minimum 40 commits).
- Do not introduce microfrontends, extra state management libraries, or
  unnecessary dependencies.

## 2. Repository Assessment (Pre-Refactoring Baseline)

### 2.1 Existing Directory Structure

```text
camflea-frontend/src/
├── app/                   # Root document, providers, error pages, marketplace-data, session shell
├── components/            # account/, feedback/, layout/, shell/, theme/, ui/ (shadcn/Radix)
├── features/              # admin/, auth/, browse/, legal/, listings/, messages/, notifications/, profiles/, transactions/
├── hooks/                 # use-mobile.tsx
├── integrations/supabase/ # client.ts, client.server.ts, auth-middleware.ts, types.ts
├── lib/                   # camflea-api.ts, api/transport.ts, domain/*, validation/*, utils, errors, program-theme, marketplace-format
├── routes/                # TanStack Start file-based routes (already thin: 6-60 lines each)
├── server/                # messages.server.ts, profile.server.ts, profile.ts (legacy server fn helpers)
├── styles/                # 50+ cascade-ordered CSS partials grouped by area
├── router.tsx             # Per-request QueryClient + TanStack Router factory
├── routeTree.gen.ts       # Generated route tree
├── server.ts              # Nitro/TanStack Start server entry
├── start.ts               # Start entry
└── styles.css             # Cascade-ordered CSS import manifest (56 lines)
```

- Total TS/TSX source files in `camflea-frontend/src`: **196**
- Total TS/TSX test files in `camflea-test`: **64** (+2 colocated tests in `camflea-frontend/src`)
- Largest source files (all within 700-line cap):
  - `src/integrations/supabase/types.ts` (695 lines)
  - `src/components/ui/sidebar.tsx` (669 lines)
  - `src/styles/admin/api-docs-operations.css` (645 lines)
  - `src/styles/messages/conversations-and-thread.css` (623 lines)
  - `src/features/listings/listing-detail.tsx` (528 lines)
  - `src/features/admin/listings/admin-item-management.tsx` (524 lines)

### 2.2 Routes & Responsibilities

All route files under `src/routes/` are thin wrappers (6–23 lines; `__root.tsx`
is 60 lines) delegating directly to screen components. TanStack Start's
file-based routing conventions remain untouched.

### 2.3 API Transport & Endpoint Integrations

- `src/lib/api/transport.ts` provides `invokeFunction()` (GET/POST,
  `URLSearchParams`, JSON and `FormData` support, `x-camflea-mfa-token` header
  propagation, Edge Function error payload extraction) and module-level
  `camfleaMfaToken` state.
- `src/lib/camflea-api.ts` (375 lines) centralizes:
  - Entity reads (`landingListings`, `browseListings`, `getListing`,
    `listingTitles`, `profileNames`, `publicStudentProfile`, `messages`,
    `sellerReviews`, `reportEvidence`, `adminWorkspace`, `staffReports`,
    `bootstrap`, `session`, `roleRedirect`).
  - Feature mutations (`createListing`, `editListing`, `removeListing`,
    `addToCart`, `requestPurchase`, `transitionTransaction`, `markThreadRead`,
    `sendMessage`, `updateOwnProfile`, `askHelp`, `submitFeedback`,
    `submitReport`, `listingWatch`, `markNotificationRead`,
    `markAllNotificationsRead`, `adminAction`, `reviewReport`).
  - Storage helpers (`signedUrls`, `resolvePhotoUrls`, `uploadListingPhotos`,
    `discardUploads`).
  - Auth & MFA helpers (`authClient`, `currentUserId`).
  - Realtime plumbing (`subscribeToTables`).
- **32 files** currently import `src/lib/camflea-api.ts`.
- Zero `.tsx` files execute direct Supabase database, storage, or RPC queries.

### 2.4 Authentication, MFA & SSR Safety

- `router.tsx` creates one `QueryClient` per request — safe for concurrent SSR.
- `src/app/session/camflea-page-shell.tsx` loads session & authoritative roles
  via `auth-session` Edge Function; enforces redirects between student and admin
  routes; displays `BannedAccountModal` for banned accounts.
- `src/app/marketplace-data/marketplace-data-context.tsx` cancels and resets
  the `["marketplace", "bootstrap"]` query on `SIGNED_IN` / `SIGNED_OUT` to
  prevent stale responses from leaking across accounts.
- **SSR Risk Identified**: `src/lib/api/transport.ts` stores `camfleaMfaToken`
  in module-level state. Browser-only MFA verification should be guarded so
  server-side calls never read or mutate a shared module-level MFA token across
  concurrent requests.

### 2.5 React Query, Caching & Realtime

- Query keys are currently inline string arrays (e.g.,
  `["marketplace", "bootstrap"]`). No centralized query key factory exists.
- Realtime subscriptions live in `MarketplaceDataProvider` via
  `subscribeToTables()` subscribing to `marketplace_transactions`,
  `marketplace_messages`, and `marketplace_notifications` with cleanup on
  unmount / user change.
- `features/messages/realtime.ts` holds a tiny `refreshOnMessageEvent` helper.

### 2.6 Dependency Graph Audit (Pre-Refactoring)

- **Cycles (2)**:
  1. `router.tsx -> routeTree.gen.ts -> router.tsx` (framework-generated TanStack Router cycle; documented exception).
  2. `integrations/supabase/client.ts` (comment false-positive in naive regex; no actual runtime cycle).
- **Upward Layer Violations (1)**:
  - `features/auth/use-marketplace-screen.ts` -> `app/marketplace-data/marketplace-data-context.tsx`
- **Cross-Feature Imports (17)**:
  - 6 imports of `features/listings/format-listing-price.ts` from `admin` and `browse`.
  - 2 imports of `features/listings/listing-card.tsx` from `browse` and `profiles`.
  - 1 import of `features/listings/owned-listings.tsx` from `profiles`.
  - 1 import of `features/legal/agreements.ts` from `auth`.
  - 7 imports of `features/auth/{mfa-screen,mfa-auth,use-marketplace-screen}` from `notifications`, `profiles`, and `transactions`.

### 2.7 Duplicated Logic

- Listing price formatting is duplicated across:
  - `src/lib/domain/listings.ts` (`formatListingPrice`, `formatPeso`)
  - `src/lib/marketplace-format.ts` (`priceOf`)
  - `src/features/listings/format-listing-price.ts` (`formatListingPrice`)

### 2.8 CSS Import Ordering & Cascade

- `src/styles.css` imports Tailwind v4, `tw-animate-css`, and 50 CSS partials in
  strict cascade order. Some areas intentionally appear more than once so later
  rules override earlier ones.
- Refactoring must preserve the exact import sequence verbatim (verified by an
  automated test).

### 2.9 Baseline Quality Checks (Commit `b555ff4`)

| Check | Result | Notes |
| --- | --- | --- |
| `npm --prefix camflea-frontend run lint` | PASS | 0 errors, 12 `react-refresh/only-export-components` warnings; all files <= 700 lines |
| `npx --prefix camflea-frontend tsc --noEmit -p camflea-frontend/tsconfig.json` | PASS | 0 errors |
| `npm --prefix camflea-frontend run test` | PASS | 66 test files, 304 tests passed (20.72s) |
| `npm --prefix camflea-frontend run build` | PASS | Built client + Nitro SSR in 854ms (`.output/public/assets/styles-*.css`: 256.36 kB) |

Note: Vitest prints two harmless baseline warnings from TanStack Router
(`replaceRouteChunk` circular dependency) and Node 22+ (`localStorage`
experimental warning).

## 3. Target Architecture (Pragmatic FSD)

```text
camflea-frontend/src/
├── app/        # providers/, config/, session/, marketplace-data/, styles/
├── routes/     # TanStack Start file-based routes (thin composition boundary)
├── pages/      # Complete screen compositions
├── widgets/    # Substantial reusable UI compositions
├── features/   # Cohesive user-facing vertical slices
├── entities/   # Stable domain concepts (listing, student, transaction, message, notification, feedback, report)
└── shared/     # Domain-independent infra (api/, ui/, hooks/, lib/, types/, config/)
```

### 3.1 Dependency Direction

```text
app / routes
      ↓
    pages
      ↓
   widgets
      ↓
   features
      ↓
   entities
      ↓
    shared
```

- Higher layers may import lower layers directly without traversing every
  intermediate layer.
- Lower layers must NEVER import higher layers.
- Slices within the same layer must NEVER directly import each other unless a
  narrow, documented exception applies.
- Cross-slice imports must target the slice's public `index.ts`.
- Internal imports inside a slice use relative paths where appropriate.
- `router.tsx <-> routeTree.gen.ts` is an explicit framework exception.

## 4. Compatibility Strategy with `AGENTS.md`

`AGENTS.md` records the rule that `.tsx` files must contain no database,
storage, or RPC queries, and previously routed all calls through
`src/lib/camflea-api.ts` and `src/lib/api/transport.ts`. In this refactoring:

- All Edge Function transport logic moves to `src/shared/api/transport.ts`.
- Entity read APIs move to `src/entities/*/api/`.
- Feature mutation APIs move to `src/features/*/api/`.
- Zero `.tsx` files contain direct database, storage, or RPC queries (verified
  automatically).
- Temporary compatibility facades are removed in Phase 7 once all consumers and
  tests migrate. A follow-up note is recorded here so `AGENTS.md` can be updated
  to reference `src/shared/api/`, `src/entities/*/api/`, and `src/features/*/api/`.

## 5. Migration Phases & Progress

- [x] Phase 0 — Assessment and Baseline
- [ ] Phase 1 — Architectural Foundation (boundary rules, lint enforcement, query keys, SSR-safe transport tests)
- [ ] Phase 2 — Shared Infrastructure (`shared/api`, `shared/lib`, `shared/config`, `shared/hooks`, `shared/ui`)
- [ ] Phase 3 — Domain Entities (`listing`, `student`, `transaction`, `message`, `notification`, `feedback`, `report`)
- [ ] Phase 4 — Feature Migration (cohesive vertical slices)
- [ ] Phase 5 — Widgets, Pages, and Routes simplification
- [ ] Phase 6 — State & API Optimization (query key factories, account isolation, realtime cleanup, api-docs test)
- [ ] Phase 7 — Cleanup (remove legacy facades & dead code, tighten enforcement)
- [ ] Phase 8 — Final Verification & Deliverables

## 6. Documented Exceptions

| Exception | Justification |
| --- | --- |
| `router.tsx <-> routeTree.gen.ts` | Required by TanStack Router code generation. |
| `src/server/*.server.ts` | Legacy server-side repository helpers covered directly by `camflea-test/integration/server/*` contract tests. Preserved unchanged to avoid breaking backend contract coverage. |
| `src/styles.css` root manifest | Preserves TanStack Start `?url` stylesheet import in `__root.tsx` and exact CSS cascade order. |

## 7. Backend-Dependent Limitations

- The `marketplace-bootstrap` Edge Function currently returns combined profile,
  listings, transactions, notifications, and messages in one call. Frontend
  caching and account-isolation remain centralized around that endpoint until
  separate read endpoints are added in `camflea-backend/`.
- `storage-signed-urls` enforces a maximum batch size of 50 paths per call; the
  frontend continues chunking requests in batches of 50 in
  `src/shared/api/storage.ts`.
