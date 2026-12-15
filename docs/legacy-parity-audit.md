# CamFlea legacy behavior audit

This is the full-scale behavior inventory completed against the read-only `camflea-new` reference on December 15, 2026. The rebuild keeps the reference brand and user journeys, but routes all sensitive actions through the current authenticated API and RLS boundaries.

## Page and behavior matrix

| Legacy surface | Reference behaviors found | Rebuild status |
| --- | --- | --- |
| `index.html`, `main.html`, `recentt.html` | Landing catalog, category chips, search, condition/price/school/item-type filters, saved filters, recent searches, pagination, quick item views, meet-up filtering, notifications/conversation/transaction panels | Implemented across `/`, `/browse`, `/listing/$listingId`, `/messages`, `/notifications`, and `/transactions`. Recent searches and browse filters are capped and persisted locally; no private activity is sent to storage. |
| `Detailed_post.html`, `recent.html` | Multi-media carousel, item status, seller profile/rating, report, purchase/cart, reserved-item “Notify Me” flow, lightbox | Implemented with signed media URLs, accessible thumbnails/zoom, secure report evidence, seller reviews, cart workflow, and the new authorized listing-watch flow. Reserved/sold visibility remains RLS-authorized. |
| `post_item.html`, `edit_item.html` | Create/edit/remove posts, price modes, five media slots, previews, status labels | Implemented for five JPEG/PNG/WebP images, fixed/range/discuss-price modes, owner-only editing/removal, and server-owned media rows. Legacy video uploads are not enabled until content sniffing/quarantine is available; imported authorized video paths render safely with controls. |
| `message_page.html` | Realtime conversations, multiple attachments, image/video rendering, previews, zoom, message status, listing context | Implemented with realtime refresh, up to five server-validated image attachments, cleanup on failed sends, lightbox, listing context, and safe imported video playback. The reference’s public-bucket video upload behavior is intentionally not copied. |
| `myconversation.html` | Conversation grouping, unread preview, client-side hide confirmation | Implemented with per-user local hide/restore state. Hiding never deletes server messages and a new server message can be restored from the hidden section. |
| `transaction.html` | Cart, currently buying, purchased/sold sections, transitions, cancellation, realtime refresh, detail links | Implemented as `/transactions` with cart/active/completed sections, guarded transition RPCs, price snapshots, feedback, and realtime bootstrap refresh. |
| `notification.html` | Unread/read state, mark all read, message/item navigation, sender context, realtime updates, notification sound | Implemented with server-authorized read actions, unread count, realtime refresh, and deep links to listing/messages. The legacy autoplay sound is not enabled because browser autoplay and notification-consent behavior were not defined. |
| `ViewProfile.html`, `View_other.html`, `user/viewprofile/*` | Profile editing, bio, profile photo, school/program/year, available/reserved/sold buckets, seller feedback, item detail modal, message/report controls | Implemented with secure profile editing, signed profile images, status buckets where RLS authorizes them, seller reviews, listing detail/report controls, and messaging. Reserved/sold items are not exposed to arbitrary visitors as in the legacy page. |
| `auth.html`, `Login_page.html`, `SignUp_page.html`, `forgot_password.html`, `Reset_password.html`, `MFA.html`, `emailotp.html` | Campus signup/login, confirmation/recovery, terms/privacy/rules, MFA, email OTP | Implemented with Supabase confirmation/recovery, optional server-generated email MFA codes, agreement dialogs, and public `/terms`, `/privacy`, and `/rules` pages. Verification codes are generated, stored as hashes, rate-limited, and delivered by the configured transactional email provider; no browser-generated OTP is used. |
| `admin/html/*` | Staff dashboard, user search/filter, warn/restrict/ban/unban, item pin/verify/remove, transaction monitoring, report resolution/evidence, PDF export, debug panel | Staff dashboard, moderation actions, inventory flags/removal, transaction filters, report review/evidence, and paginated queues are implemented under `/admin/*`. PDF export and the legacy debug panel are not product behavior and remain excluded. |
| `privacypolicy.html`, `terms.html`, `rules.html` | Public policy/rules reading from settings and signup | Implemented as public routes and signup dialogs. The text still needs owner/legal review before production. |

## Security decisions made during parity work

- Legacy direct browser table writes, client-controlled sender IDs, client-generated OTPs, public message buckets, and public report evidence were not copied.
- Reachable sell, moderation, and report-queue UI actions now call authenticated domain Edge Functions through `camflea-api`; role checks and state changes remain server-side. The old server-helper modules are retained only for existing input/authorization compatibility tests and are no longer imported by those UI paths.
- Listing and message media use allowlisted MIME types, size limits, private buckets, signed URLs, owner/participant RLS, and server-side image signature checks for new message uploads.
- Reserved/sold profile and listing data is returned only when the authenticated RLS policy authorizes the viewer. This intentionally differs from the legacy public profile implementation.
- Recent searches, filter state, and hidden conversations are non-sensitive browser preferences. They are capped, namespaced where account identity is available, and do not grant access to server data.

## Remaining product decisions

- Decide whether CamFlea needs a reviewed/quarantined video pipeline. If yes, add server-side media inspection and a dedicated private bucket before enabling video uploads.
- Review the policy/rules text and school eligibility requirements with the owner; the displayed dates and contact address came from the reference and are not deployment verification.
- Add a separate-account hosted smoke test for reports, MFA, listing-watch notifications, media permissions, and restricted/banned accounts. Deno is not installed in this workspace, so Edge Function tests still require CI or a Supabase-enabled environment.
