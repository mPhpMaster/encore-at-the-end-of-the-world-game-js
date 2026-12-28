> Current release candidate: **1.1.1**. Use README.md and publish/1.1.1/ for current files; the earlier sections below describe historical builds and test findings.

# Encore at the End of the World: rebuild report

**Platform:** Web (HTML5 canvas, vanilla JS, no engine), packaged for **CrazyGames** (HTML5 SDK v3).
**Source:** the playable prototype in the design brief (`src/prototype.html`, kept as the reference).

## What's in this folder

| Path | What it is |
|---|---|
| `game/index.html` + `game/js/*.js` | Readable, editable source (21 modules, ~5k lines; the prototype was 800 dense lines) |
| `dist/encore-crazygames.zip` | **The upload.** `index.html` sits at the zip root (96 KB file, 36 KB zip) |
| `dist/crazygames/index.html` | The same build, unzipped |
| `store/cover-1920x1080.png`, `cover-800x1200.png`, `cover-800x800.png` | Store covers (landscape, portrait, square), rendered at native size |
| `CRAZYGAMES.md` | Submission kit: form answers, description, controls, checklist |
| `tools/build.mjs` | `pnpm build`: minifies, inlines into one HTML file, zips |
| `tools/serve.mjs` | Local test server. Use `localhost` so the SDK runs in local mode |

## Bugs fixed

1. **Bootlegged instruments vanished for good.** If a Bootlegger was still carrying one of your instruments when the song ended, it was deleted along with the enemies. Now it goes back to your rack.
2. **The song could never end.** If the Encore boss outlived the 3:00 timer, the song just kept going and the timer ran past the end. It now goes into **OVERTIME**: a banner shows, the timer reads `OVERTIME +0:12`, the boss attacks faster and more Hush spawn until you kill it.
3. **Accidental Riff Card picks.** A tap or click already in progress when the card screen opened could pick a card without you seeing it, which happened a lot on touch screens. Cards now ignore input for the first 0.35 s.
4. **Frame-rate-dependent physics.** Particle and pickup drag was applied per frame (`*0.9`), so 144 Hz screens behaved differently from 60 Hz ones. It now uses `exp(-k·dt)`. CrazyGames checks this at 60, 144 and 165 Hz.
5. **Touch buttons stayed highlighted** after you lifted your finger, because the cursor position stayed where you last tapped. It's now cleared on touch end.
6. **The pause button overlapped the boss HP bar** on touch, and the GRID button sat on top of the HUD panel. Both buttons moved, and all touch buttons now scale with the screen.
7. **The game didn't pause when the tab was hidden.** It only paused on `blur`. It now pauses on `visibilitychange` as well, mutes audio and releases held keys, so you don't come back to a "stuck" key.
8. **The page could scroll inside an iframe.** The mouse wheel, PageUp/PageDown and Home/End now have their default behaviour blocked, as do the arrow keys, Space and Tab as before.
9. **The venue background was built twice** at the start of every run. Removed the duplicate.
10. **"Quit run" ended the run in one click.** It now asks for a second click to confirm.
11. **The prototype sent a stray `postMessage`** (`gameforge:run`) to the parent page. Removed; the platform layer handles this now.

## Performance (measured in real Chrome at 1920×889)

- **Normal busy play** (venue 4, 250–280 Hush on screen, mid-game build): **5.6 ms per frame, 95th percentile 5.7 ms**. That is the display's refresh rate, with plenty of headroom.
- **Extreme maxed build** (16×10 grid with all 160 cells filled, every stat at 6–10, every pedal ×4, 3,600 live projectiles): about 39 ms per frame. JavaScript time per frame went from about 25 ms to 14 ms. What's left is the GPU drawing the full-screen riso overlays. This build is far beyond anything a normal run reaches.
- The fixes:
  - **Beams scanned all 900 enemy slots, hundreds of times per beat.** They now scan a compact list of active enemies only.
  - **Live-count caps that merge damage instead of losing it.** Past 80 rings or 60 bass waves, new ones merge into a single ring or wave that carries the combined damage. Past 10 trenches, a new trench re-energises the oldest one.
  - **Level of detail.** When more than 1,100 projectiles are on screen, the costly halftone and misregistration passes are skipped.
  - **Cheaper draws.** Crash discs are pre-drawn sprites instead of three arcs each, and bolts are drawn without a save/restore per bolt.
  - **Early exit** when the projectile pool is full.

