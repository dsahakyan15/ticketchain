# R08 admin interaction and state checklist

Scope: `/admin`, `/admin/kyc`, `/admin/users`. Data comes exclusively from Store; `useQuery` subscribes to changes, including other tabs. Protected routes own access denial and session loss.

## Screen decisions

Revenue asks: what did TicketChain earn in this period? Largest figure is total AMD revenue; its three sources reconcile with the chart. KYC asks: which organizer needs review next? Users asks: who has access, and can it safely change? Keep shared palette/type and shell, flat ledger composition, actual Armenian identities, and the primary/resale/service-fee split as the product signature. No invented metrics or data.

## Interactive inventory (implementation checklist)

- [x] Admin navigation changes route; pending KYC badge subscribes and decreases after review. No badge on ordinary lists.
- [x] Revenue period selects today / 7 days / 30 days / all in Yerevan time. Changes totals, source chart and journal together. Journal status/type filters affect rows only. Reset restores all journal rows in the chosen period.
- [x] Transaction detail opens identity, timestamp, event, amount, signature and failure reason; close/Escape restores focus. Mobile journal is a list; desktop is a table.
- [x] KYC status filter changes queue; oldest pending first. Review opens full organization, tax ID, applicant, contact, description and document names. Closing makes no changes.
- [x] Approve grants organizer, updates profile/navigation/queue/badge and sends approval mail via Store; success toast. Busy blocks duplicate submit/dismissal.
- [x] Reject requires trimmed reason, updates status/reason in profile/queue and sends rejection mail. Failure remains beside action; success toast. Added the missing rejection mail in the Store with a regression test.
- [x] User search matches name/email/ID/wallet/role; clear restores list. Wallet disclosure reveals full address. Ticket count and login method remain visible.
- [x] Grant organizer/controller/admin calls `setRole`; subscribed lists and target navigation update immediately, success toast. No grant for service accounts.
- [x] Revoke opens ConfirmDialog before mutation. Admin loses administration; controller is unassigned from ALL events and loses scanner access; organizer's uncompleted events are hidden and active holds released. Cancel makes no changes. Confirm pending blocks dismissal, errors remain retryable; success toast.
- [x] Participant cannot be removed. Respect `lockedRoles`; disabled control has one-line reason. Self admin, last admin, configured env admin and organizer with uncompleted sold events remain protected. Configuration is read only to explain env lock; Store remains authority. Concurrent lock changes are safely rejected by Store.

## State inventory

- [x] Loading: labeled skeletons; no false zeros or enabled mutations before data arrives.
- [x] Empty: no pending KYC, no matching users, no journal matches and zero revenue each have a short honest message; filters remain usable.
- [x] Error: query error with retry; mutation errors beside action/dialog; preserve input for retry.
- [x] Success: toasts plus subscribed source of truth, no reload required.
- [x] No rights: protected route and hidden shell links; no inaccessible page actions.
- [x] Responsive: all three routes at 360, 390, 768, 1280, 1440 in dark/light; no horizontal page overflow; KYC primary action in StickyActionBar on mobile. Keyboard focus, confirmation cancel focus, Escape, reduced motion.

## Verification log

- Base: `redesign` at `3676676`; implementation branch `r08-admin`.
- `npm install`: pass, 0 vulnerabilities. `npm run typecheck`: pass. `npm test`: 52 tests across 6 files pass. `npm run build`: pass; existing >500 kB bundle warning remains (559.53 kB JS, 185.91 kB gzip).
- Real headless Chrome: all three routes at 360/390/768/1280/1440 in both themes, plus KYC detail at all ten combinations. Every document width equals viewport width; no runtime exceptions. Screenshots captured and reviewed for phone and desktop compositions.
- Pointer/keyboard flows: grant controller updates row; revoke explains all-event unassignment; Cancel initially focused; Escape preserves role; confirming revokes. Protected self/last-admin and organizer-with-sales controls are disabled. Existing store tests cover env admins, organizer event hiding/hold release and controller unassignment.
- KYC: blank rejection disabled; entered reason rejects, clears queue and both badges; approval clears queue and grants organizer. New rejection-mail test checks message reason and absence of organizer role. TopUp is already stored in AMD and displays 3,900 AMD for 10 USDC. Transaction detail opens; reduced-motion dialogs have 0s animation.
- Loading/read-error/retry and failed-grant states exercised by temporary in-browser Store method overrides; search empty/clear exercised. Separate signed-in tab receives grant/revoke navigation changes through storage subscriptions.
- Taste direction: true-black-flat, seed 428111092, keeping shared palette and type. Face: TicketChain event identity and source split on the open canvas. No new dataset, images, colors, fonts, dependencies or UI components.
- Source inspector: 0 FAIL, 0 WARN. Authenticated rendered probes across all route/width/theme combinations: 0 FAIL. Warnings retained: shared 28px title is intentionally an app title; brief noun titles have PageHeader descriptions; the empty queue honestly leaves space; the users directory continues below the fold. These are operational lists, not marketing hero sections.
- Visual correction round: shortened chart dates, fractional axis labels for the zero range, compact 360px navigation, and explicitly aligned role name/state columns. Second screenshots have no overlapping chart labels or page overflow.
- Shared edits: `app/Sidebar.tsx` adds an admin-only subscribed KYC badge and replaces two pre-existing question-mark labels. `store/local/admin.ts` now mails rejection reasons; `store/local/kyc-rejection.test.ts` covers it. No role policy, domain or UI-kit changes.
- Browser preview snapshot timed out twice; switched to the skill's local Chrome CDP driver. No before-image comparison is claimed; acceptance measurements are from the final implementation.

Open issue: production bundle splitting remains outside R08. No known blocking R08 issue.
