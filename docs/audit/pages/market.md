# R05 interaction inventory

Written before implementation. All mutations use the store; subscriptions update other tabs.

| Control | Consequences | States |
| --- | --- | --- |
| Event filter / my listings | Local view and count change | Filtered empty offers reset; my listings hidden for guests |
| Select ticket / buy | Ten-minute hold; others see reserved; buyer limit consumed | Held, own listing, limit reached, onboarding, event started prevent buying; busy and inline errors |
| Confirm payment | Wallet signature, then payment; ownership, balance, email, journal, seller pending payout update | Review, signing, processing, animated success/failure, toast |
| Close checkout / Escape / backdrop / leave | Active hold released, listing available again | Signing/processing blocks dismissal; expiry or failure releases hold |
| Event / ticket / login / onboarding links | Navigate to real destinations | Own listing offers manage; guest signs in; onboarding required before purchase |
| Price field / slider | Synchronized whole AMD in allowed domain range | Range hint, invalid error; only seller proceeds after event |
| List confirmation | Listed; market visible; QR/email frozen; offline pass unavailable | Confirm consequences, busy, success toast, retryable error |
| Delist confirmation | Active; listing removed; QR/email restored | Held cannot delist; confirm, busy, toast, retryable error |
| Retry | Reload failed query | Skeleton initially; inline error; no false empty on error |

## Verification

- [x] Empty and filtered empty
- [x] Held, own, limit, onboarding
- [x] Started, cancelled, burned, refunded, active pass, not owner
- [x] Loading, errors, success, payment fail, expiry
- [x] 360/390/768/1280/1440 in both themes
- [x] Aram lists VIP 20 000; Lilit buys in another tab; Aram pending 18 600
- [x] Install, typecheck, test, build

Policy: participant final price only; seller proceeds only. No shared UI or store changes planned.

## Results — 2026-11-29

Implementation checklist complete. The state entries above describe implemented guards, including states enforced by the existing store. Verification distinguishes browser observations from store-test coverage.

- [x] Empty state and filters implemented; empty market observed in browser before creating the listing.
- [x] Held, own, limit and onboarding controls implemented. Own and held transitions exercised through the two-tab flow; limit/onboarding enforced by store and covered by existing tests.
- [x] Started, cancelled, burned, refunded, pass-active and ownership guards implemented. Active-pass message observed in browser after issueOfflinePass; lifecycle/ownership rules covered by existing tests.
- [x] Skeletons, retryable query/action errors, animated success/failure and toasts implemented. Browser exercised cancel/release, seller delisting during checkout (failure), and successful purchase. Ten-minute expiry uses store clock and the same released-hold outcome; not left running for ten minutes in browser.
- [x] Real Chrome: sell form and market at 360/390/768/1280/1440 in dark and light. All 20 combinations have zero horizontal overflow. Screenshots reviewed together across both themes. Checkout is also checked across the same matrix.
- [x] Thesis scenario: Aram bought VIP, listed through the form and ConfirmDialog at 20 000 ֏; Lilit selected and paid in a separate tab. Lilit received the ticket and one email; Aram's pending payout is 47.69230769230769 USDC internally, exactly 18 600 ֏. No browser runtime exceptions. Existing profile shows the pending amount; its redesign belongs to R02.
- [x] `npm install` passed, zero vulnerabilities. `npm run typecheck` passed. `npm test`: 51 tests in 5 files passed. `npm run build` passed.

Shared-file/store changes: none. ListTicketPanel contract is exactly `{ ticketId: string }`. The slider uses shared Input with native range semantics; its local styling lives in market.css because the kit has no dedicated slider. No new dependency or UI-kit component.

Browser tooling: preview automation repeatedly timed out (snapshots and clicks), so verification used the skill's real local Chrome/CDP driver. Production inspector: zero FAIL at all five widths. Source lint: zero FAIL; clock zero-padding warnings are intentional. Production's empty-market whitespace warning is accepted: the interface does not invent inventory to fill the page. Build retains the existing >500 kB bundle warning (557.07 kB).

Visual critique: retained the shared true-black-flat direction and its light counterpart, without changing brand tokens or shell. Question: which ticket can I buy, and what will I pay? Seller question: what will I receive after the event? The biggest block is the ticket list; one AMD price and one comparison phrase carry each row. Mobile objects stack into cards. No decorative imagery, percentages, fee columns, invented metrics or new typefaces. Rows, amounts and controls align; the empty view stays honestly empty. The first review caught the invisible countdown label (ProgressBar label is accessible only) and secondary buy-button styling; both were corrected. The surrounding legacy ticket page still contains its own lengthy copy and forms; R04 owns those sections.

Limitations: browser wallet confirmation used demo accounts; an installed external wallet extension was not available for a live signing check. The production inspector covered the guest/empty market; authenticated listing, seller form and checkout matrices ran against Vite using the same final source. No outstanding R05 implementation blocker.

