# R09b visual QA

Base: redesign at f5d0dc4. Branch: r09b-visual.
Direction retained: true-black-flat (32939241) / accent-ladder (766740374).
Idea: make free seats and the next action immediately visible; keep the frame quiet.
Signature: the hall's actual sold/free/selected inventory. No new imagery or dependencies.

## Before and after

Each sheet shows 360, 390, 768, 1280 and 1440px, dark above light.

| Item | Before | After |
| --- | --- | --- |
| Catalog | Three filter rows, 160px total | One 52px scrolling row; city/type popovers, active values and reset; period clears past state |
| Hall | 44px numbered cells; sold crosses; horizontal hunt | Fit-to-width zone-colored dots; muted sold dots; numbers on hover/focus/selection; price and free count per zone; thin stage; zoom and touch pinch; exact row/seat picker with 44px controls |
| Organizer attribution | Touches seat-section heading | 32px separation before the hall section |
| Login | Wallet and Google separated across the screen | Equal full-width provider buttons together, divider, demo disclosure below; signed-in account switch |
| Event form | Single-line description and stretched color input; draft label at opposite end | Multiline description, eight stable swatches; draft label next to Continue throughout the wizard |
| Admin users | Text actions that looked like links | Actual visual switches; locked roles disabled, reasons in hover/keyboard-focus tooltips; revoke confirmation retained |

New components: `FilterPopover.tsx`, `RoleSwitch.tsx`, shared `r09-controls.css`.
Existing UI component APIs, store/domain, ticket pages and Topbar were left unchanged.

## Checks

- npm install: pass; zero vulnerabilities.
- npm run typecheck: pass.
- npm test: 61 tests pass in 10 files.
- npm run build: pass; existing JavaScript chunk warning remains (571.88kB, 192.01kB gzip).
- Installed Edge, Playwright: all five screens at all five widths in both themes; 50 final screenshots; zero horizontal page overflow, zero browser runtime errors. All before/after sheets reviewed visually.
- At 390px on khach123: VIP row 3 seat 12 lies inside the initial map width and is selectable directly; total becomes 17,000 AMD. Exact row/seat picker also selects it. Selection/deselection, zoom buttons and physical CDP two-finger pinch pass.
- Equal provider dimensions; Google/wallet dialogs; signed-in logout/account switch pass.
- Filter popover selection/reset and past-to-period transition pass.
- Multiline description, eight swatches, validation, next wizard stage and draft placement pass.
- Role grant updates switch, revocation opens confirmation, cancel retains role; locked-admin switch disabled and keyboard-focus tooltip visible.
- Source taste lint: 0 FAIL; three existing date/time zero-padding warnings retained.
- Production taste inspector: event at 390/768/1280/1440 and catalog/login at 390/768/1440: 0 FAIL. All output screenshots reviewed. Retained warnings: small seat labels, short text within the event's full-width columns, and intentionally sparse login/catalog canvas.
- Inspector's 360px preset incorrectly falls back to a 225px-high viewport, producing sticky-bar/blank-gap findings; 360px was verified separately at 900px height in Edge. The final matrix asserts actual browser width.

## Visual critique

ROUND 1

Seen in one second: oversized controls hide the hall and push events down the page.
Idea (one sentence): bring event inventory and buying choices forward.
Live thing: the real seat selection and filter state.
Layout words by section: catalog=three filter rows / hall=clipped grid / login=split actions / form=long color strip / users=text links.
Scores: design 6 · usability 5 · creativity 6 · content 8 → overall 6.0.
Caps applied: usability limited by the mobile seat hunt; app-screen rules apply.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. before-event.jpg: VIP seat 12 is outside the phone viewport; fit the map and add exact selection controls.
2. before-catalog.jpg: filters take 160px; use one scrolling popover/segment row.
3. before-login.jpg: providers live at opposite ends; group equal buttons above demo access.

ROUND 2

Seen in one second: free seats stand out and the relevant action is adjacent to its context.
Idea (one sentence): preserve TicketChain's hall as the signature while removing repetitive control weight.
Live thing: direct and exact-seat selection, pinch, filters, auth providers and permission switches.
Layout words by section: catalog=single toolbar / hall=zone dot inventory / login=provider stack / form=open fields and bottom actions / users=role switches.
Scores: design 7.5 · usability 8.5 · creativity 7 · content 8 → overall 7.8.
Caps applied: existing product frame retained; marketing photography rules do not apply to these app screens.
Top three problems (most visible first), each with the screenshot it shows in and the fix:
1. after-event.jpg: fit-view dots are necessarily small on phones; the exact picker supplies 44px controls, and zoom/pinch supports spatial inspection.
2. after-new.jpg: swatches wrap at phone widths; retained 44px targets and stable ordering rather than shrinking them.
3. after-users.jpg: shared header still shows legacy balances; owned by R09a and unchanged here.

No blocking issue remains in R09b. Bundle splitting and the shared header belong to follow-up/parallel work.
