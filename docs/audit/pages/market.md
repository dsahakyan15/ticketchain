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

- [ ] Empty and filtered empty
- [ ] Held, own, limit, onboarding
- [ ] Started, cancelled, burned, refunded, active pass, not owner
- [ ] Loading, errors, success, payment fail, expiry
- [ ] 360/390/768/1280/1440 in both themes
- [ ] Aram lists VIP 20 000; Lilit buys in another tab; Aram pending 18 600
- [ ] Install, typecheck, test, build

Policy: participant final price only; seller proceeds only. No shared UI or store changes planned.
