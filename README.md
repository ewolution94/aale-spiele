# Aale Spiele

The games our afternoon meeting plays, on one page, and a button that picks one. Live at
[aale-spiele.ewolution.cloud](https://aale-spiele.ewolution.cloud).

- **"Was spielen wir?"** The draw spins a reel through the games like a slot machine and lands on
  one; a ring in that game's colours runs out through the dot field behind the page. "Let's go"
  opens the game in a new tab, "Again" draws a different one (never the same twice in a row).
- **All games at a glance:** skribbl.io, Gartic Phone, Codenames, Travle, Impromptu, Guess the Price,
  GeoGuessr, CurveCrash and HaxBall, in the order the team listed them, with our own beside them
  (Kritzle, CDNMS, Schätzle, CurveExtreme, the card and dice games). Each card
  says in a sentence how the game plays, what kind it is, and whether it's every player for
  themselves, teams, or everyone together. GeoGuessr is marked as needing an account.
- **Filter by kind:** Creative, Guessing, Geo, Action. The draw only picks from what the filter
  shows. It starts at "All" on every visit.
- **Each game has a tile** drawn like the ewolution app icons (the Field set): the game's colour as
  the ground, one mark, and one dot. They're our drawings, not the games' logos.
- **German and English**, following the browser until you switch in the footer; light and dark
  follow the system until you use the toggle.
- **Installs to a home screen** and works offline: the games ship with the page.

## How it works

There's no state of its own. `src/lib/games.ts` is the list; Folio's `reel-strip.js` draws a game and
builds the reel's strip (pure functions, tested in Folio). The server serves the built page, forwards Census's
beacon, and takes the games' order and on/off from Dashboard.

- **Dashboard** (dashboard.ewolution.cloud, the owner's control center) turns each game on or off and
  puts them in order. The build writes the manifest from `games.ts` (`src/lib/family.ts` →
  `dist/ewo.config.json`), so a new game shows up there with its next deploy. The server announces it
  and asks for the values every 15 s with an ETag (Folio's `config-server`), puts them into the page as
  a JSON block (`#ewo-config`), and `src/lib/config.ts` shows the games they leave on, in their order;
  a kind with none left drops out of the filter. Until Dashboard answers, or while it's down, every
  game shows in `games.ts`'s order, exactly as before. Never part of `/healthz`. It also sets the
  language and theme a device that hasn't picked one starts from (the family's, or Aale Spiele's own:
  `src/lib/defaults.ts`, and `public/boot.js` before first paint); a choice made on the device wins,
  and with nothing set it's the browser's language and the system's theme, as before.
- **`/games.json`** is that same list with each game's tile drawing (name, address, colours, mark),
  for Atrium's tile.

- **The reel** is Folio's `<ewo-slot-reel>` (since 2026-10-21; the randomiser uses it too), one row tall. A
  draw fills it with a strip of about 20 games that starts at whatever the window shows and ends on the
  winner; the reel pulls back a little, runs through it (blurred at full speed), passes the winner by a
  third of a row and settles back, and a sheen crosses it as the winner gives a little hop. Only a
  transform moves, on the compositor; with reduced motion it lands at once.
- **The background** is Atrium's dot field (`src/lib/field.ts`): it draws only while the pointer
  moves or a ripple runs, never on scroll, and ignores touch moves.
- **The "Let's go" button** takes the game's colour, darkened until its label has 4.5:1 contrast
  (`buttonColor()`, checked for every game in the tests).
- **Visit counts** go to [Census](https://github.com/ewolution94/census), the self-hosted counter on
  the NAS: no cookies, nothing stored on the device. `server/census.mjs` forwards `/_e.js` and `/_e`
  to it over the shared Docker network, adding only `X-Site: aale-spiele`. Without
  `AALE_SPIELE_CENSUS` (local runs) the forwarder answers with an empty beacon and counts nothing.

## Run it

```bash
npm install
npm run dev          # http://localhost:5620 (5600 is the NAS port)
npm run check        # svelte-check / TypeScript
npm test             # unit tests: the games, the draw, Dashboard's manifest and values, the Census forwarder (Node 24+)
node ../folio/e2e/run.mjs aale-spiele   # the browser tests (tests/e2e/app.mjs), local only, with Folio's checkout next door
npm run build && npm start   # production server on :8080 (or --port 5621)
```

## Deploy (NAS)

This mirrors Cantina and Atrium:

- `ci.yml` runs the typecheck, the tests and the build, then smoke-tests the production server.
- `docker-publish.yml` gates on `ci.yml`, then pushes `ghcr.io/ewolution94/aale-spiele:latest` for
  amd64 and arm64.
- The shared Watchtower picks the image up. With this setup, a push to `release` is the whole deploy.
- The NAS runs `deploy/portainer-stack.yml`, on port **5600**.
- The stack joins the external Docker network `ewolution`, where Census listens as `census:4901` and
  Dashboard's apps' port as `dashboard:8081`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` / `--port` | `8080` | Listen port |
| `HOST` | `0.0.0.0` | Listen address |
| `AALE_SPIELE_CENSUS` | off | Census's ingest origin, `http://census:4901` on the NAS |
| `DASHBOARD_URL` | off | Dashboard's apps' port, `http://dashboard:8081` on the NAS: the games on and off and in order, and the language and theme a device that hasn't picked starts from (the family's, or Aale Spiele's own), and the feedback button's relay (`server/feedback.mjs`). Off or down: every game, and the built-in language and theme, as before |

## Project layout

```
server/server.mjs         static files + security headers, no dependencies
server/census.mjs         forwards /_e.js and /_e to Census (visit counts)
src/lib/games.ts          the games: links, texts (DE/EN), kinds, tile colours
src/lib/family.ts         Dashboard's manifest and Atrium's tiles, built from the games
src/lib/config.ts         the games Dashboard leaves on, in its order
src/lib/defaults.ts       the language and theme: the device's choice, else Dashboard's, else built-in
src/lib/glyphs.ts         each game's mark (64-unit SVG)
src/lib/field.ts          the dot field and the draw's ripple
src/components/           Picker (the draw), Games + GameCard, Tile, Bar, Footer
public/sw.js              offline shell
brand/                    the eel mark and app icons (public/icons/ is rendered from them)
vendor/ewo/               Folio's tokens, fonts and elements (npm run vendor -- aale-spiele in Folio)
```
