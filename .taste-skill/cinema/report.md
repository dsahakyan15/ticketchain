# Eventra cinema update

The default theme is now light, before the initial paint. An explicit saved theme and the existing `?theme=` override still work. The prior direction is retained: True-black flat, seed 94969162, with its established light palette and the user’s gold reel identity. No redraw.

The main-screen idea is literal: an admission ticket opens a cinema collection. Native scrolling separates the perforated ticket pieces and shifts the film image for parallax. Desktop separates the stub to the right with a rotation; the phone uses a horizontal bottom stub that separates downward. No scrolling is intercepted, no animation package or remote animation script was added. Reduced motion shows a compact, static ticket. Native React/RAF implements this new scene because the existing stack has no GSAP dependency and the library has no ticket-tearing scene.

Official promotional art was added for Dune: Part Two, Interstellar, Oppenheimer and The Batman. Film cards open keyboard-accessible native dialogs with an official source link. The collection does not invent local showtimes or booking inventory. Existing event discovery and purchasing remain below it.

## Verification

- Production build passes; the existing non-blocking Vite size warning remains (about 606 kB uncompressed main JavaScript).
- Existing automated suite: 13 files, 72 tests pass.
- Browser checks pass at 1440, 768 and 390px: default light theme, four film posters, working film dialog, five distinct scroll-driven ticket transforms, loaded images and no horizontal page overflow.
- Reduced-motion check: static ticket, compact section and visible content. A clearly labeled “Միացնել անիմացիան” button permits an explicit visitor opt-in, so a person who wants the effect can enable it without changing OS settings.
- Scene gate checks eleven progress points, desktop, phone and reduced motion. The final contact sheets are in `scenes/`.
- Windows has reduced animations enabled; browser verification explicitly emulates `no-preference` for motion and `reduce` for its separate accessibility check. This changes only test browser media emulation.
- Production inspector: 0 FAIL; source style lint: 0 FAIL, 0 WARN. The six inspector warnings are reviewed: the existing warm light palette is deliberate; the consumer discovery heading and featured scene precede operational lists; space inside the ticket stub reflects its physical layout; “PART TWO” is the actual film title treatment; compact phone sublines remain 11–12px. Screenshots are in `inspect/`.

## Final critique

ROUND 2
Seen in one second: a light cinema and event service with a large Dune admission ticket.
Idea (one sentence): the physical admission ticket tears open into a collection of cinematic worlds.
Live thing: native scroll controls the real ticket separation; each poster opens its film details.
Layout words by section: title=editorial / hero=held ticket / cinema=poster collection / live events=photographic feature / catalogue=filters and posters / footer=brand and sources.
Scores (self-assessment): design 8.2 · usability 8.3 · creativity 8.0 · content 8.0 → overall 8.19.
Caps applied: none for the application-screen assessment; invented movie showtimes were avoided.
Top three issues from the first look and fixes:
1. The moving stub left the viewport at the end of the scene; desktop rotation now pivots from the top and translation stays inside the frame.
2. The narrow phone stub cramped its title; the phone now has a full-width bottom stub and a separate downward tear.
3. The first test inherited Windows reduced motion; motion and reduced-motion verification are now explicit and separate.

Remaining distinction: generated concepts are art direction illustrations, not pixel-identical screenshots. The website retains Armenian UI labels; the generated presentations use Russian labels for this request.

## Official image sources

Promotional film artwork remains copyrighted by its studios. These are separate from the previous openly licensed atmosphere images. Source links and rightsholders are visible in the shared photo-credit disclosure.

- Dune: Part Two — Warner Bros. & Legendary. https://www.warnerbros.com/movies/dune-part-two . Local assets: `web/public/images/cinema/dune-poster.jpg`, `dune-hero.jpg`.
- Interstellar — Paramount Pictures & Warner Bros. https://www.paramount.com/movies/interstellar . Local asset: `interstellar-poster.jpg`.
- Oppenheimer — Universal Studios. https://www.universalpicturesathome.com/movies/oppenheimer . Local asset: `oppenheimer-poster.jpg`.
- The Batman — Warner Bros. & DC. https://www.warnerbros.com/movies/the-batman . Local asset: `batman-poster.jpg`.

Two generated design images were created with the built-in image_gen tool, inspected and copied into `C:/Diploma/output/design/`. Exact prompts are saved beside them in `PROMPTS.md`; original tool outputs are preserved in the Codex generated-images folder.
