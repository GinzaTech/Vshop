# VShop Signal — theme exploration and interactive web demo

Status: web prototype implemented and verified on 2026-10-23. User authorized a new theme and a web demo. This is an additive, inspectable prototype; this plan remains open for native theme promotion and physical-device acceptance.

## Brief and reference

Translate [mexicat/pdoom-video](https://github.com/mexicat/pdoom-video), main `fa164b74fd0b26a99375715b619c55b4a0fb3d05`, into a usable VShop theme. Reference evidence: `docs/TREATMENT.md` sections Palette/Typography/Layout and `app/src/engine/palette.ts`: ink/bone/signal orange, Archivo display, IBM Plex Mono annotations, asymmetrical Swiss grid, engraving and precise rules. Do not reuse the song, lyrics, movie renderer, copyrighted character drawings or beat-driven/strobing motion.

Audience/job: a VALORANT player scans today's offers, compares skins, saves a wishlist, checks discounts, collection and recent performance. The first viewport must show the actual shop. Preserve the five core VShop destinations (Bundles, Store, Profile, Market, More) and recognizable secondary tasks. A desktop rail and mobile navigation may adapt their arrangement without changing those jobs.

## Scope and architecture

- Implement a standalone, responsive web prototype in `web-demo/signal/`, launched by `pnpm run web:theme`; do not route through session hydration, AppViewport's phone clamp or native modules.
- Add reusable, dependency-free theme tokens under the DesignSystem facade. Keep native runtime imports unchanged; preview modules/assets are not imported into Expo's Android graph.
- Reusable web controls/image treatment/dialogs live in the prototype's UI module. Domain filtering/sorting/wishlist state lives in a typed model with unit tests. The screen orchestrates these modules.
- Use fixture account KONA#DEV and public VALORANT artwork with recorded provenance. No credentials, real account mutations or persistence in application stores. Browser wishlist/settings persistence is explicitly demo-only.
- Use local licensed fonts and local art for dependable preview. No AI/canvas bitmap assets are required; contour drawings are original SVG/CSS primitives.

## Checkable design contract

| Surface | Primary action and hierarchy | Reference translation |
| --- | --- | --- |
| Store | Featured collection, four daily offers, inspect, wishlist | Bold Archivo, ink field, signal line, product artwork, mono expiry |
| Bundles | Browse themed collection; inspect contents | Large editorial plate and precise item grid |
| Market | Reveal six offers individually or together; inspect discount | Folded technical cards, orange stamps, explicit revealed state |
| Profile | Identity, rank, recent stats, demo loadout | Bone paper panel, ink typography, orange data plot |
| Collection / wishlist | Search, weapon filter, price/name order, saved filter | Quiet grid and legible toolbar; no decorative noise |
| History | Match list and match detail | Scannable result rows, readable scores and performance |
| More / settings | Preferences, motion control, return to app destinations | Reused controls, persistent selected state |
| Skin inspector | Artwork, price, variant/level selection, save | Focused modal with keyboard containment and return focus |

Targets: 1440x1000 desktop, 768x1024 tablet, 390x844 phone, 320x740 narrow phone. Avoid horizontal overflow; mobile controls >=44px; readable Vietnamese text. Orange-filled controls use ink text (bone on orange fails contrast). Ash is secondary text; graphite is decoration only. Use semantic labels, aria-current/pressed/expanded, visible focus, dialog Escape/backdrop close and focus restoration. Local image components reserve size and expose missing-art fallback.

Motion: use shared Motion durations, short transform/opacity transitions, no perpetual animation, flashing, large zoom or auto carousel. Respect OS prefers-reduced-motion and demo preference. The prototype is web, not proof of Reanimated/native performance.

Content states: stable initial loading; search/wishlist empty with reset; local image error fallback; partial artwork retains text/actions; save/reveal success via live status; demo access boundary shown in chrome/settings (no Riot sign-in required). Simulated offers/prices are clearly marked demo and must never imply a real purchase or refresh.

## Tasks and verification

1. Record reference and existing app flow (read-only survey; done).
2. Write tests for model filtering/sorting/saved-state and persistence validation before implementing helpers. Implement typed fixture assets and additive theme tokens.
3. Build all listed surfaces with reusable web UI and working navigation/state. Start local server, inspect rendered screenshots and correct hierarchy/fit issues.
4. Browser QA: desktop/mobile/tablet/narrow screenshots; all navigation; wishlist persistence/search/filter/sort; reveal cards; inspector variants/levels/Escape/focus; settings; image failure; reduced motion; no page errors, external account API calls or horizontal overflow. Keep artifacts outside repository.
5. Run `pnpm run check` (includes clean temporary Android export) and `git diff --check`. Do not widen lint/test/bundle gates. Record source/build/browser results and remaining native acceptance separately.
6. Document launch command, prototype scope and reference/font/art attribution in README and architecture/design documentation. Do not commit or publish a native release.

## Acceptance evidence

- [x] Shared theme contract and provenance recorded in `constants/SignalTheme.ts`, `web-demo/signal/assets/PROVENANCE.md` and font OFLs/provenance. Four fonts have Vietnamese glyph coverage.
- [x] Interactive desktop and mobile demo available at `http://127.0.0.1:4173`, launched with `pnpm run web:theme`.
- [x] All seven surfaces and applicable content states exercised in Chrome headless; 40 browser checks PASS, including 28 viewport/screen combinations. Local image failure, empty wishlist, loading and sample-account boundary were also exercised.
- [x] Browser keyboard/focus, token contrast, control targets and OS/demo Reduce Motion verified. Fixed post-save focus restoration, browser Back/Forward, Night Market inspector price consistency, mobile type sizes and bundle artwork/copy overlap during rendered review.
- [x] Exact pnpm 11.24.0 `pnpm run check` PASS: 239 suites / 3,251 tests, strict TypeScript, ESLint zero warnings, production audit policy PASS. Android export total 9.22/12 MiB; JS/Hermes 7.92/8 MiB; largest asset 0.92/1.5 MiB. Export temp directory removed by the checker. `git diff --check` PASS.
- [ ] Native promotion, physical TalkBack/VoiceOver/font scaling and frame metrics remain explicitly unverified.

Evidence is local outside the repository at `~/.codex/artifacts/vshop-signal-theme-20261023/`: `final-check.log`, `browser-qa.cjs/json`, `supplementary-qa.json`, `design-evidence.json`, screenshots for every target/surface and clean `preview-desktop.png`/`preview-mobile.png`. Browser observations are not native accessibility or device-performance acceptance.

The mandatory dependency audit found two new `follow-redirects` advisories during the gate. A narrow override upgrades only 1.16.0 to maintainer-patched 1.16.1; three local cross-origin credential regression tests fail before the upgrade and pass afterward. Existing unrelated lock/worktree changes and audit policy were retained; six pre-existing documented transitive advisories remain within that policy. No app version, release, commit or push was created.
