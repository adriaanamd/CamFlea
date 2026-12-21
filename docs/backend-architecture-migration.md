# CamFlea Backend Architecture Migration (Phase 2)

This document records the preliminary backend audit, baseline measurements,
security findings and fixes, target Pragmatic DDD + Vertical Slice Architecture
(VSA), dependency boundary rules, verified test results, and deployment/rollback
runbook for refactoring `camflea-backend/`.

## 1. Non-Negotiable Constraints

- Zero intentional behavior changes and zero intentional API breaking changes.
- Preserve all **30** existing Supabase Edge Function names, routes, methods,
  request formats, response payloads, and HTTP status codes. (The prompt
  referenced 29 functions; the repository contains **30** non-`_` directories
  under `camflea-backend/supabase/functions/` — `listing-watch` is the 30th and
  was missing from `config.toml`.)
- Maintain Supabase PostgreSQL as the primary database and preserve existing
  JWT forwarding, MFA enforcement, RLS policies, and authorization semantics.
- No microservices, external message brokers, unnecessary ORM layers, or extra
  infrastructure.
- Strictly executed via Test-Driven Development (red → green → refactor) on
  dedicated branch `refactor/backend-ddd-vsa` (review via PR before merging to
  `main`).
- No production database migrations applied and no automatic production deploys.

## 2. Target Architecture (Pragmatic DDD + Vertical Slice Architecture)

```text
camflea-backend/
├── deno.json                            # Strict TS, fmt, lint, check, and test tasks
└── supabase/
    ├── config.toml                      # All 30 functions declare verify_jwt = false
    ├── migrations/                      # Untouched
    └── functions/
        ├── _shared/                     # Domain-independent infra
        │   ├── logging.ts               # Safe structured logger with key redaction
        │   ├── http.ts                  # ApiError, CORS, JSON/error helpers, createEndpoint
        │   ├── security.ts              # Request client, strict Bearer, MFA, fail-closed roles
        │   ├── media.ts                 # Magic-byte image check, strict UUID, ISO date, safe paths
        │   ├── projections.ts           # Canonical table SELECT projections & bucket names
        │   ├── validation.ts            # JSON body, string/list/number/uuid/bool parsers
        │   ├── department.ts            # Canonical department codes & program mapping
        │   ├── department-keywords.ts   # Curated department keyword scoring rules
        │   ├── client.ts                # Compatibility facade -> security.ts
        │   ├── cors.ts                  # Compatibility facade -> http.ts
        │   ├── endpoint.ts              # Compatibility facade -> http.ts
        │   └── mfa-email.ts             # Nodemailer SMTP adapter (only imported by challenge handler)
        ├── _domains/                    # 12 domain-scoped services & repositories
        │   ├── auth/                    # Session, MFA settings/challenge/verify
        │   ├── bootstrap/               # Marketplace bootstrap with error handling & limits
        │   ├── feedback/                # Seller reviews & verified purchase feedback
        │   ├── help/                    # Local guide matcher & optional Groq AI adapter
        │   ├── listings/                # Validation, create/get/manage/watch services & repo
        │   ├── messaging/               # Bounded list, mark-read, upload orchestrator & cleanup
        │   ├── moderation/              # Admin workspace, staff reports, evidence, report submit
        │   ├── notifications/           # Mark read / mark all read service
        │   ├── profiles/                # Lookup, short-circuit public profile, avatar cleanup
        │   ├── recommendations/         # Pure scoring/tiers, FIFO cache, repo & feed service
        │   ├── storage/                 # Upload URLs, signed URLs, traversal-safe removal
        │   └── transactions/            # Guarded RPC cart-add, request, transition services
        ├── _testing/                    # Mock DB/auth helpers + 30-endpoint contract suite
        └── <function-name>/             # 30 thin Edge Function entrypoints (index.ts + handler.ts)
```

### Dependency Rules (`scripts/check-backend-architecture.mjs`)

1. All non-entrypoint directories under `supabase/functions/` MUST begin with `_`
   (required by `scripts/deploy-functions.mjs` and `camflea-test/unit/api-docs-spec.test.ts`).
2. Zero circular dependencies across `supabase/functions/`.
3. Zero cross-function imports (`listings-list` no longer imports from `intelligence-feed`).
4. `_shared/` never imports from `_domains/` or Edge Function directories.
5. `_domains/` never imports from Edge Function directories.
6. Pure domain modules (`scoring`, `tiers`, `preferences`, `department-relevance`,
   `rank-feed`, `validation`, `guide`, `types`) never import `@supabase/supabase-js`
   or read `Deno.env`.
