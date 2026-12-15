# Remaining parity with camflea-new

This document records the gaps and open checks identified while comparing the rebuild with `../camflea-new` on December 15, 2026. It is a working inventory, not a complete audit of every reference screen or edge case. The reference remains read-only.

## Completed parity work

### Report attachments

The report form now accepts up to five JPEG, PNG, or WebP files at 5 MB each. `reports-submit` accepts JSON or multipart requests, verifies the listing seller and reporter relationship server-side, sniffs image signatures, uploads to the private `report-photo` bucket, and removes partial uploads if report creation fails. Staff can request short-lived signed evidence URLs through the staff-authorized `report-evidence` function. Reporters and staff retain storage access through RLS; arbitrary users do not.

The frontend exposes the evidence picker in the listing report dialog and renders evidence in the staff report queue. The flow still needs hosted, separate-account verification after deployment.

Reference: `camflea-new/public/report.html`. Rebuild: `camflea-supabase/functions/reports-submit/handler.ts` and `camflea-supabase/migrations/20261215090000_legacy_marketplace_fields.sql`.

### Multi-factor authentication

The rebuild now supports optional TOTP authenticator enrollment from the authenticated profile, QR/setup-key provisioning, verification, removal, and a six-digit challenge during sign-in when Supabase reports that the account requires AAL2. Password recovery remains available, and existing accounts are not forced into MFA until an explicit rollout and recovery policy is approved.

Enrollment, challenge, and factor-management calls use the Supabase Auth client; marketplace role decisions remain server-authorized through the existing role redirect and Edge Functions. Hosted sign-in and lost-device recovery still require a separate-account check before enabling a mandatory MFA policy.

Reference: `camflea-new/public/MFA.html` and `camflea-new/public/SignUp_page.html`.

## Partial behavior and decisions to review

- **Help chat.** The reference sends questions to a Groq-backed assistant with PDF content. The rebuild uses a fixed guide, with optional Groq topic matching when `GROQ_API_KEY` is configured. Compare coverage and decide whether free-form answers are needed. The guide should be checked against actual product behavior.
- **Search.** The rebuild includes related terms and limited typo matching. Compare ranking, filters, and saved search behavior with the reference, including its persisted filters.
- **Media.** The new message composer accepts one image up to 5 MB. Listing uploads accept up to five JPEG, PNG, or WebP images. The reference contains video handling and supports attachment flows that need a complete comparison. Imported attachments and new uploads should be checked in both directions of a conversation.
- **Seller feedback.** Buyers can submit a rating after a completed transaction, and recent reviews appear on public student profiles. Compare the reference's review presentation and buyer identity display. The current implementation shows up to 50 recent reviews without buyer names and calculates the displayed average from those reviews.
- **Listing management.** Sellers can edit or remove available listings. Reserved and completed listings are excluded from the edit flow. Compare the reference's behavior for sold items, reposting, and changes during an active transaction.
- **Signup and agreements.** The rebuild accepts the existing Columban email format and nine-digit Gordon College addresses. It displays agreement text copied from the reference and requires confirmation. The owner should review the text and campus eligibility rules, including whether the reference's dated privacy claims match the deployed services.
- **Appearance and navigation.** Dark mode was added, but all routes, dialogs, and responsive layouts still need visual and keyboard checks. A save-listing control exists in a legacy component without a working saved-items flow. Verify whether that control corresponds to a reference feature before implementing it.

## Deployment and verification

The current changes are local. Apply and verify the new migrations and deploy the new or changed Edge Functions to the intended Supabase project before testing hosted behavior. Configure the authentication redirect URL for password recovery and, if optional AI matching is desired, the Groq secret. Do not change the hosted project reference in `camflea-supabase/config.toml`.

The frontend suite passed 165 tests before the final profile-image changes. The current local changes add report-evidence and optional TOTP flows; run the frontend suite, type check, production build, and deployed Edge Function checks again before release. Deno is not installed in the current shell, so local `deno check` cannot be used here. The new migrations were exercised against a temporary database with a simplified schema, which does not replace testing against the full Supabase stack.

Run end-to-end checks with separate buyer, seller, and staff accounts after deployment. Cover signup and recovery, photo uploads, listing management, messages, transaction transitions, feedback, reports, notifications, staff authorization, and restricted accounts. Include browser, mobile, keyboard, and screen-reader checks. Record any further differences here before calling the rebuild a full clone.
