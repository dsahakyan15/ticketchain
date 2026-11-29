# Notes — TicketChain MVP (app screens)

Kind: community (events). Two styles dealt, one per theme, switchable on the site:
- dark  = true-black-flat (seed 32939241): Inter, #000 ground, lime #c6f24e on data only, white pill primary.
- light = accent-ladder (seed 766740374): DM Sans, raspberry #b8336a small marks, pale tints on areas.
Armenian glyphs: neither Inter nor DM Sans has them -> "Noto Sans Armenian" second in the stack (one job: Armenian script).
Shell: one shell for both themes (sidebar + 64px top bar). The light sheet's open plane has no top bar,
but the thesis text requires the role switch, Connect Wallet / Sign in with Google and the balance on
every screen, so the top bar carries real content in both themes.

Face: dark — ground #000 (events); light — ground #fbf7f8 (palest raspberry tint).
Signature element: the hall's seats as the lead block (seat map with sold / free / chosen),
and on the gate the doors-against-capacity line ("312 of 416 inside").

Inventory: events (6), categories with final price and supply, tickets (Active / Listed / Burned),
souvenir NFTs, listings (seller gets 93 %, platform resale fee 7 %, no organizer royalty), promo codes, organizer with KYC, tx log, users.
Scenario from the thesis: Aram (Google) buys VIP row 3 seat 12 for 17 000 AMD, lists it, Lilit (Phantom)
buys it for 20 000, Aram gets 18 600 (paid out after the event), platform 1 400. See GLOSSARY.md: it wins over these notes.

Questions per screen:
- Catalog: what is on, when, where, from what price?
- Event: which seat, and what will I pay?
- Checkout: am I paying the right amount, and did it go through?
- My tickets: which of my tickets are valid, and how do I show one?
- QR: is this code live right now?
- Market: which tickets can I buy at face value?
- Organizer: how is my event selling against capacity?
- New event: what will a buyer pay for the price I set?
- Scanner: let this person in or not?
- Admin CRM: where did today's revenue come from, and what waits for me (KYC)?
