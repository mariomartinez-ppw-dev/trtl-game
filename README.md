# trtl-game

An educational, creative game for kids inspired by LOGO turtle geometry. Build shapes with simple move and turn instructions, decorate them, and watch your creation come alive in a small persistent world.

**Play the current build:** https://mariomartinez-ppw-dev.github.io/trtl-game/

The project is in early development and grows in small increments. See [`GDD.md`](GDD.md) for the game design.

## Install on your phone
- **Android (Chrome):** open the link and tap *Install app* (or ⋮ → *Add to Home screen*).
- **iPhone (Safari):** open the link, tap *Share* → *Add to Home Screen*.

The game is portrait-only.

## Development
Requires Node.js ≥ 22.12.

```sh
npm install
npm run dev      # dev server, also reachable from your phone on the same network
npm test         # unit tests (Vitest)
npm run build    # production build into dist/
```

Every push to `main` runs the tests and deploys to GitHub Pages.

## Tech
Vanilla JavaScript (ES modules), SVG, CSS, Vite and Vitest. No frameworks, no runtime dependencies.