## Improvements and polish

- **Backing music.** A soft chord pad and sub-bass pulse play every bar in each venue's key, on a 4-bar progression, so the game has an actual song under your instruments.
- **First-run tutorial.** Six short tips appear during the first minute of the first song: move, the sequencer tape, Accent timing, tempo, aiming, and the grid editor. Touch players get their own wording. The tips stop once you've seen them.
- **Gentler opening.** Venue 1 spawns ramp from 40% to 100% over the first 75 seconds. In testing, a bot that only walked in circles died at about 30 seconds on the original curve.
- **Accent timing on touch.** The ACCENT button flashes yellow during the timing window, and touch players get a 25% wider window to make up for tap latency.
- **Contrast on a full screen.** The drummer stands on a paper-white cut-out with a dashed outline, so you can still find yourself when the screen is all ink.
- **Low-HP warning.** The screen edges pulse pink when your HP is low.
- **Gamepad support:**
  - Stick: move
  - A: Accent / confirm
  - B: Drop
  - X: reroll
  - Y or Back: grid
  - LB/LT and RB/RT: tempo down / up
  - Start: pause
  - The D-pad or stick moves through menus.
- **Keyboard and gamepad menus.** Every screen can be driven with the arrows and Enter, and the selected item gets an animated dashed outline.
- **Options** (on pause and title):
  - SFX volume and music volume, in steps
  - Screen shake on/off
  - Mute (the **M** key works anywhere)
  - Settings are saved.
- **"How to play" sheet** on both the title and pause screens.
- **Records:** best score, venues, kills and BPM. They show on the title and death screens, with "NEW BEST!".
- **Continue Tour.** Reaching the Merch Tent saves the run, so a closed tab can pick up where you left off.
- **Better layout on small screens.** The title, shop, map and end screens scale down to 800×450, buttons fit their labels, and the shop centres vertically.
- **More grid hotkeys.** **G** works as well as Tab (Tab can fight with the browser), and the number pad works for cards and the shop.

## CrazyGames integration (`game/js/19-platform.js`)

All calls go through one `PLAT` object, and every call is guarded, so the same build runs on CrazyGames, on localhost (SDK local mode) and on any other host (SDK disabled).

- **Init:** `await SDK.init()`, with a 6-second timeout. `loadingStart` and `loadingStop` wrap the boot.
- **Gameplay events:** `gameplayStart` / `gameplayStop` are sent only when the state actually changes.
  - Level-up cards count as gameplay. Pause, map, shop, menus, ads and hidden tabs don't.
  - A short delay before reporting a change stops the SDK's "throttled" warnings. In testing, the cards popping up made it toggle many times a second.
- **Midgame ads**, at natural breaks only: between venues (before the map) and before "Play again".
  - The game freezes while the ad is requested.
  - Audio mutes on `adStarted` and comes back on `adFinished` or `adError`.
  - If the SDK never answers, the game resumes after 8 seconds.
  - No rewarded ads, so nothing breaks when ads are disabled (Basic Launch) or blocked.
- **`happytime()`:** only when you win the 7-venue tour.
- **Progress save:** the Data module (`SDK.data`), with localStorage as a fallback. Two keys:
  - `encoreMeta`: Fame, perks, records and options.
  - `encoreTour`: the saved run.
- **`settings.muteAudio`:** respected, and it overrides the in-game sound toggle.
- **Mobile detection:** uses `user.systemInfo.device.type`, not touch detection (CrazyGames asks for this).
- **iOS audio:** `AudioContext.resume()` also runs on `touchend`.
- **Store rules:** no external links, no fullscreen button, English only, and `user-select: none`.

## Verified (automated, in the browser)

