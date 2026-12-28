> Current release candidate: **1.1.1**. Use README.md and publish/1.1.1/ for current files; the earlier sections below describe historical builds and test findings.

# Encore at the End of the World — CrazyGames relaunch plan
**Review:** 2026-12-29. **Status:** Proposed (no gameplay/source changes or submission performed).  
**Target:** A substantially improved new submission when submissions reopen, not a minor patch. January 10 is the earliest date supplied by the developer, not a guarantee of acceptance.

## 1. Baseline and diagnosis

| Metric | Desktop | Mobile |
|---|---:|---:|
| Basic Launch score (required 9/15) | 4/15 | 4/15 |
| Average playtime | 3:20 | 2:40 |
| D1 retention | 1.88% | 0.66% |
| Conversion to gameplay | 43.47% | 17.31% |

CrazyGames defines conversion as a visit leading to at least one minute of play, not simply pressing Play. The three metrics were supplied by the developer; they do not identify causation. Mobile conversion is only ~40% of desktop conversion. Both platforms have a large D1 problem. Official [Basic Launch metrics](https://docs.crazygames.com/resources/basic-launch-metrics/) describes strong titles as often reaching 10+ minutes, 10–15% D1, and 80%+ conversion; these are benchmarks, not guaranteed scoring thresholds. [Resubmission FAQ](https://docs.crazygames.com/faq/) requires clear improvements rather than small changes.

### Verified local baseline (current packaged dist/crazygames/index.html, 117,604 bytes; ZIP 43,287 bytes)
- Isolated Chrome on the existing PC; local HTTP, mocked SDK with immediate initialization, clean storage, no network/platform analytics, no actual phone/iOS. Desktop 1366×768, mobile landscape 812×375, portrait 390×844. Keyboard D and real emulated touch drag moved the player in all three cases. No JS errors in these runs. First playable state observed in ~0.24–0.45 s under those conditions, not representative of slower networks or the live CrazyGames iframe. Early frame time median ~5.6 ms on this particular desktop; not a mobile-performance guarantee.
- [Desktop opening](review/2026-12-29/desktop-opening.png): player is tiny in a mostly empty arena; simultaneous control flyer, sequencer, two large HUDs, venue banner and tip. Six controls are exposed before the player has a reason to use them.
- [Landscape opening](review/2026-12-29/mobile-landscape-opening.png): same information overload; joystick region is obscured by static flyer and the tip competes with action buttons. No obvious immediate enemy objective.
- [Portrait opening](review/2026-12-29/mobile-portrait-opening.png): overlapping HP/BPM/timer and clipped control/tip text. Game is declared landscape; verify real CrazyGames rotation behavior and either support portrait properly or provide a clean rotate-to-play state, not broken gameplay.
- **Confirmed blocker:** [Mobile shop](review/2026-12-29/mobile-shop.png): twelve cards in four rows at 812×375 extend below the bottom; the PLAY LAUNDROMAT button overlaps the last row and obscures purchases. Reproduced by entering the shop state with synthetic values. This may prevent continuation even when a player beats venue 1.
- [Grid](review/2026-12-29/mobile-grid.png) and [first-card-style screen](review/2026-12-29/mobile-card.png) fit at initial small grid/three sample cards, but the fixed instrument list/rack and expanding grid need stress tests; the deck can overwhelm novices.
- Three exploratory accelerated simulations (not player telemetry, randomized, steering in a simple square, selecting first card) produced first kill at ~7–19s and first card at ~15–22s. Desktop simulation died at ~82s, landscape survived 126s with 19 HP, portrait died ~58s. These are only three samples, not balance statistics; the opening can be unfriendly to novice movement and early upgrade choices. One-minute conversion is particularly vulnerable.
- Source evidence: game/js/18-main.js, 19-platform.js, 17-screens.js: initial SDK script is synchronous, init waits up to 6s, first visit auto-starts after ready. 05-run.js: increments META.runs immediately; opening timer and enemies begin even if the player hasn't deliberately started (8s timeout). A reload after a brief accidental visit therefore loses auto-intro. 05-run.js/17-screens.js: in-progress save occurs only on reaching the shop after a 180s song and boss; no first-venue checkpoint. 11-shop.js: Fame earned at death/victory, and the existing daily bonus is mostly a title/end-screen message rather than a fresh gameplay objective.
- game/js/19-platform.js: SDK gameplayStart/Stop needs a truthful real-gameplay lifecycle; title/loading/ad/pause should not count. Review the frozen grid behavior and Basic Launch ads disabled; offer no unusable rewarded-ad UI in Basic Launch. Avoid manipulating metrics.
- Existing work to preserve: distinctive riso art and beat-driven instruments, upgrade cards, seven venues, synergies, shop, gamepad controls, pause/freeze, existing daily reward and local/SDK saves. Prior REPORT.md already documents early auto-start, easier XP and daily bonus; repeating only those same tweaks is insufficient.

## 2. P0 — redesign the opening and mobile flow (days 1–4)
### 2.1 Playable onboarding, not a wall of instructions
| Time | Experience |
|---|---|
| 0–3s | Offer a single obvious action: "MOVE TO THE BEAT" / "Drag to move". Show objective "Survive the encore", HP, timer, clearly visible drummer and a nearby target. Responsive mini overlay or direct intentional input; no full menu. |
| 3–10s | Script a few safe enemies near the player; immediate beat-triggered hit and pickup. Make aim intuitive; provide a temporary beginner-friendly auto-target assist if needed. |
| 10–20s | Guarantee a meaningful first choice: visibly different instrument (e.g., bassline, hi-hat or choir) or survival upgrade. Automatically place it and demonstrate the effect. No hidden mandatory grid step. |
| 20–45s | Teach Accent only when a highlighted downbeat arrives, optionally allow forgiving timing; then introduce Tempo. |
| 45–90s | Deliver a real mini-encore objective and a small boss, a win/reward and a clean follow-up to the normal tour. Use a shortened first encounter and early checkpoint, while keeping the later seven-venue identity. |

First-session difficulty should be intentional, not just reducing every enemy. Preserve a challenge for returning players and optionally offer a harder tour. Remove the requirement to try four advanced controls before the tutorial disappears; give contextual one-line hints, optional Help, a replay tutorial button. Make visible health, danger, pickup, win condition, next reward. Start the timer/spawns when the player truly starts; don't mark the first run complete until meaningful interaction. Keep gameplay immediate, not a long intro.

### 2.2 Mobile UI and usability
- Landscape HUD: compact health/level on one line, objective/timer top center, hide secondary BPM/Hype until introduced. Keep the play area clear, put the floating thumb joystick where the player touches, two primary large action buttons initially. Reveal advanced controls progressively. Minimum ~44 CSS px touch targets (with appropriate spacing), safe-area insets and no competing hit areas. No lengthy text tips or huge obscuring banner.
- Shop: use responsive two-row pages or vertical scrollable/paginated compact cards, not overlapping canvas coordinates; fixed bottom Continue/Play action outside cards. All 12 items reachable, price readable, purchase and next venue are independent.
- Grid: responsive/paginated stats/rack with tap-select/tap-place as alternative to drag. Zoom or scroll for large grids; clear close button. Card screens show plain-language effect, first-pick recommendation and visually distinct results; avoid consecutive modal spam with consolidated level-up choices when appropriate.
- Pause, Options, Help, Title, Death, Map, Shop and Victory: test every button and letter at 360×640, 390×844, 640×360, 667×375, 812×375, 844×390, 1024×768, 1366×768. For unsupported orientation, show explicit rotate guidance without reporting gameplay. Test real Android Chrome and iOS Safari/CrazyGames Preview and rotate during play; guarantee reflow and no reset. Track safe keyboard/gamepad alternative.
- Improve visual hierarchy without abandoning the riso style: less noisy background under action; distinct enemy/player silhouettes and higher-contrast projectiles, pickups, health, attack feedback. Keep title typography for the cover, not constantly across the center of the battlefield.

## 3. P1 — gameplay depth and real reasons to return (days 3–8)
- Build a deliberate short first run: a 60–90s starter encore with a clear mini-boss, then normal 2–3 minute songs. Reward each venue with visible new unlock and choice. Target immediate first hit (<10s), meaningful first upgrade (<20s), first short win (60–90s), next venue immediately accessible. These are proposed design acceptance targets, not measured results.
- Calibrate first-venue difficulty using multiple seeded runs, no-damage/idle/spammer/newcomer and competent behavior, not just invincible bots. Ensure accessible first clear, no abrupt spawn/damage spike and enough breathing room to read cards. Progression should be visible rather than frequent disruptive menus. Boss attacks telegraph clearly and every hit feels synced to the beat.
- Persist progress at safe checkpoints before the first boss, on each venue clear, after purchases, and on background/exit using a versioned validated snapshot; preserve existing saves and test restart/continue vs replay. Do not save every frame. If full mid-wave save is complex, make checkpoint restart explicit and retain already-earned permanent rewards without duplication. The current save only after entering the Merch Tent is too late for a 2–3 minute player.
- Keep the daily Fame reward, but add a **Daily Setlist** (a new deterministic challenge/build objective each calendar day, e.g. beat a short encore with a given instrument). Provide a meaningful earned instrument/preset/visual reward and personal records. Make the goal visible on title/end screen, no forced login, no punitive streak. Add an instrument collection/synergy journal with discovery and clear next unlock. Let genuine user actions unlock rewards; no reward spam/manipulative notifications.
- Optional once the core is sound: unlockable venue modifiers/challenge mode, end screen "Next unlock: ..." and instant rematch without unnecessary menus. Don't prioritize more venues, skins, ads or leaderboard before baseline UX is solved.

## 4. P1 — technical and release readiness (days 7–10)
- Initial load: packaged file is already tiny. Check actual SDK behavior at CrazyGames Preview, offline/slow network, blocked SDK/error/timeout. Make a real visible first frame and input available quickly; avoid delaying for nonessential options. Report gameplay events truthfully; ensure no dark-pattern calls or fabricated plays, no Basic Launch ads. Check current official [technical requirements](https://docs.crazygames.com/requirements/technical/).
- Profile mobile real devices during dense late waves: adaptive DPR/visual effects, screen-shake/flash setting, expensive grain/halftone passes scaled down on weaker devices. Keep 30 FPS minimum on tested low/mid-tier phones and target 60; sample p95 and sustained frame time. Do not fix the reported retention problem by guessing network speed from the small APK/ZIP.
- Tests: real fresh browser/SDK preview; keyboard/touch/gamepad; first input/first enemy/kill/upgrade and boss; all UI states, save/resume/reload at early progress, death, rewards, shop purchases and old save migration. Ensure no crashes with blocked/disabled ads and no double rewards from reload. Check compressed build and source against original; fix broken script reference "npm run check" (tools/check.mjs missing in current folder) and create repeatable tests with isolated fixtures.
- Local playtest with 8–12 people unfamiliar with the game if practical (both desktop/mobile). Record time to first movement, first kill/card, first clear, exits and reason. Use anonymous aggregate observations only with consent, no personal info or fake plays. Compare to original using same tasks. Ask them to return the next day voluntarily and see whether the new daily challenge is compelling.
- Prepare updated covers and 15–20s previews showing actual fast-paced gameplay/first reward (not title art first for most of the clip; follow platform media requirements). Check current CTR data rather than assuming cover is the main problem. Document each major change and before/after screenshots for the new submission.
- Suggested internal gates before resubmission (not platform promises): no clipped UI or offscreen required controls; first play <3s on local/normal network and <10s under test conditions; most fresh testers understand movement and the goal within 10s unaided; clear first mini-encore and understand the next objective; meaningful save/return verified; no console errors, no task-blocking regressions. Aim toward official performance benchmarks but do not guarantee 9/15 until real platform data.

## 5. Execution order
- Days 1–3: mobile layout + first-session/hud redesign, first minute playability.
- Days 4–6: first mini-encore, reward pacing, safe checkpoint and resume.
- Days 7–8: Daily Setlist + collection/next unlock; balance pass.
- Days 9–10: real device/preview, regression and playtests, polish, updated assets, change log.
- Jan 10 or later: submit as NEW only after meaningful changes and testing. Do not use the expired Basic Launch restart. If quality gates aren't met, delay rather than waste a submission.

**No source edits, builds, live deployment, or new submission were made during this review.** 


## 6. Implementation status — 2026-12-29 (local release candidate)

- [x] New intentional Play screen; compact onboarding with contextual move/collect/Accent/Tempo/Grid hints.
- [x] 90-second first Encore: approachable enemy introduction, initial protection, auto-target assist on directional instruments only in the first venue, first meaningful instrument/regen card, smaller starter boss, first clear healing and royalties. Later venue lengths and original core mechanics preserved.
- [x] Responsive HUD, menu/title, cards, pause/options, help, results, route selection, collection, shop pagination with pinned Play button, and small-screen sequencer pagination/tap-select. The camera keeps the player away from the hidden bottom HUD around world edges. Original larger desktop drag/keyboard sequencer retained when it fits.
- [x] Version-2 checkpoints (play, route, shop, after purchases/cards, 12-second cadence during safe gameplay); save on background/exit; boss resumes from a safe pre-boss checkpoint. Legacy version-1 shop save remains readable. Separate daily/tour checkpoints, daily bonus and journal persist.
- [x] Daily Setlist rotates deterministic starting instrument/BPM based on local day, distinct run, one 25-Fame daily completion reward; collection records actual owned instruments and synergies, next unlock visible. No forced login or ads in Basic Launch.
- [x] SDK async loading with bounded init, genuine gameplayStart only after intentional Play, stop during grid/pause/ads; title/idle does not count. Mocked SDK tests and offline itch build; actual CrazyGames Preview and live SDK conditions remain to verify.
- [x] Adaptive DPR/late-wave LOD and softened floor; no measured low-end physical-device performance claim.
- [x] New repeatable npm run check: 8 viewport sizes, no console errors, first action/keyboard and touch movement, first kill/card/normal simulation clear, shop purchase and page navigation, play next venue, pause/grid freeze, checkpoint resume, daily reward no duplication and separate normal checkpoint, legacy v1 migration. First kill ~2.09–2.74s, first upgrade ~9.20–11.94s, first clear ~68.89–80.41s in eight accelerated local exploratory runs. These are not real player metrics. Logs and after images in review/2026-12-29-relaunch.
- [x] Fresh CrazyGames and itch ZIP builds created; no upload or release to CrazyGames performed.
- [ ] Actual Android Chrome, iOS/Safari and CrazyGames Preview, real-device performance and rotation, 8–12 unfamiliar human playtesters and genuine D1 observations; these cannot be established by PC emulation. Complete before the new submission, delay if gates are not met.
- [ ] Verify current portal availability on or after Jan 10; submit as a new application only after quality gates and owner review.


- [x] Two updated silent 16.4-second real-gameplay previews, 1920×1080 and 1080×1620 (2:3), each below 50 MB. Existing three compatible illustrated covers retained because no CTR evidence justifies discarding them.

## Android physical-device QA — 2026-12-29 — 1.1.1

- Tested the actual CrazyGames ZIP build on the connected V2025 Android 13 handset in Chrome via ADB reverse (isolated localhost test origin), with genuine SDK Local environment. No production traffic or engagement metrics generated.
- Portrait: 392 x 728 CSS pixels, device pixel ratio 2.75. Real-time automated touch run: first kill ~3.63 game seconds, first upgrade ~9.30; initial two-second requestAnimationFrame sample ~51 FPS. Touch movement, pause, first-boss clear (~71.87 game seconds), shop page navigation, purchase (121 to 61 cash), second venue, save/title/reload/continue verified.
- Discovered and fixed actual browser-chrome viewport mismatch (CSS canvas 840.7 high vs 728.7 visible, clipping bottom buttons); post-fix canvas 728 high. Grid instrument movement and closing then worked.
- Landscape: actual 845 x 248 CSS pixels, Chrome UI reduced usable height. Reworked short-height controls, HUD, title/menus/help/end summary; verified non-overlap, resume, sequencer opening/closing and pause on real rotated device. Restored original portrait rotation lock. Corrected short-height end summary text after visual regression, then passed focused regression again.
- 9 headless viewport regression cases passed, plus final targeted 845 x 248 case. Artifacts/logs in review/2026-12-29-android. Earlier script assertions distinguish unexpected test assumptions (second-venue pending card and original clipped grid) from the final passed check. iOS/Safari and actual CrazyGames Portal Preview still outstanding. No score/retention guarantee.
- Final CrazyGames ZIP SHA256: 630C1F28BC701BC8CC3B6C9B05B90B1017D3A7F103C6C5B1EC8E15C4A6A0FD0F

