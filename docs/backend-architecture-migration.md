# CamFlea Backend Architecture Migration (Phase 2)

This document records the preliminary backend audit, baseline measurements,
security findings, target Pragmatic DDD + Vertical Slice Architecture (VSA),
dependency boundary rules, and incremental Test-Driven Development (TDD)
refactoring plan for `camflea-backend/`.

## 1. Non-Negotiable Constraints

- Zero intentional behavior changes and zero intentional API breaking changes.
- Preserve all **30** existing Supabase Edge Function names, routes, methods,
  request formats, response payloads, and HTTP status codes. (Note: the prompt
  referenced 29 functions; the repository contains **30** non-`_` directories
  under `camflea-backend/supabase/functions/` — `listing-watch` is the 30th and
  was missing from `config.toml`.)
- Maintain Supabase PostgreSQL as the primary database and preserve existing
  JWT forwarding, MFA enforcement, RLS policies, and authorization semantics.
- Do not introduce microservices, external message brokers, unnecessary ORM
  layers, or additional infrastructure.
- Execute every change strictly via TDD (red → green → refactor) in 30–50
  small, independently reviewable commits on branch `refactor/backend-ddd-vsa`.
- Do not apply production database migrations or deploy to production
  automatically.
- Do not claim test success unless tests were executed successfully.

## 2. Preliminary Audit & Baseline Inventory

### 2.1 Metrics (Pre-Refactoring Baseline at `3f5c933`)

| Metric | Baseline |
| --- | --- |
| Edge Function directories (non-`_`) | **30** |
| `_shared` modules | **7** (`client.ts`, `cors.ts`, `department.ts`, `department-keywords.ts`, `endpoint.ts`, `mfa-email.ts`, `validation.ts`) |
| Production TypeScript files | **68** |
| Production TypeScript lines | **2,716** |
| Existing Deno handler test files | **5** (`intelligence-feed`, `messages-send`, `profiles-public-get`, `report-evidence`, `reports-submit`) |
| Existing Deno test lines | **676** |
| Edge Functions missing `handler.test.ts` | **25** of 30 |
| Inline-only functions (no `handler.ts`) | **6** (`feedback`, `help-answer`, `listings-manage`, `messages-list`, `messages-mark-read`, `profiles-update`) |
| SQL migrations | **19** (under `camflea-backend/supabase/migrations/`) |
| Cross-function imports | **1** (`listings-list/handler.ts` -> `../intelligence-feed/handler.ts`) |
| `config.toml` parity gaps | **1** (`listing-watch` missing `[functions.listing-watch]` entry) |

### 2.2 All 30 Edge Functions

