# R08 admin interaction and state checklist

Scope: `/admin`, `/admin/kyc`, `/admin/users`. Data comes exclusively from Store; `useQuery` subscribes to changes, including other tabs. Protected routes own access denial and session loss.

## Screen decisions

Revenue asks: what did TicketChain earn in this period? Largest figure is total AMD revenue; its three sources reconcile with the chart. KYC asks: which organizer needs review next? Users asks: who has access, and can it safely change? Keep shared palette/type and shell, flat ledger composition, actual Armenian identities, and the primary/resale/service-fee split as the product signature. No invented metrics or data.

## Interactive inventory (implementation checklist)

- [ ] Admin navigation changes route; pending KYC badge subscribes and decreases after review. No badge on ordinary lists.
- [ ] Revenue period selects today / 7 days / 30 days / all in Yerevan time. Changes totals, source chart and journal together. Journal status/type filters affect rows only. Reset restores all journal rows in the chosen period.
- [ ] Transaction detail opens identity, timestamp, event, amount, signature and failure reason; close/Escape restores focus. Mobile journal is a list; desktop is a table.
- [ ] KYC status filter changes queue; oldest pending first. Review opens full organization, tax ID, applicant, contact, description and document names. Closing makes no changes.
- [ ] Approve grants organizer, updates profile/navigation/queue/badge and sends approval mail via Store; success toast. Busy blocks duplicate submit/dismissal.
- [ ] Reject requires trimmed reason, updates status/reason in profile/queue and should send rejection mail. Failure remains beside action; success toast. Store currently sends approval mail only: inspect and report this shared-store gap.
- [ ] User search matches name/email/ID/wallet/role; clear restores list. Wallet disclosure reveals full address. Ticket count and login method remain visible.
- [ ] Grant organizer/controller/admin calls `setRole`; subscribed lists and target navigation update immediately, success toast. No grant for service accounts.
- [ ] Revoke opens ConfirmDialog before mutation. Admin loses administration; controller is unassigned from ALL events and loses scanner access; organizer's uncompleted events are hidden and active holds released. Cancel makes no changes. Confirm pending blocks dismissal, errors remain retryable; success toast.
- [ ] Participant cannot be removed. Respect `lockedRoles`; disabled control has one-line reason. Self admin, last admin, configured env admin and organizer with uncompleted sold events remain protected. Configuration is read only to explain env lock; Store remains authority. Concurrent lock changes are safely rejected by Store.

## State inventory

- [ ] Loading: labeled skeletons; no false zeros or enabled mutations before data arrives.
- [ ] Empty: no pending KYC, no matching users, no journal matches and zero revenue each have a short honest message; filters remain usable.
- [ ] Error: query error with retry; mutation errors beside action/dialog; preserve input for retry.
- [ ] Success: toasts plus subscribed source of truth, no reload required.
- [ ] No rights: protected route and hidden shell links; no inaccessible page actions.
- [ ] Responsive: all three routes at 360, 390, 768, 1280, 1440 in dark/light; no horizontal page overflow; KYC primary action in StickyActionBar on mobile. Keyboard focus, confirmation cancel focus, Escape, reduced motion.

## Verification log

Pending implementation and validation.
