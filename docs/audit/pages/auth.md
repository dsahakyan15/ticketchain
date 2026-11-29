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

- [ ] Shared components/tokens, Armenian copy, one primary action, no fee breakdown.
- [ ] Required onboarding and destination restoration.
- [ ] Live wallet, balance, mail, KYC updates.
- [ ] Sticky mobile actions, skeletons, inline errors, toasts, reduced motion.
- [ ] Browser matrix: all four pages, 360/390/768/1280/1440, both themes, no horizontal scroll.
- [ ] Browser flows and keyboard checks.
- [ ] Install, typecheck, test, build.

## Design intent

Login asks how to enter; onboarding asks who receives tickets; profile asks which wallet and funds are available; inbox asks which ticket message needs attention. Open forms and flat lists replace nested panels. Existing TicketChain tokens, dram figures, real addresses and payout event names supply identity. No new palette, font, imagery or dependency.
