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

- [ ] Shared components/tokens; concise Armenian copy; one primary action.
- [ ] Ring drains, seconds remain tabular, QR changes every UTC 15-second window with crossfade.
- [ ] jsqr decodes rendered dynamic and static QR.
- [ ] Subscribe updates burn, listing, pass lock, cancellation and resale states.
- [ ] Offline issue/revoke/reissue, PNG and print; PIN absent from artifacts.
- [ ] All five widths (360/390/768/1280/1440), both themes, all pages; no horizontal overflow.
- [ ] npm install, typecheck, test, build.