| Domain | Function | Methods | Auth Guard | Current Structure | Deno Test |
| --- | --- | --- | --- | --- | --- |
| Auth & MFA | `auth-session` | GET | `getAuthContext` (soft) | `index.ts` + `handler.ts` | Missing |
| Auth & MFA | `mfa-email-challenge` | POST | `requireUserBeforeMfa` | `index.ts` + `handler.ts` | Missing |
| Auth & MFA | `mfa-email-settings` | GET, POST | `requireUserBeforeMfa` / `requireUser` | `index.ts` + `handler.ts` | Missing |
| Auth & MFA | `mfa-email-verify` | POST | `requireUserBeforeMfa` | `index.ts` + `handler.ts` | Missing |
| Listings | `listings-create` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Listings | `listings-get` | GET | `createRequestClient` (RLS) | `index.ts` + `handler.ts` | Missing |
| Listings | `listings-list` | GET | `getAuthContext` (soft) | re-exports `intelligence-feed/handler.ts` | Missing |
| Listings | `listings-manage` | POST | `requireUser` | inline `index.ts` (46 lines) | Missing |
| Listings | `listing-watch` | GET, POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Recommendations | `intelligence-feed` | GET | `getAuthContext` (soft) | `index.ts` + `handler.ts` + 7 modules | Yes |
| Transactions | `transactions-cart-add` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Transactions | `transactions-request` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Transactions | `transactions-transition` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Messaging | `messages-list` | GET | `requireUser` | inline `index.ts` (45 lines) | Missing |
| Messaging | `messages-mark-read` | POST | `requireUser` | inline `index.ts` (13 lines) | Missing |
| Messaging | `messages-send` | POST | `requireUser` | `index.ts` + `handler.ts` | Yes |
| Profiles | `profiles-lookup` | GET, POST | `createRequestClient` (RLS) | `index.ts` + `handler.ts` | Missing |
| Profiles | `profiles-public-get` | GET | `requireUser` | `index.ts` + `handler.ts` | Yes |
| Profiles | `profiles-update` | POST | `requireUser` | inline `index.ts` (33 lines) | Missing |
| Storage | `storage-remove-uploads` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Storage | `storage-signed-urls` | POST | `createRequestClient` (RLS) | `index.ts` + `handler.ts` | Missing |
| Storage | `storage-upload-urls` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Moderation | `admin-workspace` | GET, POST | `requireAdmin` | `index.ts` + `handler.ts` | Missing |
| Moderation | `staff-reports` | GET, POST | `requireStaff` | `index.ts` + `handler.ts` | Missing |
| Moderation | `report-evidence` | GET | `requireStaff` | `index.ts` + `handler.ts` | Yes |
| Moderation | `reports-submit` | POST | `requireUser` | `index.ts` + `handler.ts` | Yes |
| Bootstrap | `marketplace-bootstrap` | GET | `getAuthContext` (soft) | `index.ts` + `handler.ts` | Missing |
| Notifications | `notifications-read` | POST | `requireUser` | `index.ts` + `handler.ts` | Missing |
| Feedback | `feedback` | GET, POST | `requireUser` | inline `index.ts` (36 lines) | Missing |
| Help | `help-answer` | POST | `requireUser` | inline `index.ts` (115 lines) | Missing |

### 2.3 Frontend API Contract Compatibility

- `camflea-frontend/src/shared/api/transport.ts` invokes Edge Functions with
  `GET`/`POST`, `URLSearchParams`, JSON or `FormData`, and
  `x-camflea-mfa-token` header propagation.
- `camflea-test/unit/api-docs-spec.test.ts` scans every non-`_` directory under
  `camflea-backend/supabase/functions/` and asserts OpenAPI parity.
  Therefore **all shared and domain directories under `functions/` MUST begin
  with `_`** (`_shared/`, `_domains/`, `_testing/`).
- `camflea-test/unit/recommendations/*` directly imports modules under
  `camflea-backend/supabase/functions/intelligence-feed/`. Those modules will
  remain as thin re-exports over `_domains/recommendations/*` so frontend tests
  remain 100% compatible.
- `scripts/deploy-functions.mjs` also ignores directories beginning with `_`.

## 3. Security, Reliability, and Architectural Findings

