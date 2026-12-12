# trtl-game — working notes for Claude

Educational, creative turtle-geometry game for kids (LOGO-inspired). The player builds shapes with move/turn instructions, the game validates them, the player decorates them, and the creation comes alive in an animation and joins a persistent world.

- Product reference: `GDD.md` (English translation of `GDD_v0.2_1.md`, the Spanish original). Keep both in sync when the design changes.
- Live build: https://mariomartinez-ppw-dev.github.io/trtl-game/ (deployed by `.github/workflows/deploy.yml` on every push to `main`; tests must pass first).

## Working method (agreed with the user)
- Work in **small, verifiable increments**. Implement only the current increment; no features from later stages.
- At the end of each increment: explain how to test it (locally and on the phone via the live URL) and **wait for the user's evaluation** before continuing.
- Explain important technical decisions briefly. Flag design, performance or architecture risks. Challenge the user's proposals when there is a better alternative.
- Do not add dependencies without discussing them first. No frameworks (React/Vue/...).
- Everything in the repo (code, comments, docs, commits) is written in **English**.

## Tech
- Vanilla JS (ES modules), HTML, CSS, SVG. Vite for dev/build, Vitest for tests.
- Installable PWA: `public/manifest.webmanifest` + icons. App name `trtl-app`. **Portrait only** (manifest on Android; CSS "rotate your phone" overlay on touch devices in landscape).
- No service worker yet (deferred on purpose: it would serve stale builds while iterating). Planned near the end of the prototype, hand-written.
- Vite `base` is `/trtl-game/` (GitHub Pages subpath). Paths inside the manifest must stay relative.
- **Theme:** UI follows the OS light/dark setting via CSS tokens in `src/styles.css` (`prefers-color-scheme`). All UI colours (strokes, grid, guides, buttons) must use tokens, never hard-coded values. The player's creation colours are data and never change with the theme. `theme-color` meta tags in `index.html` must match `--paper`. The manifest colours are single-valued (light) by necessity.
- localStorage: prefix every key with `trtl:` (all github.io project pages of this user share one origin).

## Architecture
```
src/core/        pure logic, no DOM, fully unit-tested (turtle, history, geometry, validation)
src/challenges/  declarative challenge data (rules, tolerances) — not code
src/render/      SVG rendering, camera, protractor
src/ui/          buttons, panels, pointer input
src/game/        simple state machine (INTRO → BUILD → DECORATE → ...)
src/storage/     versioned persistence
tests/           Vitest, node environment, mirrors src/core
```
- **Single source of truth: the list of confirmed commands.** Pose and segments are derived by `replay(commands)`. Undo/redo = moving a cursor over that list.
- Previews are transient UI state and never modify the command list.
- No framework or reactive store: simple subscribe/notify, full redraw of the drawing layer per change.
- Use `// @ts-check` + JSDoc types in all of `src/`. One-off strict check (no dependency added):
  `npx -y -p typescript tsc --noEmit --allowJs --checkJs --strict --target es2022 --module nodenext --moduleResolution nodenext --lib es2022,dom src/core/*.js src/core/geometry/*.js src/render/*.js src/ui/*.js src/main.js`
- Camera (`src/render/camera.js`): "grow only when needed". Default view 10 units wide centred on the origin; grows to fit content + margin; never below the default; matches the screen aspect. The turtle marker keeps a constant on-screen size.
- `toSvg()` in `src/render/coords.js` is the only place where y is flipped.
- Planar graph (`src/core/geometry/graph.js`): `buildGraph(segments)` → vertices + de-duplicated edges, split at crossings, T-junctions and overlaps. Snap tolerance 0.25 grid units (`DEFAULT_SNAP_TOLERANCE`, revisit with the distance guide in 08). **Earlier-drawn geometry wins** when snapping. Collinear intermediate vertices are kept (simplified in 05). Segments are never modified.
- Faces (`src/core/geometry/faces.js`): `extractFaces(graph)` → `faces` (minimal closed regions, CCW walks, net `area`, `holes` = ids of outlines floating inside) + `outlines` (outer boundary of each connected group of faces, e.g. the house silhouette; lists its `faces`). Bridges/dangling strokes are ignored (they enclose nothing). `corners` = walk with straight-through vertices removed (`DEFAULT_COLLINEAR_TOLERANCE` 2°, measured against the last kept corner so small bends can't accumulate). The graph keeps collinear vertices; only faces/outlines carry the simplified `corners`.
- Debug view: add `?debug` to the URL to overlay the graph (tinted faces, coloured edges, solid corner dots / hollow straight-through dots, counters). Hard-coded colours are allowed only there.

## Model conventions
- Coordinates: mathematical, **y up**. Only the renderer flips y for SVG.
- Heading in degrees: **0° = up (north)**, `right` turns clockwise, `left` counter-clockwise (LOGO style).
- Distances in abstract **grid units**, not pixels.
- Commands: separate `forward` / `back` / `left` / `right` / `penUp` / `penDown` with positive amounts.
- Turtle always starts at (0, 0), heading 0°, pen down, for every challenge. Where the origin appears on screen is a camera concern (a challenge may later declare an initial framing).
- Multiples of 90° use exact trig (`headingToVector`); headings are rounded to 1e-9 to drop float noise.
- Valid commands: distance > 0; angle in (0, 360]. Repeated pen commands are allowed.
- Geometry comparisons always use explicit tolerances (never `===` on computed floats).

## Commands
- `npm run dev` — dev server (also on the LAN via `--host`)
- `npm test` / `npm run test:watch` — Vitest
- `npm run build` / `npm run preview`
- Local npm 10.9 has a peer-dependency bug (`Cannot read properties of null (reading 'edgesOut')`) when adding packages; use `npx npm@11 install ...` instead.

## Increment plan
| # | Increment | Status |
|---|---|---|
| 01 | Vite + Vitest setup, full-screen SVG, PWA manifest, GitHub Pages deploy, OS theme | done |
| 02 | Turtle core: pose, commands, replay, undo/redo | done |
| 03 | SVG rendering + temporary fixed-step buttons + undo/redo + grow-only camera | done (first kid feedback: positive) |
| 04 | Planar graph: vertex merging, intersection splitting, overlaps | done |
| 05 | Face (closed region) extraction | done (awaiting evaluation) |
| 06 | House validator + hints | |
| 07 | Turn protractor | |
| 08 | Distance guide (drag handle) | |
| 09 | Geometric assistance (alignment with existing references) | |
| 10 | Decoration | |
| 11 | Animation engine + house reward scene | |
| 12 | Persistence + My World + house lights | |
| 13 | Intro/flow screens, catalog shell | |

## Open design questions (decide when their increment arrives)
- Distance input UX and whether to help the child *reach* aligned points (affects 08/09 and closure tolerance).
- Validator must handle doors/windows that split or sit inside the square (cycles/outlines, not just minimal faces).
- Should an overhanging roof (eaves) be accepted? GDD's 5% joint rule currently rejects it.
- UI language for the kids' text (English/Spanish) — use a simple strings module.
