# Public Student Profile Design

**Status:** Approved for implementation
**Date:** 2026-12-05

## Purpose

Let a signed-in CamFlea student open a seller's profile from a listing, understand the public student details the seller has provided, browse their available listings, and start a conversation.

## Product scope

- Add a visitor route at `/students/$studentId`.
- Link seller identity from listing cards and listing detail to the visitor route. A student's own profile continues to use `/profile`.
- Show the profile photo, name, school, program, year level, and bio. Omit email and internal moderation fields.
- Show the student's available listings, newest first, with the existing listing-card behavior and links to listing detail.
- Provide a message action for another student using the existing `messages-send` API. Do not show the action on one's own profile.
- Keep signed-out, loading, unavailable, and request-failure states clear and accessible. Signed-out visitors get a link to `/auth`.
- Do not add seller ratings, feedback, sold-item history, profile editing, or a new report flow in this feature.

## Data and access

Add a `profiles-public-get` Supabase Edge Function. It requires an authenticated caller and reads through the request-scoped Supabase client so existing RLS remains authoritative. It accepts a single student UUID, validates it, and returns a stable profile-and-listings response.

The profile query uses an explicit allowlist: `user_id`, `first_name`, `last_name`, `school`, `program`, `year_level`, `profile_image`, and `bio`. The endpoint never returns `email`, `is_banned`, or account-status data. The listings query returns only rows for that student with `status = 'available'`, ordered newest first. No schema change is required.

Expose the endpoint through `camfleaApi` and have route components call it through `camfleaApi`/`invokeFunction`; no React component performs database, storage, or RPC queries. The message action reuses the existing API operation and forwards the caller's JWT.

## Interface direction

Use an organic, editorial profile treatment within the existing CamFlea green palette and logo system. Retain the app's Fraunces display face, Epilogue body face, subtle grain, and rounded surfaces. The profile identity panel is the visual anchor; available listings sit in a compact responsive grid beneath it. The page should reuse existing listing cards rather than introduce a second card language.

Use real profile fields only. Omit empty optional fields and show a plain empty state when the student has no available listings. Do not invent rating counts, member statistics, or profile copy.

## Behavior and failure handling

- The API returns no profile when the requested UUID does not resolve to a visible student profile; the route renders an unavailable state.
- An authentication failure renders a sign-in prompt with a link to `/auth`.
- Other request failures render a retry action.
- The profile and listing queries are bounded to the requested student. Profile/listing content is rendered as text and uses the existing image URL resolution behavior for listing photos.
- Message submission requires a non-empty body, is disabled while sending, and reports success or failure accessibly.

## Verification

- Add focused tests for UUID validation, authenticated access, the profile field projection, and available-listing filtering/order.
- Add route/component tests for loading, signed-out, unavailable, error, profile rendering, empty listings, and the message action.
- Run the frontend test, lint, and build scripts. The current GitHub Actions workflow deploys Edge Functions on pushes to `main`; remote deployment is not part of local verification.

## Acceptance criteria

1. A signed-in student can open another seller's profile from listing identity.
2. The profile shows only the approved profile fields and the seller's available listings.
3. The endpoint rejects signed-out callers and does not return account email or moderation data.
4. A student can message another student from the visitor profile; a student cannot message themselves through this action.
5. Signed-out, loading, missing-profile, failed-request, and no-listings states are usable on mobile and desktop.
6. Existing self-profile editing and listing behavior remain intact.