| ID | Severity | Area | Finding | Planned Disposition |
| --- | --- | --- | --- | --- |
| S1 | High | Security / Auth | `_shared/client.ts` `requireStaff()` ignores `admin.failed` and `moderator.failed`, turning role RPC failures into `403` instead of failing closed with `500` (unlike `requireAdmin()`). In `staff-reports` GET, this silently returns `{ allowed: false, reports: [] }`. | **Fix in Phase B**: fail closed with `500` (`Unable to verify staff access.`) when both/either role check fails without a positive match. |
| S2 | Medium | Security / Auth | `getAuthContext()` strips `Bearer ` with `replace(/^Bearer\s+/i, "")` without requiring the `Bearer ` prefix. Malformed schemes (e.g., `Basic ...`) are forwarded to `getUser()`. | **Fix in Phase B**: match `/^Bearer\s+(.+)$/i`; return anonymous context if absent/malformed. |
| S3 | Medium | Reliability / Bootstrap | `marketplace-bootstrap/handler.ts` ignores errors from `transactions`, `notifications`, `messages`, and `feedback` queries, silently returning empty lists / `reviewed: undefined`. `listings` and `transactions` queries also lack explicit `.limit(...)` caps. | **Fix in Phase C**: unwrap all executed queries so failures surface as errors, and add generous safety caps (`listings`: 500, `transactions`: 500, `feedback`: 500) preserving normal payloads. |
| S4 | Medium | Security / Moderation | `admin-workspace/handler.ts` checks `new Date(expires).getTime() <= Date.now()`, which evaluates to `false` for invalid date strings (`NaN <= now` is `false`). | **Fix in Phase C**: explicitly reject non-finite parsed timestamps (`!Number.isFinite(ts)`). |
| S5 | Medium | Validation / Storage | `storage-upload-urls/handler.ts` validates `listingId` with `/^[0-9a-f-]{36}$/i`, which accepts 36 hyphens. | **Fix in Phase B/C**: centralize strict RFC-compliant UUID regex in `_shared/validation.ts`. |
| S6 | Medium | Security / Storage | `storage-remove-uploads/handler.ts` checks only `p.startsWith(\`${user.id}/\`)` without rejecting `..` or `\\` path segments, and ignores `.remove()` errors. | **Fix in Phase C**: reject traversal segments (`..`, `\\`, empty segments, leading `/`) and log removal errors safely. |
| S7 | Medium | Reliability / Messaging | `messages-send/handler.ts` pushes all target `paths` into `uploadedPaths` before uploads finish, silently swallows `.remove()` errors, and lacks `bytes.length >= 12` WebP guard. | **Fix in Phase C**: track only attempted/uploaded paths, log cleanup errors safely, reuse `_shared/media.ts` magic-byte verifier. |
| S8 | Low | Reliability / Messaging | `messages-list/index.ts` has an unbounded pagination loop and ignores `createSignedUrls` errors. | **Fix in Phase C**: extract handler, enforce max page safety cap (20 pages = 10,000 messages) and log signing errors safely. |
| S9 | Low | Reliability / Config | `createRequestClient()` uses `Deno.env.get(...)!` non-null assertions without explicit runtime validation. | **Fix in Phase B**: validate required env vars explicitly with clear `ApiError`/error handling. |
| S10 | Low | Error Handling / MFA | `mfa-email-challenge` and `mfa-email-settings` throw plain `Error` for validation/state errors (`The account has no email address.`, `Invalid enabled setting.`, etc.), causing `createEndpoint` to return generic 500 instead of 400. | **Documented (preserved)** to avoid silent status-code changes without frontend contract review. |
| S11 | Low | Maintainability | `UUID_PATTERN` is duplicated in 6 files with 3 different regexes; table projections are duplicated in `admin-workspace`; image signature verification is duplicated in `messages-send` and `reports-submit`; `listings-list` imports from `intelligence-feed`. | **Fix in Phase B/C**: centralize into `_shared/validation.ts`, `_shared/projections.ts`, `_shared/media.ts`, and `_domains/recommendations/`. |
| S12 | Low | Validation Consistency | `listings-create` and `listings-manage` use different field limits (`title`: 100 vs 120, `description`: 1500 vs 5000, `meetingPlace`: 200 vs 160) and `listings-create` defaults invalid `priceType` to `"single"` without checking `priceMin <= priceMax`. | **Documented (preserved)** to avoid breaking existing client payloads. |
| S13 | Low | Performance / Cache | `intelligence-feed/signals-cache.ts` clears the *entire* cache when `size > MAX_CACHE_ENTRIES` instead of evicting the oldest entry. | **Fix in Phase C**: evict oldest entry (FIFO/insertion-order) while preserving TTL semantics and deterministic output. |
| S14 | Info | Database / RLS | `20261110122729` enables RLS on all marketplace tables; `20261113090000` revokes direct authenticated `INSERT`/`UPDATE` on messages/notifications/transactions; `20261215211000` uses `SECURITY INVOKER` + `SET search_path = ''`; `20261216090000` restricts MFA tables to `service_role`. All 30 functions use `verify_jwt = false` in deployment, making in-handler auth guards mandatory. Public catalog reads (`listings-get`, `profiles-lookup`, `storage-signed-urls`) intentionally rely on RLS. | **Verified**; add contract/security tests confirming auth guards on every protected endpoint. |
| S15 | Info | CI / Deployment | `.github/workflows/deploy-edge-functions.yml` deploys directly on push to `main` without pre-deploy lint, format, type-check, dependency check, or test steps. | **Fix in Phase D**: add pre-deploy CI checks (`deno fmt --check`, `deno lint`, `deno check`, `deno test`, architecture boundary check). |
| S16 | Info | Config Drift | `listing-watch` is omitted from `camflea-backend/supabase/config.toml` (unlike the other 29 functions). `scripts/deploy-functions.mjs` passes `--no-verify-jwt`, masking the drift in CI deploys while local `supabase functions serve` differs. | **Documented & fixed in Phase D** config check (no production behavior change). |

