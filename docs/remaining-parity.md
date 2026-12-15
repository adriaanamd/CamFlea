# Remaining parity with camflea-new

This document records the gaps and open checks identified while comparing the rebuild with `../camflea-new` on December 15, 2026. It is a working inventory, not a complete audit of every reference screen or edge case. The reference remains read-only.

## Confirmed gaps

### Report attachments

The reference report form uploads evidence to `report-photo`. The rebuild submits a reason and identifies the listing and reported user, but does not offer attachment upload. Imported report attachments have a database field and a storage read policy, but those do not provide a submission flow.

To complete the flow, provide a way to select evidence, upload it through an Edge Function, associate it with the report, and let authorized staff review it. Validate file types and sizes, restrict access to the reporter and authorized staff, and test failed uploads and unauthorized access.

Reference: `camflea-new/public/report.html`. Rebuild: `camflea-supabase/functions/reports-submit/handler.ts` and `camflea-supabase/migrations/20261215090000_legacy_marketplace_fields.sql`.

### Multi-factor authentication

The reference contains an MFA screen and signup references to verification. The rebuild does not expose an enrollment or verification flow. The reference screen includes simulated delivery actions, so the actual authentication behavior and intended supported factors need investigation before choosing an implementation.

Implement and test real enrollment, challenge, recovery, and sign-in handling using supported Supabase authentication capabilities. Keep access decisions server-authorized. Confirm the desired rollout and recovery process before requiring MFA for existing users.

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

The frontend suite passed 165 tests before the final profile-image changes. After those changes, 18 targeted tests, the frontend type check, and the production build passed. The Edge Functions checked successfully. The new migrations were exercised against a temporary database with a simplified schema, which does not replace testing against the full Supabase stack.

Run end-to-end checks with separate buyer, seller, and staff accounts after deployment. Cover signup and recovery, photo uploads, listing management, messages, transaction transitions, feedback, reports, notifications, staff authorization, and restricted accounts. Include browser, mobile, keyboard, and screen-reader checks. Record any further differences here before calling the rebuild a full clone.
