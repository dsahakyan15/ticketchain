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

- [x] Catalog chips, URL search, chronological results and explicit past archive.
- [x] Skeleton / empty / retry states on all pages.
- [x] Event sales-not-open / sold-out / past / cancelled states; no purchase action.
- [x] Distinct seat symbols and tokens, animated selection, bounded zoom and internal scroll.
- [x] GA selection and ticket limits; count + final total + Continue in StickyActionBar.
- [x] Guest and PROFILE_REQUIRED routing; no fee or percentage disclosure.
- [x] Checkout progress, final price / discount only, single discount, animated payment and toasts.
- [x] Hold release / expiry and subscription updates across tabs/accounts.
- [x] Browser matrix: 360 / 390 / 768 / 1280 / 1440, dark and light, all three pages.
- [x] npm install / typecheck / test / build.

## Verification evidence

- npm install: passed, 0 vulnerabilities.
- npm run typecheck: passed.
- npm test: 53 tests passed in 6 files. Two R03 regressions cover participant price privacy and seat availability/limit semantics.
- npm run build: passed; existing large-chunk warning remains (557.67 kB / 185.48 kB gzip).
- Production Chrome matrix: catalog, seated event and active checkout at 360, 390, 768, 1280 and 1440 CSS pixels, dark and light: 30/30 without horizontal page overflow. Screenshots reviewed as per-page contact sheets, with full-size phone/desktop review.
- Final production probe/judge pass (the taste inspector libraries): 0 FAIL across the same 30 cases, no runtime exceptions. Warnings: the generic page-title meter expects larger marketing headings, while these pages use the required shared 24/28px app title; checkout intentionally occupies a focused form column rather than filling the canvas. Source lint: 0 FAIL, three clock/date zero-padding warnings retained.
- Two tabs with independent Aram and Lilit sessions: selection changes count/price, Continue creates a hold visible as held in the other tab without reloading, successful payment changes it to sold there.
- Production walkthrough: Aram buys VIP row 3, seat 12 for 17,000 AMD; animated success and ticket link appear.
- Failure walkthrough: new zero-balance participant receives the insufficient-funds reason; hold is Released and balance stays zero. Leaving checkout separately releases an unpaid hold.
- Promo/discount walkthrough: Lilit receives the souvenir discount automatically; an invalid promo blocks payment; removing it restores the souvenir discount. Last-minute warning and expiry message verified with a browser-local clock offset.
- Past archive shows the one past event; default catalog excludes it. Scheduled-sales event has the start date and no purchase action. Reduced-motion emulation leaves no running animations after selection.
- At 360px, both map axes scroll internally; zoom produces 55px seats at 125% without widening the document. Stage stays visible outside the scrolling canvas.
- Sold-out/cancelled branches use the domain lifecycle and availability data; unlike the scenarios above, they were not separately manufactured for a browser walkthrough. Loading/empty/error states and PROFILE_REQUIRED routing are implemented; profile completion belongs to R02 and remains a placeholder on this base.
- Wallet confirmation was exercised with the app's demo signing path. External wallet provider signing was not available in the isolated Chrome profile.

## Visual critique

ROUND 1

Seen in one second: upcoming Armenian events, then a hall with a persistent final-price action.
Idea (one sentence): let the seats, the date and the amount answer the purchase question.
Live thing: availability changes between accounts; selection changes the amount; remaining hold time decreases.
Layout words by section: catalog=dated event objects / event=hall with quiet details / checkout=open form and bottom action.
Scores: design 7 · usability 7.5 · creativity 7 · content 8 → overall 7.3.
Caps applied: app-screen rules; no photography was requested or substituted.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. event-dark-360: the stage label was centered beyond the phone viewport; moved the stage outside the scrolling canvas.
2. checkout-dark-360: Apply wrapped to two lines; reserved its width and let the promo input shrink.
3. event-dark-1440: availability refresh could resurrect a previous local selection; prune unavailable seats from selection state.

ROUND 2

Seen in one second: a contained live hall and a clear amount beside Continue.
Idea (one sentence): the hall carries identity while the shared shell and purchase form stay quiet.
Live thing: animated seat check, bounded zoom, hold countdown, signing spinner and drawn payment result.
Layout words by section: catalog=chips and dated rows / event=scrollable hall and summary / checkout=hold progress and final amount.
Scores: design 7.5 · usability 8 · creativity 7 · content 8 → overall 7.6.
Caps applied: established app-screen composition, no marketing photography floor.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. catalog-light-1440: long titles and venue names make event rows taller; retained readable full names rather than clipping identity.
2. event-light-360: the whole hall cannot fit at 44px touch targets; internal scrolling and zoom preserve the targets and page width.
3. checkout-light-1440: a focused checkout leaves open canvas; retained one form column to keep price and payment action together.

## Ownership and integration

Only R03-owned catalog files and SeatMap files changed. No store, domain, shared UI, shell, dependency or other page changes. SeatMap and its scoped CSS are the area-specific composition absent from the shared primitive kit; all controls use shared Button and all colors come from shared tokens. The shell's obsolete legacy-catalog search selector is now inert and was left with its owner.

No external pictures, clips, or generated assets were used. Seed events/demo accounts remain demonstration content.