- **Basics:** enemies spawn; the player moves, takes damage, gains XP and levels up; the card screen opens and the pick is applied.
- **Upgrades stack:**
  - The grid grows from 4×2 to 5×4.
  - Instrument levels go up.
  - Synergies switch on: Earthquake Drop, Machine-Gun Roll, Brass Choir Cathedral, Crash Orbit and Full Band Hit are all reported active.
- **Full run flow:**
  1. The full 3-minute song plays.
  2. The Encore boss spawns at 2:30 and is killed.
  3. The midgame ad overlay shows and the game resumes after it.
  4. The map's Back Alley route works.
  5. The Merch Tent saves the run.
  6. After a reload, the title shows "CONTINUE · LAUNDROMAT" and the run continues into venue 2.
- **Overtime and Bootlegger:** the overtime banner and timer work, and a bootlegged instrument comes back to the rack.
- **Controls and SDK:** pause, grid toggle (Tab and G) and mute all work, and the SDK reports `gameplayStop` while paused.
- **Built file:** the minified `dist` build passes the same checks, with no console errors.

## Update 2026-11-20 (after the first Basic Launch numbers)

The first 55 plays scored 3/15 on desktop and mobile. Most players never started a run (31% desktop, 16% mobile), and those who did left after about 1.5 minutes. Changes:

- **Instant start on first visit:** a brand-new player skips the title screen and lands in the first song.
- **Calm opening on the first run:** the Hush don't spawn until the player moves, or until 8 seconds pass.
- **Easier first song:**
  - Levels 1–4 need 40% less XP, so the first Riff Cards come within the first minute.
  - The player takes 25% less damage in venue 1.
- **Rewarded ads (CrazyGames only, opt-in, on the death screen):**
  - **Revive:** once per run. Full HP, 3 s invulnerability, and nearby Hush are removed. They give no kills, damage or score.
  - **x2 Fame:** doubles the Fame earned this run.
  - Both buttons are hidden when the SDK isn't there (itch.io, ads disabled).
- **itch.io build:** `pnpm build` now also makes `dist/encore-itch.zip`. It is the same game without the CrazyGames SDK.

### Second update, same day

- **Daily reward:** the first visit each day gives Fame that grows with the streak (day 2: +15, up to +40 from day 7). A toast shows it on the title screen. The death screen says how much tomorrow's bonus will be. The aim is to raise D1 retention, which was 0%.
- **Grid editing without a mouse:** with the grid open, the arrows (or D-pad) move a cursor, ENTER (or pad A) picks up and places, and DEL or X sends an instrument to the rack. With the grid open, the arrow keys no longer move the player; WASD still does.
- **Phone layout (checked at 812×375 with touch events):**
  - The GRID and pause buttons now sit below the HP panel.
  - On the end screen, the score line, the rewarded-ad row and the daily tip no longer overlap.
  - Drag-to-move, ACCENT and GRID all respond to touch.

### Instrument icons

- `game/js/21-icons.js` adds hand-drawn vector pictograms. Each one is drawn once into an offscreen canvas and reused every frame.
  - The 7 instruments: kick drum, snare, hi-hat, bass guitar, trumpet, singer, crash cymbal.
  - The 5 upgrade stats: volume, reverb, echo, distortion, harmony.
  - Adding a step or a track.
- The icon now shows next to the letter on:
  - the sequencer tape
  - grid editor cells
  - the rack
  - the dragged or carried piece
- Riff Cards show a picture in the coloured header:
  - New instrument: the instrument.
  - Upgrade: the instrument with a badge for the stat.
  - Grid expansion: a grid with the new column or row highlighted.

### Icons restyled + first-game controls card

- **Icons redrawn in the game's riso/photocopy style:**
  - Solid ink cut-outs with paper knock-outs.
  - A misregistered second colour underneath, picked to contrast with the tile (teal under pink, pink under teal or yellow).
  - Seeded speckle and scan-line grain.
  - The cards put a halftone disc behind the picture.
- **Controls card on the left side:**
  - **When it shows:** during the first venue, until the player has tried move, accent, tempo and grid.
  - **What it lists:**
    - every input, with printed key caps
    - a different set for keyboard, gamepad or touch
    - a tick for each control the player has tried
    - a pulsing highlight on the next one
    - on touch, a yellow ring around the matching on-screen button
  - **When it goes:** it fades out 3 s after the last one, and `META.ctl` stops it showing again.
  - **Layout:** on phones the centre tip banner shrinks to fit between the card and the touch buttons.

