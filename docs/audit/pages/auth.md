# R02 interaction and state contract

Written before implementation. Every query uses the shared store subscription.

| Control | Consequence | Loading, empty, error, rights, success |
| --- | --- | --- |
| Login Google / wallet | Authenticate; update header, active address, balance, role navigation; preserve destination; require onboarding for incomplete account | Busy controls; wallet discovery skeleton; install links and retry if none; inline provider error; compatible wallets only; toast and redirect |
| Demo disclosure / account | Reveal compact list; enter selected demo account | Skeleton; empty phrase; discovery retry; service accounts excluded; toast and role destination |
| Dialog close / retry / install | Cancel without mutation; discover again; official install page | Busy blocks duplicate actions; inline error; no wallet empty state; success connection toast |
| Onboarding name / email / continue | completeProfile; update header; return to requested internal route, no skip | Session skeleton; required trimmed fields; invalid/duplicate email inline; guests redirected; toast and redirect |
| Active wallet select | setActiveWallet updates profile, header, signing address | Busy disabled; empty phrase; inline error; owned addresses only; toast |
| Link wallet | Link and activate address, or activate existing owned address | Picker skeleton; install links; rejection inline; other-account address rejected; toast |
| Unlink / confirm / cancel | Remove external address; active address falls back; best effort provider disconnect | Disabled while ticket query unresolved; last-wallet/ticket reason visible; inline error; embedded removal hidden; toast |
| Quick amounts / custom AMD / top up | Amount selection changes no funds; submit credits balance and TopUp journal | Busy submit; positive whole dram required; inline error; authenticated only; balance and toast. Demo funds identified |
| Payout event link | Open event; held proceeds remain unavailable until event ends | Session skeleton; zero phrase; session error; own amounts only; navigation |
| KYC disclosure / fields / submit | Submit organization, tax ID, contact, description; update pending state and admin queue; approval updates navigation; rejection reason permits resubmission | Skeleton; no-request form; inline error/retry; form hidden for pending/organizer; toast |
| Inbox all/unread | Filter live messages and count | Skeleton; empty phrase with all/catalog action; inline error/retry; own mail only; selected state |
| Mark read / open Email link | Update row and menu count; wait for markRead before opening ticket; notices have no ticket action | Row busy; empty phrase; inline retry; own mail; toast and navigation |
| User disclosure / profile / inbox | Keyboard, outside, Escape dismissal; navigation closes menu | Guest login; session follows shell; live unread count |
| Sign out | Clear session and providers; update header and navigation; close protected page | Busy; inline retry; signed-in only; toast and catalog |
| Reset / confirm / cancel | Confirm resets demo mutations and sessions; cancel changes nothing | Confirmation busy; rejection retains dialog; signed-in only; toast and catalog |

## Acceptance checklist

- [x] Shared components/tokens, Armenian copy, one primary action, no fee breakdown.
- [x] Required onboarding and destination restoration.
- [x] Live wallet, balance, mail, KYC updates.
- [x] Sticky mobile actions, skeletons, inline errors, toasts, reduced motion.
- [x] Browser matrix: all four pages, 360/390/768/1280/1440, both themes, no horizontal scroll.
- [x] Browser flows and keyboard checks.
- [x] Install, typecheck, test, build.

## Design intent

Login asks how to enter; onboarding asks who receives tickets; profile asks which wallet and funds are available; inbox asks which ticket message needs attention. Open forms and flat lists replace nested panels. Existing TicketChain tokens, dram figures, real addresses and payout event names supply identity. No new palette, font, imagery or dependency.

## Verification — 2026-11-29

- npm install: pass, zero vulnerabilities. Typecheck and production build: pass. Vitest: 53 tests across six files, including two new return-route tests.
- Production Chrome: all 40 combinations of four routes, five widths and two themes render the expected h1 and have no horizontal page overflow. Full-page screenshots were reviewed as four contact sheets. Both empty and populated inbox states were exercised; the populated service notice is a browser-only fixture.
- Browser actions: fallback email/name login, 10,000 ֏ top-up (header and profile agree), KYC submission/pending status, required wallet onboarding returning to /inbox, mark-read, no-wallet installation/retry state, modal Escape, active wallet selection, unlink confirmation with Cancel focused, cancel leaves wallet linked, confirm removes it, second-tab balance refresh, menu initial focus/Escape, logout returns to catalog. Reduced motion leaves zero active animations. No runtime console errors.
- Source taste lint: 0 FAIL, 0 WARN on production source (test fixture email addresses excluded). Production login inspector: 0 FAIL at all five widths; its desktop empty-space warning is retained because the login intentionally contains only two entry choices and a collapsed demo list.
- The same taste probe/layout/app judges also ran across the full authenticated 40-case matrix: zero FAIL. Desktop empty-space warnings on login, onboarding and the one-message inbox are intentional; these screens keep their actual short tasks/content. The generic small-title warning is superseded by the app-screen 24/28px title rule, as in inspect.mjs.
- Preview snapshots timed out twice; verification used the skill's local headless Chrome/CDP driver and the production build.

### Visual critique

The established directions are retained: true-black-flat (seed 32939241) and accent-ladder (seed 766740374), with the R01b shared typography. No redraw, new imagery, fonts or palette. The product-specific elements are the actual wallet identity, dram balance and event payout names.

Round 1: the question on each screen is clear; forms and lists have shared edges and the profile uses two open columns on desktop. The three corrections were explicit primary-button variants (the shared default is secondary), a zero-payout empty state, and wallet errors beside the wallet action.

Round 2: all five widths in both themes remain readable without overflow; mobile actions stay in the bottom bar. Money and unread counts derive from the same live store queries as their summaries. Zero balances stay zero; absent payouts have one phrase. There are no charts or legends on these screens. Desktop login/onboarding remain deliberately narrow forms. Scores: design 7, usability 8, content 8. Operational clarity takes priority over decorative motion; shared dialog, toast, press and route transitions provide feedback.

## Integration and open issues

- Shared changes: only the onboarding import line in router.tsx. The R01b placeholder file remains unused. UserMenu is in R02 ownership. No UI-kit, store, domain or dependency changes.
- Local composition helpers: auth.css arranges shared controls; AuthDialog wraps the shared Dialog; flow.ts preserves safe internal return routes. All visual controls come from the shared UI.
- Real Phantom/MetaMask approval and configured Google Identity Services require an installed extension / client ID and were not exercised live. Existing adapter tests cover wallet signing and Google claim decoding. The fallback form is explicitly labeled demo.
- Pre-existing shared-store issue: reviewKyc sends approval mail but does not create rejection mail. R02 shows rejection reasons through the subscribed application query; the rejection-mail acceptance row needs an R01a/R08 follow-up. No store file was changed.
- Vite retains its existing >500 kB bundle warning (about 560 kB before gzip). Route splitting remains outside R02.
- Browser evidence and scripts are local under .scratch/auth; no fixture users or mail were added to application seed data.
