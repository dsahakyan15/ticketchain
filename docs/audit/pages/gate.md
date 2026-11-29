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

- [ ] Loading: skeletons; errors: reason with retry; no assigned events: one phrase.
- [ ] Not yet open: opening date; closed/cancelled: closed state. Input actions disabled outside window.
- [ ] Camera denied/unavailable: short actionable reason; upload/manual remain usable.
- [ ] GRANTED: green 600ms ResultFlash, ResultMark, persistent large reason, place/category.
  Store burns ticket, issues souvenir to owner, updates inside N/M and scan/Burn logs.
- [ ] FORMAT, SIGNATURE, WINDOW, EVENT, FORBIDDEN, CLOSED, OWNER, LISTED, BURNED,
  FROZEN, PASS_REVOKED: distinct short rejection; red flash; no admission.
- [ ] OTHER_DEVICE: explicit unconfirmed entry / server verification required; never green.
- [ ] PIN_REQUIRED: guest name, numeric keypad, four masked digits, remaining attempts.
- [ ] PIN_INVALID: red feedback, remaining attempts, retry against original scan id.
- [ ] PASS_BLOCKED: zero attempts, no keypad; owner must reissue; no admission.
- [ ] Sound/vibration where supported, failure does not affect verification.
- [ ] Compact newest-first log; prominent subscribed inside / sold count.
- [ ] Phone scan workspace covers shell; primary action in StickyActionBar; safe areas.
- [ ] Both themes at 360, 390, 768, 1280, 1440; no page overflow; reduced motion.
- [ ] Decode uploaded QR image generated from store.getQrPayload.
- [ ] npm install, typecheck, test, build.

## Verification

Pending implementation and browser checks.