## 4. Target Architecture (Pragmatic DDD + Vertical Slice Architecture)

```text
camflea-backend/
├── deno.json                            # Deno fmt, lint, check, and test tasks
└── supabase/
    ├── config.toml
    ├── migrations/                      # Untouched (no production migrations applied)
    └── functions/
        ├── _shared/                     # Domain-independent infra
        │   ├── logging.ts               # Safe structured logger (redacts secrets/tokens)
        │   ├── http.ts                  # CORS, JSON/error responses, createEndpoint wrapper
        │   ├── security.ts              # Request client, Bearer parsing, MFA, role guards
        │   ├── validation.ts            # UUID, string, list, number, JSON body parsing
        │   ├── media.ts                 # Image magic-byte verification, safe storage path checks
        │   ├── projections.ts           # Canonical table SELECT projections & bucket constants
        │   ├── department.ts            # Canonical department codes & program mapping
        │   ├── department-keywords.ts   # Curated department keyword scoring rules
        │   ├── client.ts                # Backward-compatible facade over security.ts
        │   ├── cors.ts                  # Backward-compatible facade over http.ts
        │   ├── endpoint.ts              # Backward-compatible facade over http.ts
        │   └── mfa-email.ts             # Backward-compatible facade over _domains/auth/email-sender.ts
        ├── _domains/                    # Domain-scoped services & repositories
        │   ├── auth/                    # Session, MFA settings/challenge/verify, SMTP adapter
        │   ├── bootstrap/               # Marketplace bootstrap service & repository
        │   ├── feedback/                # Seller reviews & verified purchase feedback
        │   ├── help/                    # Local help guide matcher & optional Groq AI adapter
        │   ├── listings/                # Validation, create/get/manage/watch services & repo
        │   ├── messaging/               # Upload orchestrator, list/mark-read/send services & repo
        │   ├── moderation/              # Admin workspace, staff reports, evidence, report submit
        │   ├── notifications/           # Mark read / mark all read service & repo
        │   ├── profiles/                # Lookup, public profile, avatar upload & update
        │   ├── recommendations/         # Scoring, dept relevance, preferences, tiers, cache, repo
        │   ├── storage/                 # Upload URLs, signed URLs, safe upload removal
        │   └── transactions/            # Cart add, purchase request, transition service & repo
        ├── _testing/                    # Shared mock Supabase client & assertion helpers
        └── <function-name>/             # 30 thin Edge Function entrypoints
            ├── index.ts                 # Deno.serve(create<Name>Handler())
            ├── handler.ts               # Thin HTTP adapter delegating to _domains/<domain>
            └── handler.test.ts          # Handler integration test (Deno-compatible)
```

### Dependency Rules (Enforced by `scripts/check-backend-architecture.mjs`)

1. All non-entrypoint directories under `supabase/functions/` MUST start with `_`.
2. Zero circular dependencies across `supabase/functions/`.
3. Zero cross-function imports (functions may only import from `_shared/` or `_domains/`).
4. Pure domain logic modules (scoring, validation, rules, tiers) must NOT import `npm:@supabase/supabase-js` or read `Deno.env`.
5. `_shared/` modules must NOT import from `_domains/` or function directories.
6. Every Edge Function `index.ts` must remain a thin entrypoint delegating to `handler.ts`.

## 5. Migration Phases

- [x] Phase A — Audit, branch, baseline config, and architecture boundary checker
- [ ] Phase B — Shared HTTP, logging, media, validation, and security hardening
- [ ] Phase C — Domain module & repository extraction (recommendations, auth, listings, transactions, messaging, profiles, storage, moderation, bootstrap, notifications, feedback, help)
- [ ] Phase D — Full contract/security test suite, pre-deploy CI checks, and final migration report
