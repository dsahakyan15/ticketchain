# R06 organizer audit

Written before implementation. Existing shared palette, type and shell retained.
Dashboard asks how events sell; creation asks whether an event is ready; management isolates one task per tab. Real event capacity is the signature visual, with shared sales charts and no invented growth.

## Interactive inventory

| Control | Mutation and consequences | States and feedback |
| --- | --- | --- |
| Create link; event and catalog links | Navigate to creation, management, participant page | Real links; role guard and ownership checks |
| Basics fields: title, description, tone, type, city, venue, start/end | Local draft until publish/save | Required fields; future creation date; end after start; inline errors |
| Seated/GA, add/remove group, group name/rows/seats/supply/price/resale minimum | Draft inventory; seated supply = rows × seats; last group retained | Positive integers, final price ≥1,100 AMD, resale minimum 1,100 to final +10,000 |
| Sales now/scheduled, ticket limit, souvenir discount | Draft sale settings | Sales no later than start, limit 1–4, discount 0–90% |
| Continue/Back | Validates stage; retains draft | Basics → inventory → sales → final participant preview; meaningful crossfade and progress |
| Publish | Event appears immediately in catalog and organizer dashboard | Busy guard; toast; navigate to management; errors preserve draft |
| Management tabs | Sales / edit / promos / controllers / danger zone | Shared keyboard tabs; local task panels |
| Save | Catalog, event and ticket identity update via subscriptions | After first sale only title, description, tone; visible locked fields and one-line reason; toast |
| Create promo: code/discount/limit | Checkout accepts code until usage limit reached | Duplicate field error; used/limit and exhausted state; toast |
| Controller email + assign/unassign | Grants/removes scanner access immediately | Existing controller-role requirement, email validation, busy guard, inline error and toast |
| Cancel + ConfirmDialog | Exact current-owner refund total/count; refunds balances, invalidates tickets, closes listings/holds/passes | Cancel initial focus; promise rejection retry; persistent cancelled state and toast |
| Retry | Re-runs query | Labeled skeleton initially; subscribed updates retain existing data |

## State checklist

- [ ] No events: one phrase and create action, honest zero metrics.
- [ ] Before sales: scheduled date; on sale: sold/capacity, face-value revenue, payouts, chart.
- [ ] First sale: locked fields visible, safe update patch.
- [ ] Started: running state, cancellation unavailable; ended: retained and payout derived from store.
- [ ] Cancelled: refund result, mutation forms unavailable.
- [ ] Loading skeleton; query Retry; inline mutation errors; success toasts.
- [ ] No rights: ownership verified before sensitive reads, shared route/session guard.
- [ ] Cross-tab refresh through useQuery/store.subscribe.
- [ ] Both themes at 360/390/768/1280/1440, no page overflow, mobile sticky action.
- [ ] Today event → Aram purchase → locks → cancellation and refund/ticket invalidation.
- [ ] npm install, typecheck, test, build.

## Verification

Pending.
