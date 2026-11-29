# R07 gate interaction and acceptance checklist

Screen question: may this guest enter? A controller uses a phone repeatedly at the door.
Keep the assigned event, inside / sold count, scan target and last verdict visible.
Data comes exclusively from store queries and subscribe; no invented totals.
The existing shell, Armenian copy, tokens and shared UI remain the design direction.

## Interactive inventory (written before implementation)

| Element | Effect and visible state |
| --- | --- |
| Assigned event picker | Switches gate, stats and log; clears pending scan/PIN and stops camera. Only assigned events appear. |
| Start camera | Requests rear camera; opens phone scan workspace. Does not mutate tickets. |
| Stop / close scanner | Releases camera tracks and returns to overview. |
| Upload QR image | Decodes image then calls verifyScan; loading blocks duplicate input; unreadable images offer retry. |
| Manual QR input + verify | Secondary sheet; submits trimmed payload through the same verification path. |
| Next scan | Clears verdict/PIN/error, releases input lock; never burns again by itself. |
| PIN digits / delete / keyboard input | Edits exactly four digits, masked; no mutation until submit. |
| Confirm PIN | submitPassPin against original PIN_REQUIRED scan; remaining attempts update; wrong third PIN blocks pass. |
| Cancel PIN sheet | Abandons current prompt without consuming an attempt. |
| Retry events / stats / log | Requeries failed section; skeleton while initially loading. |
| Toast dismiss / sheet close | Shared accessible controls; no domain mutation. |

## Required states and consequences

- [x] Loading: skeletons; errors: reason with retry; no assigned events: one phrase.
- [x] Not yet open: opening date; closed/cancelled: closed state. Input actions disabled outside window.
- [x] Camera denied/unavailable: short actionable reason; upload/manual remain usable.
- [x] GRANTED: green 600ms ResultFlash, ResultMark, persistent large reason, place/category.
  Store burns ticket, issues souvenir to owner, updates inside N/M and scan/Burn logs.
- [x] FORMAT, SIGNATURE, WINDOW, EVENT, FORBIDDEN, CLOSED, OWNER, LISTED, BURNED,
  FROZEN, PASS_REVOKED: distinct short rejection; red flash; no admission.
- [x] OTHER_DEVICE: explicit unconfirmed entry / server verification required; never green.
- [x] PIN_REQUIRED: guest name, numeric keypad, four masked digits, remaining attempts.
- [x] PIN_INVALID: red feedback, remaining attempts, retry against original scan id.
- [x] PASS_BLOCKED: zero attempts, no keypad; owner must reissue; no admission.
- [x] Sound/vibration where supported, failure does not affect verification.
- [x] Compact newest-first log; prominent subscribed inside / sold count.
- [x] Phone scan workspace covers shell; primary action in StickyActionBar; safe areas.
- [x] Both themes at 360, 390, 768, 1280, 1440; no page overflow; reduced motion.
- [x] Decode uploaded QR image generated from store.getQrPayload.
- [x] npm install, typecheck, test, build.

## Verification

Completed 2026-11-29. Implementation covers every item above. No shared UI, domain, store,
package or lockfile changes. Local scanner additions: token-based viewfinder/workspace,
PIN keypad composition and best-effort feedback helper.

### Checks and observed results

- `npm install`: pass, 0 vulnerabilities.
- `npm run typecheck`: pass.
- `npm test`: 51 tests pass in 5 files, including gate rejection and pass lockout contracts.
- `npm run build`: pass; existing bundle-size warning remains (558.74 kB JS, 185.90 kB gzip).
- Real headless Edge: 360, 390, 768, 1280, 1440, both themes. Page scroll width equals
  viewport width in all ten cases. Screenshots inspected at phone and desktop sizes.
- Browser fixture used the existing seeded event with an open scan window and one active
  test ticket, without changing source data. Uploaded an 800px PNG generated with qrcode
  from `store.getQrPayload`: GRANTED, ticket Burned, exactly one souvenir, inside 0 → 1,
  persistent result and subscribed log update. A second run used a freshly generated payload.
- Offline pass PNG upload: guest/place visible; keypad wrong PINs show 2, then 1, then 0
  attempts; third attempt closes keypad and displays PASS_BLOCKED. A fresh fixture with
  PIN 1234 grants admission. Original PIN_REQUIRED scan id is retained across retries.
- Manual input `invalid`: FORMAT. Signed current QR for unknown ticket: OTHER_DEVICE,
  explicit server verification required, no grant. Other rejection codes have exhaustive
  typed display mappings; store tests exercise signature/window/event/owner/listed/forbidden,
  revoked passes and repeated entry. No store verification policy was changed.
- Phone camera start: fullscreen rect (0,0,360,800). Unavailable camera shows upload fallback.
  Close returns to overview, releases camera, and restores body scrolling. Permission-denied
  copy is separately selected for NotAllowedError. Physical camera and haptics need a real phone.
- Reduced motion: zero active animations; data/feedback remain functional. Flash is the shared
  600ms ResultFlash, keyed by scan id, followed by persistent result. PIN error flash lives
  inside the modal top layer. Audio/vibration are guarded best-effort device APIs.
- No runtime exceptions during browser interaction checks.
- Source taste lint: 0 FAIL, 0 WARN. Authenticated browser probes use the skill inspector's
  app-screen exclusions (metric labels and operational video are not marketing eyebrows/imagery).
- Preview snapshots timed out twice; verification continued with the skill's local Edge/CDP
  driver. Temporary QA fixtures, scripts and browser profile are not part of the branch.

### Visual review

Round 1: scanner target and event scope dominate; phone action stays reachable; old stacked
explanations and panels are removed. Fixed camera error copy length and raised the result flash
above the fullscreen workspace. Round 2: both palettes retain identical geometry, the guest PIN
sheet fits at 390px, and long rejection text remains readable. The signature element is the
admission verdict paired with the live inside / sold counter, using the existing true-black-flat
system and light-theme token mapping. No image assets were added.

Open follow-ups: physical phone camera/audio/vibration test; existing production bundle warning.