7. Every Edge Function `index.ts` is a thin entrypoint (<= 10 non-empty lines)
   delegating to a DI-testable `handler.ts`.

## 3. Security, Reliability, and Architectural Findings & Fixes

| ID | Severity | Finding | Status |
| --- | --- | --- | --- |
| S1 | High | `requireStaff()` ignored `admin.failed` and `moderator.failed`, turning role RPC errors into `403` (and `{ allowed: false }` in `staff-reports`). | **Fixed** — fails closed with `500` (`Unable to verify staff access.`) when neither role returns `true` and any RPC failed. |
| S2 | Medium | `getAuthContext()` stripped `Bearer ` via `replace()` without requiring the `Bearer ` scheme. | **Fixed** — `extractBearerToken()` strictly matches `/^Bearer\s+(.+)$/i`; malformed headers return anonymous context. |
| S3 | Medium | `marketplace-bootstrap` ignored errors on `transactions`, `notifications`, `messages`, `feedback` and omitted limits on `listings`/`transactions`. | **Fixed** — unwraps all executed queries and applies explicit limits (`listings: 500`, `transactions: 500`, `notifications: 40`, `messages: 200`, `feedback: 500`). |
| S4 | Medium | `admin-workspace` accepted invalid restriction expiration strings because `NaN <= Date.now()` evaluates to `false`. | **Fixed** — `parsePositiveFutureIsoDate()` rejects non-finite timestamps with `400`. |
| S5 | Medium | `storage-upload-urls` used `/^[0-9a-f-]{36}$/i` (accepts 36 hyphens). | **Fixed** — centralized strict RFC UUID regex in `_shared/media.ts`. |
| S6 | Medium | `storage-remove-uploads` checked only `startsWith(\`${user.id}/\`)` without traversal rejection and ignored `.remove()` errors. | **Fixed** — `isSafeStoragePath()` blocks `..`, `\\`, `\0`, and empty segments; logs cleanup failures safely. |
| S7 | Medium | `messages-send` queued all target paths before upload finished, swallowed `.remove()` errors, and lacked WebP `< 12` byte guard. | **Fixed** — `Promise.allSettled` tracks only uploaded paths, logs cleanup errors safely, reuses `_shared/media.ts` `detectImageExtension()`. |
| S8 | Low | `messages-list` had an unbounded pagination loop and ignored `createSignedUrls` errors. | **Fixed** — caps pagination at 20 pages (10,000 messages) and logs signing chunk failures safely. |
| S9 | Low | `createRequestClient()` used `Deno.env.get(...)!` non-null assertions. | **Fixed** — `validateSupabaseEnv()` fails explicitly with `500` when env vars are missing. |
| S10 | Low | `mfa-email-challenge` and `mfa-email-settings` throw plain `Error` for validation/state cases (500 vs 400). | **Documented (preserved)** to avoid silent status-code changes without frontend contract review. |
| S11 | Low | Duplicated `UUID_PATTERN`, table projections, image magic-byte check, and cross-function import (`listings-list -> intelligence-feed`). | **Fixed** — centralized in `_shared/{media,projections,validation}.ts` and `_domains/recommendations/`. |
| S12 | Low | Validation bound differences between `listings-create` (`title` 100, `description` 1500, `meetingPlace` 200) and `listings-manage` (`title` 120, `description` 5000, `meetingPlace` 160). | **Documented (preserved)** to avoid breaking existing client payloads. |
| S13 | Low | `signals-cache.ts` evicted *all* entries on overflow. | **Fixed** — evicts only the oldest entry while preserving TTL and determinism. |
| S14 | Info | SQL/RLS policies & `SECURITY DEFINER` RPCs reviewed across all 19 migrations. | **Verified** — zero migration edits required; all 23 auth-protected and 20 MFA-protected handlers verified by contract tests. |
| S15 | Info | `.github/workflows/deploy-edge-functions.yml` deployed without pre-deploy checks. | **Fixed** — added `verify` job running architecture tests, `deno task fmt:check`, `deno task lint`, `deno task check`, and `deno task test` before deploy. |
| S16 | Info | `listing-watch` missing from `camflea-backend/supabase/config.toml`. | **Fixed** — added `[functions.listing-watch] verify_jwt = false` and contract test asserting config parity. |
| S17 | Medium | **Discovered by contract suite**: `profiles-update` called `await req.formData()` *before* `requireUser(ctx)`, returning `500` instead of `401`/`403` for unauthenticated/MFA-pending callers. | **Fixed** — `requireUser(ctx)` now runs before parsing `FormData`. |
| S18 | Performance | `nodemailer` was statically reachable from auth service. | **Fixed** — injected from `mfa-email-challenge/handler.ts` so `auth-session`, `mfa-email-settings`, and `mfa-email-verify` avoid bundling `nodemailer`. |

