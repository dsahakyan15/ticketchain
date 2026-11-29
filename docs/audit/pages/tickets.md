# R04 ticket interactions and acceptance

Screen question: can I enter with this ticket? Entry status and the readable QR lead; secondary work opens a dialog. Existing shell, palette and type are retained. The 15-second draining ring is TicketChain's signature live element.

## Interactive inventory (written before implementation)

| Element | Change and consequences | States / feedback |
| --- | --- | --- |
| Ticket row / open ticket | Navigate to owned ticket; no mutation | Active, Listed, Burned, offline active/blocked, ended, cancelled/refunded shown before navigation |
| Souvenirs / tickets / catalog / event links | Navigate only | Empty collection offers catalog; souvenir links only show upcoming organizer events |
| Actions trigger / close / Escape | Open/close secondary action dialog; no mutation | Keyboard focus contained and restored; unavailable owner controls hidden |
| Copy Email link | Clipboard only; never changes ownership | Toast success; selectable fallback on clipboard error; unavailable during Listed/offline/closed |
| Resale | Render R05 ListTicketPanel with ticketId | Listed freezes QR/link and blocks pass; delist restores entry; sale removes seller access and invalidates old Email link; R05 owns mutation UI |
| Offline pass trigger | Open stepped dialog | Available only for Active non-refunded unexpired tickets |
| Guest name / next / back | Local form state | Required name; no store changes |
| PIN / repeat / next | Local form state | Four digits, matching; field error; PIN never printed or downloaded |
| Issue / replace pass | Store issueOfflinePass | Review explicitly states QR, Email link and resale freeze; replacement invalidates old pass; loading prevents repeat; success toast |
| Download PNG | Local image download | Guest/event/place/static QR/issue number, no PIN; error by action; no mutation |
| Print | Browser print with pass-only print view | Same static QR and guest identity, no PIN; no mutation |
| Revoke pass | ConfirmDialog then revokeOfflinePass | Old QR invalidated, regular QR/link/resale restored; cancellation changes nothing; rejection retryable |
| Retry | Refresh failed query | Skeleton initially, error with retry, no stale QR after failed validation |

## State matrix

| State | Owner / public Email page | Collection / next step |
| --- | --- | --- |
| Active | Readable dynamic QR, draining 15s ring, tabular seconds | Հաստատված է; open ticket |
| Listed | Վաճառքում է; no QR | Manage via R05; pass unavailable |
| Burned | Օգտագործված with ResultMark; QR removed on subscribe | Souvenir link; souvenir created by store |
| Offline active | Օֆլայն անցաթուղթ ակտիվ է; dynamic QR/link frozen | Owner can download, print, revoke |
| Three wrong PINs | Անցաթուղթն արգելափակված է; QR hidden | Three-attempt reason and replace action |
| Event ended | Մուտքը փակ է; no entry QR | Ticket status remains intact; no resale/pass issue |
| Cancelled/refunded | Չեղարկված / Գումարը վերադարձված է; no QR | Final paid amount only; no mutations |
| Resold / dead token | Link no longer works; no ticket metadata or QR | Catalog link; owner query denies access |
| Loading | Shared Skeleton reserves QR/content dimensions | No text loading paragraphs |
| Error | Error beside action, retry for reads | No stale entry code |

All read models use useQuery, which subscribes to store.subscribe across open tabs; clock refresh handles event boundaries. Public reads never call owner-only pass APIs.

## Verification checklist

- [x] Shared components/tokens; concise Armenian copy; one primary action.
- [x] Ring drains, seconds remain tabular, QR changes every UTC 15-second window with crossfade.
- [x] jsqr decodes rendered dynamic and static QR.
- [x] Subscribe updates burn, listing, pass lock, cancellation and resale states.
- [x] Offline issue/revoke/reissue, PNG and print; PIN absent from artifacts.
- [x] All five widths (360/390/768/1280/1440), both themes, all pages; no horizontal overflow.
- [x] npm install, typecheck, test, build.

## Results — 2026-11-29

- Read the common R02–R08 rules, complete UX audit, UI contracts, store types/domain, glossary, offline ADR and original T04 scope. Base: redesign at 3676676.
- Real Chromium matrix: /tickets, /tickets/:id, /t/:token and /souvenirs at 360, 390, 768, 1280 and 1440px, dark and light (40 page/width/theme combinations). No horizontal page overflow; no runtime exceptions. Owner and public QR are about 185px at 360px, 205px at 390px, and 238px at desktop width.
- Camera readability: jsqr decoded the actual displayed dynamic TC1 and static TCP1 images at 360px. Added raster decode tests at 190/214/320/640px plus timer-boundary and state-priority tests. A physical phone camera was not available.
- Timed browser check: ring decreased from 1.456 to 1.082 seconds, payload changed across the next 15-second window. Reduced-motion emulation reports no running animations. Code transition overlays the outgoing QR for 200ms; print/download retain solid black modules and a white quiet zone.
- Browser actions: issue with guest/PIN/repeat/review; public link freezes; download PNG; PIN absent from print content; pass-only print screenshot; cancel revocation; confirm revocation; regular QR returns. Three wrong PINs from a second tab block the pass live; the open dialog restarts at step one; reissue produces a different static payload. A subsequent scan in another tab removes the owner's live QR and displays Օգտագործված without reload.
- Existing store tests cover listing/delisting, resale invalidating the Email token, event cancellation/refunds, revoked pass rejection and souvenir creation. Page state tests cover Active/Listed/Burned, offline active/blocked, ended and cancelled/refunded presentation. Error reads have retry and expired owner access never retains a QR.
- npm install: pass, zero vulnerabilities. npm run typecheck: pass. npm test: 55 tests across 6 files pass. npm run build: pass. git diff --check: pass.
- Browser preview fallback: two preview snapshots timed out; used local Playwright/Chromium with an isolated context and fixture inventory. Screenshots and downloaded pass are in C:/Users/davit/AppData/Local/Temp/r04-shots; the local verification runner is C:/Users/davit/AppData/Local/Temp/r04-browser.cjs.

## Visual review and boundaries

Round one: the live ring established the entry screen, but mobile placed the status after the QR and the public wrapper made its QR smaller. Moved status ahead of the object and reduced public card padding. The print view showed English month names in Chromium's locale fallback; replaced them with explicit Armenian month labels and UTC+04 formatting.

Round two: status reads first, the QR keeps its quiet zone, metadata stays aligned, and secondary work opens through one ticket action. Light/dark geometry is identical. Design 7/10, usability 8/10, content 8/10; no marketing imagery or new art direction was introduced into the established app shell.

Only assigned files changed. Shared QrImage and Countdown now use Skeleton/ProgressRing, 100ms clock updates, and a 200ms QR transition; page-owned tickets.css supplies their composition. No store, domain, UI kit, router, dependency or lockfile changes. The page-local pass print surface and QR transition wrapper are the only additional composition helpers.

Open integration items: R05's ListTicketPanel is deliberately untouched and rendered with ticketId; its legacy prose/percentages remain visible until R05 lands. Vite retains the existing >500kB chunk warning (556.83kB / 185.36kB gzip); route splitting is outside this ticket. Public token APIs intentionally provide no owner-only pass details, so the public frozen message does not expose guest identity or PIN-attempt details.

