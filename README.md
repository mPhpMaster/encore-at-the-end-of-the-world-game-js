# Encore at the End of the World — 1.1.1

Current release candidate: 29 December 2026. The local build is ready for platform preview; no live update or new submission has been made.

## Platform links

- [Play Encore on Vercel](https://encore-at-the-end-of-the-world-game.vercel.app)
- [Play Encore on itch.io](https://mphpmaster.itch.io/encore-at-the-end-of-the-world)
- [CrazyGames developer portal](https://developer.crazygames.com/) — the public game page is currently unavailable.

## Start here
- **publish/1.1.1/** — exact files for each platform plus copy-ready instructions. Use this folder to avoid uploading old variants.
- **CRAZYGAMES.md** — confirmed form fields, game description, controls and reviewer note.
- **ITCH.md** — existing page update, metadata, screenshots, copy-ready devlog.
- **CHANGELOG.md** — release changes.
- **CRAZYGAMES-RELAUNCH-PLAN.md** — original plan and completed validation.
- **REPORT.md** — historical rebuild findings and dated QA addenda.

## Project structure
- **game/index.html + game/js/** — canonical playable source; 23 modules, one cover-rendering module is development-only. Do not edit dist manually.
- **dist/** — regenerated HTML and compact ZIPs for both platforms. CrazyGames includes SDK v3; itch build excludes it.
- **store/** — current cover/media files. **store/archive/** and **review/** preserve older media, logs, screenshots, and test artifacts; never upload them.
- **src/prototype.html** — original reference prototype, not the current game.
- **.shots/** — historical reference captures.
- **tools/build.mjs**, **tools/check.mjs**, **tools/check-itch-publication.mjs** — current build and test entry points.
- **tools/preview-relaunch.mjs** — original media capture tool; **tools/capture-publication-1.1.1.mjs** captures current release media. Earlier diagnostic scripts (sim, freeze-test, venue-shots, decode-cover) are retained as development references, not release gates.
- **node_modules/** and **pnpm-lock.yaml** — local development dependencies and lockfile. Do not upload them.
- **.claude/** — local tool configuration, not game content. Do not upload it.

## Commands (Windows / Node 22)
```powershell
pnpm install --frozen-lockfile
npm.cmd run build
npm.cmd run check
node tools/check-itch-publication.mjs
node tools/serve.mjs dist/crazygames 8080
```

Preview http://127.0.0.1:8080/. Final physical Android and emulated tests are documented in review/2026-12-29-android; iOS and platform previews still pending. Use actual player testing to measure engagement, not synthetic QA data.

## Discord Activity identity

The Discord-only build shows the authenticated player's display name and username using the Embedded App SDK and the `identify` OAuth scope. Normal browser games never request Discord access. The game remains playable as a guest if authorization is denied or configuration is missing.

Configure `DISCORD_CLIENT_SECRET` in the Vercel project environment (Production and Preview as appropriate), using the application's OAuth2 client secret from the Discord Developer Portal. Never commit it or place it in a client-side variable. Redeploy afterwards. The existing root Activity URL mapping forwards `/.proxy/api/discord-token` to the server-side endpoint. Vercel builds the Discord output with `node tools/build.mjs --discord-only`.