### Difficulty rebalance (measured with `node tools/sim.mjs`)

**The problem.** In song 1, about 60 Hush were on screen within 30 s. By the end of venue 1 the player was level 34. A tester reached level 35 with 4,080 kills and nothing could touch them, so the later venues felt easy.

**What changed:**

- **Song 1 builds up one by one.**
  - Hush packs grow from 1 to 10 over the first ~100 s.
  - The spawn ramp is capped at 80%.
  - XP is doubled until level 10 so upgrades keep pace.
- **Later venues scale harder.** Per venue:
  - enemy HP +85% (was +60%)
  - speed +5%
  - contact damage +15%
  - spawn growth +1.3 (was +0.9)
- **XP curve.** It is the same up to level 12, then gets much steeper (extra `(L-12)^1.9`).

**Bot results (circle-walking, first card, no shop):**

| | Before | After |
|---|---|---|
| Song 1, 0–30 s, average on screen | 61 | 7 |
| Song 1, 30–60 s, average on screen | 162 | 36 |
| Level at the end of venue 1 | 34 | 24 |

Damage per minute now rises from venue to venue instead of resetting to near 0 at the start of venue 2.

`tools/sim.mjs` runs the game headless in Chrome with no rendering and prints these numbers per 30 s window.

### Full freeze on pause, cards and grid

These now stop the game completely:
- pause
- the level-up Riff Card screen
- the grid editor (Tab or G), which used to run time at 20%

What freezes:
- **The world.** A separate world clock (`G.wt`) only advances during live play, so enemy, boss, beat-ring and player animations stop with it.
- **Screen shake and enemy jitter.** These are switched off on frozen screens. Before, a shake that was still running when you paused kept trembling forever.
- **The backing music.** It is cut on the music bus and comes back on resume.

`node tools/freeze-test.mjs` checks all three in headless Chrome. It checks that the song timer, sequencer, enemy positions and HP don't change over 3 s frozen, and that everything resumes afterwards.

### Venue looks, economy, amp heat, perks

- **Each venue has its own look** (`VLOOK` in `03-art.js`): a paper colour, an ink pair for the torn flyers, a floor pattern, and the venue's signature shapes at 30% opacity (was 16%).

  | Venue | Floor |
  |---|---|
  | Subway | tiles |
  | Laundromat | chequered lino |
  | Rooftop | gravel |
  | Night market | lantern strings |
  | Cathedral | water ripples |
  | Stadium | pitch lines |
  | Radio tower | signal waves |

- **Economy: royalties are scarce, and spending is how you get strong.**
  - Coin drops went from 32% to 4.5%, and drop further each venue (÷(1+1.2·venue)).
  - The Encore boss is the big payday.
  - Shop prices rise 25% per venue.
  - New big-ticket items:
    - EXTRA STEP: $140, ×1.7 per copy
    - EXTRA TRACK: $180, ×1.75
    - SESSION PLAYER (new instrument): $110
    - ROADIE (HP regen): $70
    - MAGNET STRAP (pickup range): $45
  - The bot now ends venue 1 with about $265 (was $963), and later venues bring in about $650 and $970.
- **Amp heat (the max-tempo exploit):**
  - Above +15 BPM the amp heats up, faster the higher you push.
  - At 100% the amp blows:
    - tempo forced to −10
    - tempo locked for 6 s
    - half the Hype lost
    - 15% HP lost
  - At max tempo it blows after about 12 s.
  - A gauge appears under the Hype bar once heat builds.
- **Perk cards:**
  - ROADIE: +0.8 HP/s regen
  - MAGNET STRAP: +35% pickup range
  - STAGE SNEAKERS: +8% speed
  - THICK SKIN: +15 max HP
  - Each has its own riso icon.
- **Death-spiral fix:**
  - At most a third of the band can be bootlegged at once.
  - Silencers can never mute the last playing track.
  - Before, both together could leave the player with no weapons at all.
