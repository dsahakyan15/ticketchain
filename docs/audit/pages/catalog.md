# R03 — Catalog, event and checkout interaction audit

Base: redesign / 3676676. Direction: existing true-black-flat (32939241) and accent-ladder (766740374), shared Inter/Armenian stack. Signature: the live hall, with selection and the final price together.

## Interactive elements and consequences

| Element | Changes and connected consequences | States / feedback |
| --- | --- | --- |
| Shell search | `q` URL parameter; catalog results and count | One search only; empty result has reset |
| City / type chips | URL filter; results and count | Selected state, keyboard buttons, clear filters |
| Period chips / past toggle | Store EventFilter period/status; chronological results | Past hidden by default; explicit past archive |
| Event link | Opens event identity, availability and final prices | Cancelled/past/not-open/sold-out remain readable |
| Retry | Refetches failed query | Inline reason, no mutation |
| Seat | Toggles local selection; count and final total | Free / sold × / held … / mine ◆ / selected ✓; limit prevents extra selection; live inventory removes unavailable selections |
| Map zoom ± | Changes seat spacing inside a scroll container | Bounds prevent unbounded zoom; keyboard-scroll region; page never widens |
| GA category / quantity ± | Changes selection, count and final total | Capacity and personal limit enforced |
| Continue | Creates one 10-minute hold, reduces limit, seats become held in all subscribed tabs, navigates checkout | No selection: visible zero total and instruction; guest → login return path; incomplete profile → onboarding return path; conflict → inline error and toast |
| Checkout back / navigation / close | Releases unpaid hold and restores availability in other tabs | Paid/pending transaction is settled by store; StrictMode-safe cleanup |
| Promo apply / remove | Requotes final price; replaces souvenir discount | Invalid/exhausted code inline, payment blocked; clear restores souvenir choice |
| Souvenir choice | Requotes with one discount only | Hidden when ineligible; disabled during payment |
| Pay | Fresh quote, wallet confirmation, store payment | Signing → pending → animated success/fail; repeated submit blocked |
| Successful payment | Store updates balance, ticket, email, sold seat, organizer stats, admin revenue/log and promo/souvenir use | Final price and ticket link; toast; subscribers update without reload |
| Failed payment | Store releases hold; balance unchanged | Animated failure, reason, new-selection link; toast |
| Hold expiry | Releases hold, returns to event | ProgressBar and numeric timer; last minute warning; expiry explanation |
| Ticket / inbox links | Open purchased tickets / email | Only offered after success |

## Implementation checklist

- [ ] Catalog chips, URL search, chronological results and explicit past archive.
- [ ] Skeleton / empty / retry states on all pages.
- [ ] Event sales-not-open / sold-out / past / cancelled states; no purchase action.
- [ ] Distinct seat symbols and tokens, animated selection, bounded zoom and internal scroll.
- [ ] GA selection and ticket limits; count + final total + Continue in StickyActionBar.
- [ ] Guest and PROFILE_REQUIRED routing; no fee or percentage disclosure.
- [ ] Checkout progress, final price / discount only, single discount, animated payment and toasts.
- [ ] Hold release / expiry and subscription updates across tabs/accounts.
- [ ] Browser matrix: 360 / 390 / 768 / 1280 / 1440, dark and light, all three pages.
- [ ] npm install / typecheck / test / build.

## Verification evidence

Pending implementation and browser verification. Unchecked items are not acceptance claims.