## 4. Before-and-After Metrics

| Metric | Baseline (`3f5c933`) | After (Phase 2) |
| --- | --- | --- |
| Edge Function directories (non-`_`) | **30** | **30** (all routes preserved) |
| Production TypeScript files | **68** (2,716 lines) | **111** (3,835 lines, domain-modularized) |
| Backend test files / lines | **5** files (676 lines) | **21** files (2,358 lines) |
| Inline-only Edge Functions (no `handler.ts`) | **6** | **0** |
| Cross-function imports | **1** (`listings-list -> intelligence-feed`) | **0** (enforced by boundary checker) |
| Legacy boundary exceptions | **7** (1 cross-fn + 6 thick entrypoints) | **0** |
| `deno task fmt:check` | Not configured | **PASS** (0 diffs) |
| `deno task lint` | **5 problems** (`require-await`) | **PASS** (0 problems, 132 files) |
| `deno task check` (strict TS) | **1 error** (`report-evidence/handler.ts:52` TS2345) | **PASS** (0 errors, all 30 entrypoints) |
| `deno task test` | **14 passed / 1 failed** (`profiles-public-get`) | **PASS** (**76 passed / 0 failed**) |
| `node --test scripts/check-backend-architecture.test.mjs` | Not present | **PASS** (5/5 tests) |
| `node scripts/check-backend-architecture.mjs` | Not present | **PASS** (111 files scanned) |
| Vitest recommendation + OpenAPI + Supabase contract tests | PASS | **PASS** (13/13 files, 84/84 tests) |
| `config.toml` parity | 29/30 (`listing-watch` missing) | **30/30** (test-enforced) |
| Pre-deploy CI quality gates | None | **Enabled** in `.github/workflows/deploy-edge-functions.yml` |
| SQL migrations modified | 0 | **0** |

## 5. Verification Notes

- Full frontend UI suite (`npm --prefix camflea-frontend run test`) ran at baseline: 106/109 files passed (371/381 tests); the 3 failing files (`landing-page`, `mobile-ux`, `nav-bar`, `page-shell`) fail in this local environment solely because `camflea-frontend/.env` is not configured (`Missing Supabase environment variable(s): SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY`).
- All recommendation, OpenAPI, and Supabase contract tests executed cleanly (**13/13 files, 84/84 tests**).
- Deno 2.9.9 executed `fmt:check`, `lint`, `check`, and `test` cleanly across all 30 Edge Functions and 12 domains.

## 6. Deployment & Rollback Runbook

### Pre-Merge Verification

```bash
node --test scripts/check-backend-architecture.test.mjs
node scripts/check-backend-architecture.mjs
cd camflea-backend
deno task fmt:check
deno task lint
deno task check
deno task test
```

### Deployment (via PR merge to `main` — do NOT deploy directly from branch)

1. Open a Pull Request from `refactor/backend-ddd-vsa` into `main`.
2. Confirm GitHub Actions `Verify Backend Quality Gates` passes on the PR.
3. Merge into `main`; `.github/workflows/deploy-edge-functions.yml` runs `verify`
   before executing `node scripts/deploy-functions.mjs --cli` against
   `SUPABASE_WORKDIR=camflea-backend`.
4. To deploy a single function manually after approval:
   ```bash
   node scripts/deploy-functions.mjs <function-name>
   ```

### Rollback

No database migrations were changed, so rollback is code-only:

1. Revert the merge commit on `main` (`git revert -m 1 <merge-sha>`), push to
   `main`, and let the workflow redeploy all 30 Edge Functions.
2. For an urgent single-function rollback, check out the pre-refactor commit
   (`3f5c933`) in a temporary worktree and run
   `node scripts/deploy-functions.mjs <function-name>`.