- **Tests:**
  - `tools/freeze-test.mjs` now also checks the amp blow-out and regen.
  - `tools/venue-shots.mjs` renders every venue, the shop, the perk cards and the heat gauge to `.shots/`.

## Not done / needs you

- **Gameplay video.** CrazyGames asks for 15–20 s at 1080p, both landscape and portrait. Recording it needs a screen capture of real play.
- **Not tested on a real phone or on Safari.** Touch was checked by emulation at 800×450.
- **Grid editing has no gamepad control.** Gamepad players can play fully, but dragging instruments between grid cells still needs a mouse or touch.
- **Balance is the prototype's,** apart from the gentler opening and overtime. Late venues ramp hard by design.

## Release candidate 1.1.0 — Dec 29 relaunch

Implemented substantially new first-session flow and responsive screens, rather than repeating the earlier launch tweaks. See CRAZYGAMES-RELAUNCH-PLAN.md for evidence and detailed checklist. Original project backup is outside the project beside it (encore-backup-relaunch-20261229-002516).

The build preserves the original sequencer/music/instrument mechanics and seven-venue tour. The first encore now targets 90 seconds with a starter boss at 60 seconds, scripted accessible opening enemies, guaranteed meaningful first upgrade choices and starter aim assist. Later songs remain 180 seconds. Title uses a genuine Play click/key, not silent auto-start. Small screens show compact HUD and progressive controls, accessible shop pages with fixed continue, paged sequencer with tap-to-place, cards, pause, guide, results and journal. Daily Setlist rotates an instrument and BPM each day, with separate save and one 25-Fame first-clear reward. Safe checkpoint snapshots are versioned and preserve prior shop saves. Basic Launch has no ad prompts; the SDK adapter still includes the monetization machinery for later eligible Full Launch.

Validation: npm run build and npm run check passed on 8 viewports in isolated desktop Chrome with mocked SDK. Automated exploratory steering cleared the first Encore in roughly 69–80 seconds; kill and first card timings improved substantially. Tests confirmed purchases, next venue, pause/grid freeze, early checkpoint, old-save migration, daily reward once, and normal/daily save isolation. No errors. This does not establish real users' performance, true conversion or D1 retention, mobile hardware FPS, actual SDK/Preview behavior or CrazyGames approval. Real devices and human playtest before resubmission are required. No external publishing.

## Android physical-device QA — 2026-12-29 — 1.1.1

- Tested the actual CrazyGames ZIP build on the connected V2025 Android 13 handset in Chrome via ADB reverse (isolated localhost test origin), with genuine SDK Local environment. No production traffic or engagement metrics generated.
- Portrait: 392 x 728 CSS pixels, device pixel ratio 2.75. Real-time automated touch run: first kill ~3.63 game seconds, first upgrade ~9.30; initial two-second requestAnimationFrame sample ~51 FPS. Touch movement, pause, first-boss clear (~71.87 game seconds), shop page navigation, purchase (121 to 61 cash), second venue, save/title/reload/continue verified.
- Discovered and fixed actual browser-chrome viewport mismatch (CSS canvas 840.7 high vs 728.7 visible, clipping bottom buttons); post-fix canvas 728 high. Grid instrument movement and closing then worked.
- Landscape: actual 845 x 248 CSS pixels, Chrome UI reduced usable height. Reworked short-height controls, HUD, title/menus/help/end summary; verified non-overlap, resume, sequencer opening/closing and pause on real rotated device. Restored original portrait rotation lock. Corrected short-height end summary text after visual regression, then passed focused regression again.
- 9 headless viewport regression cases passed, plus final targeted 845 x 248 case. Artifacts/logs in review/2026-12-29-android. Earlier script assertions distinguish unexpected test assumptions (second-venue pending card and original clipped grid) from the final passed check. iOS/Safari and actual CrazyGames Portal Preview still outstanding. No score/retention guarantee.
- Final CrazyGames ZIP SHA256: 630C1F28BC701BC8CC3B6C9B05B90B1017D3A7F103C6C5B1EC8E15C4A6A0FD0F

