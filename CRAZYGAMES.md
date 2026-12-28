# Encore 1.1.1 — CrazyGames submission kit

Portal: https://developer.crazygames.com/
This is a substantial relaunch after the earlier unsuccessful Basic Launch; use a **new submission**, not the expired restart control. The developer's account showed 10 January 2027 as the reopening date; confirm availability in the portal. Do not claim the score will improve.

## Confirmed form settings

| Field | Answer |
| --- | --- |
| Game title | Encore at the End of the World |
| Engine | HTML5 / custom vanilla JavaScript + Canvas |
| Mobile support | Yes |
| Orientation | Both (Portrait and Landscape) |
| Online multiplayer | No |
| Genre | Action |
| Categories/tags if offered | Rhythm, Survival, Roguelite, Bullet Hell, Music, Top-Down |
| Languages | English |
| Progress saving | CrazyGames SDK Data Module (fallback: localStorage; no backend account) |
| SDK audio mute | Yes |
| Ads and purchases | No ads in Basic Launch; no in-game purchases |
| Leaderboards / chat | No online leaderboard or chat |
| Login / backend | None |
| Release version | 1.1.1 |

## Upload files
Use ONLY the versioned folder `publish/1.1.1/CrazyGames/`:
- `encore-crazygames-1.1.1.zip`: game build, with index.html at its ZIP root.
- `cover-1920x1080.png` (landscape)
- `cover-800x1200.png` (portrait)
- `cover-800x800.png` (square)
- `video-relaunch-landscape-1920x1080-upload.mp4` (16.43s, silent, 1920×1080)
- `video-relaunch-portrait-1080x1620-upload.mp4` (16.43s, silent, 1080×1620)
The covers are unchanged original title artwork; the videos are freshly recorded from 1.1.1 at normal speed, open with the matching covers and are below 50 MB.

## Short description (copy)
Survive the silence as the city's last drummer. Build a beat that fights back, collect instruments, and take on rhythm-powered bosses across seven venues.

## Game description (copy)
The city has fallen silent, and you're its last street drummer. Your instruments fire automatically on the beat: kicks create shockwaves, snares scatter shrapnel, brass pierces enemies, and choir notes seek their targets.

Move to survive, collect notes, choose Riff Cards, and build a step-sequencer that turns your rhythm into a weapon. Hit Accents on the downbeat, adjust the tempo to trade safety for power, and discover instrument synergies.

Begin with a short first Encore and easy-to-follow in-game tips. Defeat the first boss, shop for upgrades, and travel through seven venues with escalating challenges. Pick up your run from a saved checkpoint, discover new combinations in the Collection, or return for a rotating Daily Setlist and its first-clear Fame reward. Complete the tour to unlock Infinite Tour.

## How to play (copy)
- Move with WASD or arrow keys. Attacks fire automatically; facing aims directional instruments after the starter venue.
- Space: hit an Accent on the yellow beat. Q/E: change tempo. R (hold): Drop at full Hype.
- Tab/G: open the sequencer; select or drag instruments into cells. 1–3: choose a Riff Card.
- P/Esc: pause. M: mute.
- Touch: drag on the left to move; tap the on-screen controls; tap an instrument and then a grid cell.
- Gamepad: stick to move, A for Accent, B for Drop, LB/RB for tempo, Y for grid, Start to pause.

## Resubmission note (copy for QA/reviewer)
This is a substantially revised version following the previous Basic Launch. The opening now gives players a clear survival objective and contextual instructions, with an accelerated 90-second first venue, earlier enemies and upgrades, a more forgiving first boss, and starter aim assistance. We redesigned mobile controls and responsive menus, corrected real-device portrait viewport clipping and compact landscape button overlaps, improved checkpoint recovery, added a rotating Daily Setlist and collection tracking, and retained the full seven-venue tour. Basic Launch ads are disabled. Both portrait and landscape were tested on a physical Android 13 device and nine browser viewport sizes; the game saves via the SDK Data Module when available. The previous score is historical; player retention has not been remeasured.

## Final QA
- [x] ZIP content, versions, SDK module integration, fallback, and mock lifecycle events checked.
- [x] Actual Android Chrome SDK Local mode, physical portrait and landscape controls, early gameplay, upgrades, first boss, shop, save and restore.
- [x] Nine browser viewport cases including 845×248; final short-height end screen rechecked.
- [x] Three original covers and two freshly rendered silent preview videos validated.
- [ ] CrazyGames Developer Portal Preview, including genuine production-host SDK data and mute settings; test before submitting.
- [ ] iOS/Safari phone, including touch/audio/saving. Local Android and emulation do not establish iOS compatibility.
- [ ] Human playtesting and real D1 metrics after publishing. No score or acceptance guarantee.

Official reference: https://docs.crazygames.com/faq/ and https://docs.crazygames.com/requirements/game-covers/
