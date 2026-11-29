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

- [x] No events: one phrase and create action, honest zero metrics.
- [x] Before sales: scheduled date; on sale: sold/capacity, face-value revenue, payouts, chart.
- [x] First sale: locked fields visible, safe update patch.
- [x] Started: running state, cancellation unavailable; ended: retained and payout derived from store.
- [x] Cancelled: refund result, mutation forms unavailable.
- [x] Loading skeleton; query Retry; inline mutation errors; success toasts.
- [x] No rights: ownership verified before sensitive reads, shared route/session guard.
- [x] Cross-tab refresh through useQuery/store.subscribe.
- [x] Both themes at 360/390/768/1280/1440, no page overflow, mobile sticky action.
- [x] Today event → Aram purchase → locks → cancellation and refund/ticket invalidation.
- [x] npm install, typecheck, test, build.

## Verification

- `npm install`: pass, 0 vulnerabilities. `npm run typecheck`: pass. `npm test`: 52 tests across 6 files pass. `npm run build`: pass.
- Production Chrome at 360, 390, 768, 1280 and 1440px, both themes: 70 dashboard/creation/management-tab checks, plus 40 checks covering all four creation steps. No horizontal page overflow; no browser runtime exceptions. Screenshots reviewed in viewport contact sheets and individual phone/edit/confirmation captures.
- Taste source lint: 0 FAIL / 0 WARN. Browser probe and app-rule checks: 0 findings for creation stages and the dashboard across both themes/all five widths; page-rule findings after the documented app exemptions: 0 across the 70-page matrix. Reduced motion: 0 active animations after changing a stage.
- UI scenario: published a GA event for today, created promo R06, assigned and unassigned Gor, signed in as Aram, bought one 5,000 AMD ticket through catalog and checkout, returned as organizer and verified every numeric input was disabled after first sale. Confirmation showed 1 ticket / 5,000 AMD and initially focused Cancel. Cancellation changed the event state immediately; Aram's balance returned from 41,800 to 46,800 AMD and his ticket showed the cancelled event.
- State fixtures covered a new organizer with no events, scheduled sales, started and ended events, cancellation, and missing-event Retry. Ownership is checked before private queries. Existing `useQuery` subscriptions drive updates; cross-tab transport is the shared store's existing tested contract, not separately reimplemented here.
- Local browser scripts/screenshots are under ignored `.scratch/r06*`. The shared preview accepted navigation but screenshot calls timed out twice; the browser matrix used the skill's local Chrome CDP driver instead.

## Shared changes

Only `web/src/store/types.ts` and `web/src/store/local/events.ts` changed outside the assigned pages. Added organizer-only `eventRefundSummary(id)` because transaction history cannot recover historical/resold tickets' current-owner payments. Cancellation now creates an in-app refund notice per affected ticket (no stale QR link). The page-owned regression test checks ownership, refunded-ticket exclusion, current paid amounts, exact credited balances, notices and zero remaining refunds after cancellation. No UI, shell, chart, domain, dependency or lockfile changes.

## Visual critique

Direction retained from R01b: true-black-flat, with existing light theme and typography; no palette redraw or external imagery. The event-capacity strip is the product-specific element. Seen in one second: event sales and the next organizer action. Layout: flat metrics → compact daily sales → event objects; creation uses one task per stage; management uses one task per tab. Scores: design 7, usability 8, content 8. Main limitations: the edit tab is intentionally long because locked inventory remains visible; native datetime controls follow the browser's visual date conventions, with explicit Yerevan time and Armenian date summaries. Fixed issues from visual review: repeated fractional integer chart labels, missing scheduled-sale dates, and locale fallback producing Russian month names. No third-party photographs or artwork were added.

## Integration issues

- The base R03 checkout still exposes fee/platform breakdowns to participants. Organizer previews show only the participant's final amount; checkout files were left to their owner.
- Vite retains the existing >500 kB JavaScript chunk warning (557.18 kB / 186.42 kB gzip). No R06 blocker remains.
