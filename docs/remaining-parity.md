# Remaining parity with camflea-new

This document records the gaps and open checks identified while comparing the rebuild with `../camflea-new` on December 15, 2026. The detailed page-by-page inventory is in [legacy-parity-audit.md](./legacy-parity-audit.md). The reference remains read-only.

## Completed parity work

### UI/UX parity pass

The feature routes now restore the most visible interaction patterns from `camflea-new` while keeping the rebuild's secure boundaries and responsive navigation:

- The message composer supports multiline drafting, Enter-to-send, Shift+Enter, an accessible emoji popover, validated photo previews with removal controls, attachment counts, an empty-thread prompt, participant context, and unread conversation previews with activity dates.
- Listing media supports previous/next controls, thumbnail selection, image zoom, keyboard arrow navigation, and an accessible position indicator. Browse cards expose the server-authorized add-to-cart action, and owned listings show photos, prices, conditions, meet-up places, status, and detail links.
- Notifications show sender context when authorized, read/unread state, avatar fallback, and deep-link behavior. Responsive cards and controls preserve keyboard focus states and remain usable on the mobile layout.
- Signed-in students receive the legacy department palette from their authenticated profile program: CCS orange, CBA yellow, CEAS blue, CAHS red, and CHTM pink. The default CamFlea green remains the fallback, and dark-mode variants preserve contrast.
- The visual system remains anchored in CamFlea's green palette, Fraunces/Epilogue type pairing, warm rounded surfaces, real Lucide icons, and content-driven empty/loading/error states. Legacy autoplay notification audio, unsafe public video uploads, and nonfunctional saved-item controls remain intentionally excluded.

### Report attachments

The report form now accepts up to five JPEG, PNG, or WebP files at 5 MB each. `reports-submit` accepts JSON or multipart requests, verifies the listing seller and reporter relationship server-side, sniffs image signatures, uploads to the private `report-photo` bucket, and removes partial uploads if report creation fails. Staff can request short-lived signed evidence URLs through the staff-authorized `report-evidence` function. Reporters and staff retain storage access through RLS; arbitrary users do not.

The frontend exposes the evidence picker in the listing report dialog and renders evidence in the staff report queue. The flow still needs hosted, separate-account verification after deployment.

Reference: `camflea-new/public/report.html`. Rebuild: `camflea-backend/supabase/functions/reports-submit/handler.ts` and `camflea-backend/supabase/migrations/20261215090000_legacy_marketplace_fields.sql`.

### Multi-factor authentication

The rebuild now supports optional email MFA from the authenticated profile. When enabled, the server generates a six-digit code, sends it to the confirmed school email, expires it after ten minutes, limits failed attempts, and issues a short-lived verification token after success. Password recovery remains available. The rollout migration disables any prior test enrollment for accounts that already existed when MFA launched, so those users are grandfathered unless they explicitly enable it again.

Challenge creation and verification use domain-scoped Supabase Edge Functions backed by private RPCs. Protected marketplace Edge Functions validate the resulting server-issued token before forwarding requests to RLS. Supabase Auth uses the configured Gmail SMTP account for its emails, while the custom MFA sender uses the same Gmail account through Nodemailer and the CamFlea-branded template in `camflea-backend/supabase/functions/_shared/mfa-email.ts`.

Reference: `camflea-new/public/MFA.html` and `camflea-new/public/SignUp_page.html`.

### Browse and conversation parity

The rebuild now retains recent searches and browse filters locally, supports price-range overlap, school and item-type filters, and uses a 15-item show-more flow. Messages support up to five server-validated image attachments, image lightboxing, conversation hide/restore, and safe rendering of authorized imported video attachments. Listing details include image zoom and authorized video rendering. The reserved-item availability watcher is backed by a private table, RLS, RPCs, and notification trigger rather than client-side notification inserts.

Reference: `camflea-new/public/recentt.html`, `message_page.html`, `myconversation.html`, and `Detailed_post.html`.

### Public policy pages and status buckets

The rebuild exposes `/terms`, `/privacy`, and `/rules`, reusing the agreement copy shown during signup. Owner/authorized profile viewers receive available/reserved/sold listing buckets; arbitrary profile visitors receive only what RLS permits. The legacy public exposure of reserved/sold items is intentionally not reproduced.

## Partial behavior and decisions to review

- **Help chat.** The reference sends questions to a Groq-backed assistant with PDF content. The rebuild uses a fixed guide, with optional Groq topic matching when `GROQ_API_KEY` is configured. Compare coverage and decide whether free-form answers are needed. The guide should be checked against actual product behavior.
- **Search.** Search ranking remains a rebuild-specific related-term/typo matcher rather than the reference Fuse.js scorer. The user-visible filter and saved-search behavior is now covered; compare ranking only if exact ordering is a product requirement.
- **Media.** New listing uploads and message attachments accept up to five JPEG, PNG, or WebP images. Authorized imported video paths render with controls, but video uploads remain disabled until a server-side inspection/quarantine pipeline is approved.
- **Seller feedback.** Buyers can submit a rating after a completed transaction, and recent reviews appear on public student profiles. Compare the reference's review presentation and buyer identity display. The current implementation shows up to 50 recent reviews without buyer names and calculates the displayed average from those reviews.
- **Listing management.** Sellers can edit or remove available listings. Reserved and completed listings are excluded from the edit flow. Compare the reference's behavior for sold items, reposting, and changes during an active transaction.
- **Signup and agreements.** The rebuild accepts the existing Columban email format and nine-digit Gordon College addresses. It displays agreement text copied from the reference, requires confirmation, and provides public policy routes. The owner should review the text and campus eligibility rules, including whether the reference's dated privacy claims match the deployed services. The reference client-generated OTP flow remains intentionally excluded.
- **Appearance and navigation.** Dark mode was added, but all routes, dialogs, and responsive layouts still need visual and keyboard checks. A save-listing control exists in a legacy component without a working saved-items flow. Verify whether that control corresponds to a reference feature before implementing it.

## Deployment and verification

The current changes are local. Apply and verify the new migrations and deploy the new or changed Edge Functions to the intended Supabase project before testing hosted behavior. Configure the authentication redirect URL for password recovery and, if optional AI matching is desired, the Groq secret. Do not change the hosted project reference in `camflea-backend/supabase/config.toml`.

The frontend suite passed 167 tests after the parity additions. Run the frontend suite, type check, production build, and deployed Edge Function checks again before release. Deno is not installed in the current shell, so local `deno check` cannot be used here. The new migrations were exercised against a temporary database with a simplified schema, which does not replace testing against the full Supabase stack.

Run end-to-end checks with separate buyer, seller, and staff accounts after deployment. Cover signup and recovery, photo uploads, listing management, messages, transaction transitions, feedback, reports, notifications, staff authorization, and restricted accounts. Include browser, mobile, keyboard, and screen-reader checks. Record any further differences here before calling the rebuild a full clone.
