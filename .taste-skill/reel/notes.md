# Eventra design

Direction: True-black flat, seed 94969162. Gold replaces lime because the supplied reel mark is gold. Neutral photographic scrims are permitted; lavender is limited to selected seats, following the supplied booking reference. No redraws.

Inventory: Armenian event names; Yerevan and Gyumri; dram prices; symphonic music and jazz; theatre and sport; numbered seats and general admission; rotating QR tickets; resale; souvenir tickets; participant, organizer, controller and administrator roles; a gold film reel supplied by the user.

Idea: the supplied golden film reel becomes the identity of a collection of live moments. Discovery displays events as posters; ticket collections keep the same pictures. The seat map provides the live interaction, with the real selection and calculated total; the homepage has a manual featured-event carousel and working filters.

Screen questions: discovery — where shall I go? Event — which seat and how much? Checkout — what am I paying? Tickets — where is my admission? Resale — which ticket is available? Organizer — what is selling? Gate — can this person enter? Administration — which operation needs attention? Profile — how do I manage my account?

Copy deck: homepage heading “Ապրիր քո հաջորդ պահը։”; description “Համերգներ, թատրոն, սպորտ։ Քո քաղաքը՝ նոր ռիթմով։”; discovery “Գտիր քո ռիթմը”; event list “Առաջիկա միջոցառումներ”; ticket section “Մի տոմս։ Շատ հիշողություններ։”; footer “Պահեր, որոնք մնում են քեզ հետ։”. Existing Armenian application copy and data are retained.

The event records are existing demonstration content. Wikimedia photographs illustrate the atmosphere, and are not photographs of the named demo events. Replace them with the organizers’ approved artwork before launch. File-level metadata and source URLs are in web/public/images/credits.json; visible attribution is in the site footer’s “Լուսանկարներ” disclosure.

References: https://shotgun.live/en (event discovery), https://dice.fm/ (simple ticket navigation), https://tv.apple.com/ (cinematic feature and cover art), both user attachments (gold reel and selected-seat treatment). The supplied trycloudflare address was unavailable when checked.

Before critique: the original shell was usable, but the catalogue had no imagery, a functional text-list composition and no discovery identity. The first cold-load screenshots contained skeletons; final verification must wait for actual event data.

## Final critique

ROUND 2
Seen in one second: an Armenian live-event service with a gold reel and a photographic concert feature.
Idea (one sentence): the gold film reel frames a personal collection of live moments.
Live thing: featured-event selection, actual category filters and a seat selection that changes the real booking total.
Layout words by section: discovery=editorial title / feature=photographic billboard / filters=horizontal category rail / events=posters with date stubs and a wide final event / tickets=cover-led collection / booking=seat plan plus summary / operations=quiet sidebar, metrics, lists and forms / footer=brand and simple destinations.
Scores (self-assessment): design 8.0 · usability 8.5 · creativity 7.5 · content 8.0 → overall 8.05.
Caps applied: none for the app-screen assessment. Marketing-page motion scoring does not apply to these application screens.
Top three problems from the previous round, and their fixes:
1. Mobile event names wrapped into three lines beside date columns (preview/home-390.jpg); moved dates onto the photographs and gave titles the whole card width.
2. The fifth event left a mostly empty row (preview/home-1440.jpg); made the last event a full-width horizontal card, with a narrower phone composition. A tablet image overlap discovered in inspection was fixed by constraining the image to its own grid cell.
3. Sparse account and empty states had no visual frame (routes/profile-1440.jpg, routes/tickets-1440.jpg); gave account sections and empty states quiet surface panels and visible actions.

## Verification

- Production build passes. Vite reports a non-blocking bundle-size warning: the main JavaScript bundle is about 598 kB before gzip.
- Existing automated suite: 13 files, 72 tests pass.
- Browser flow checks: carousel, sports filter, mobile navigation open/Escape, seat selection, reservation, checkout, payment dialog, successful purchase and generated ticket/QR navigation.
- 69 responsive route/state captures at 1440, 768 and 390px, plus the main dark catalogue at the same three widths. Covers all application routes, role cabinets, populated and empty ticket collections and resale, email ticket, onboarding and light theme. No horizontal page overflow or broken loaded image was found.
- Production inspector: 0 FAIL. It is run through web/.scratch/reel-inspect.mjs, which waits for the asynchronous demo inventory before applying the unchanged inspector rules.
- Three inspector warnings are retained deliberately: the public discovery title is larger than an operational dashboard title, the photographic featured event precedes the poster grid, and mobile metadata is 11–12px while main controls/titles remain larger. These choices follow the supplied consumer entertainment references. Private workspaces use compact titles.
- Source style lint: 0 FAIL, 0 WARN for the new components and style layer. Neutral scrims over photographs and the floating source-credit disclosure have explicit, narrowly scoped lint annotations.

Final screenshots: after/desktop-fold.jpg, after/desktop-page-01.jpg, after/tablet-fold.jpg, after/tablet-page-01.jpg, after/mobile-fold.jpg, after/mobile-page-01.jpg. Role and state captures are in routes/. Developer notes and screenshots are local review artifacts; no deployment or publication was performed.

## Image credits

All images are local files. The same accessible source-credit disclosure is available in the public footer and the small workspace footer.

- Great Amber Concert Hall, Liepāja Symphony Orchestra, Matthias Manasi — SintaBerzins, CC0. https://commons.wikimedia.org/wiki/File:Great_Amber_Concert_Hall,_Liep%C4%81ja_Symphony_Orchestra,_Matthias_Manasi.jpg — classical event artwork.
- Live rock concert featuring musicians playing electric guitars on stage at night with vibrant lights and an enthusiastic crowd present — Shixart1985, CC BY 2.0. https://commons.wikimedia.org/wiki/File:Live_rock_concert_featuring_musicians_playing_electric_guitars_on_stage_at_night_with_vibrant_lights_and_an_enthusiastic_crowd_present.jpg — rock feature and poster.
- American Jazz Music concert featuring the Ari Roland Jazz Quartet — public domain, creator not identified by the archive. https://commons.wikimedia.org/wiki/File:American_Jazz_Music_concert_featuring_the_Ari_Roland_Jazz_Quartet.jpg — jazz artwork.
- Orchestra Hall Interior — Beast 0110, CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Orchestra_Hall_Interior.jpg — theatre atmosphere and sign-in photograph.
- 20240107 Night view of Hongkou Football Stadium — Windmemories, CC BY-SA 4.0. https://commons.wikimedia.org/wiki/File:20240107_Night_view_of_Hongkou_Football_Stadium.jpg — sports artwork.

The reel and the illustrated ticket are native SVG/CSS, based on the supplied brand reference. No stock photograph is presented as proof of the named demo event. Remaining launch requirement: replace demonstration event artwork with approved organizer posters and confirm the existing sample event copy, dates and prices.
