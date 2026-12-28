"use strict";
// ================= UPDATE (PLAY) =================
G.frame = 0;
G.beatPulse = false;
G.drag = null;
function updatePlay(dt) {
  const R = G.run;
  if (kp("Escape") || kp("KeyP") || kp("T_pause")) {
    if (R.ctl) R.ctl.pause = true;
    G.state = "pause";
    return;
  }
  // first-game controls card: remember which inputs the player has tried
  if (controlsActive()) {
    const u = (R.ctl = R.ctl || {});
    if (P.moving) u.move = true;
    if (keys.Space || keys.T_acc) u.acc = true;
    if (keys.KeyQ || keys.KeyE || keys.T_slow || keys.T_fast) u.tempo = true;
    if (keys.KeyR || keys.T_drop) u.drop = true;
    if (G.gridOpen) u.grid = true;
  }
  if (kp("Tab") || kp("KeyG") || kp("T_grid")) {
    G.gridOpen = !G.gridOpen;
    G.kpick = null;
    G.drag = null;
  }
  // the grid editor pauses the game completely while it's open
  if (G.gridOpen) return;
  const sdt = dt;
  if (keys.KeyQ || keys.T_slow) R.bpmOff -= 24 * dt;
  if ((keys.KeyE || keys.T_fast) && !(R.ampT > 0)) R.bpmOff += 24 * dt;
  R.bpmOff = clamp(R.bpmOff, -30, 45);
  // ---- AMP HEAT: the red zone can't be held forever ----
  // above +15 BPM the amp heats up (faster the higher you push it); at 100 it blows:
  // tempo slams down, half the Hype is lost, 15% HP burns, and the tempo is locked for 6 s.
  R.heat = R.heat || 0;
  if (R.ampT > 0) {
    R.ampT -= sdt;
    R.bpmOff = Math.min(R.bpmOff, -10);
    R.heat = Math.max(0, R.heat - 18 * sdt);
  } else if (R.bpmOff > 15) {
    R.heat += ((R.bpmOff - 15) / 30) * 9 * sdt;
    if (R.heat >= 100) {
      R.heat = 100;
      R.ampT = 6;
      R.hype *= 0.5;
      P.hp = Math.max(1, P.hp - P.mhp * 0.15);
      G.shake = Math.max(G.shake, 18);
      G.flash = 0.3;
      SND.hurt();
      banner("AMP BLOWN!", "TOO HOT FOR TOO LONG · TEMPO LOCKED 6s");
    }
  } else R.heat = Math.max(0, R.heat - (R.bpmOff > 4 ? 4 : 12) * sdt);
  R.bpm = R.baseBpm + R.bpmOff;
  if (R.bpm > R.maxBpm) R.maxBpm = R.bpm;
  const diff = R.bpmOff;
  if (diff > 4) R.hype += (diff / 45) * 16 * sdt;
  else if (diff < -4) R.hype -= 9 * sdt;
  else R.hype -= 1.2 * sdt;
  R.hype = clamp(R.hype, 0, 100);
  if ((kp("Space") || kp("T_acc")) && P.stun <= 0) tryAccent();
  const hold = keys.KeyR || keys.T_drop;
  if (hold) {
    if (R.dropCharge < 0 && R.dropSteps === 0) {
      if (R.hype >= 100) {
        R.dropCharge = 0;
        ftext(P.x, P.y - 60, "BREAKDOWN...", TEAL, 20);
      } else if (kp("KeyR") || kp("T_drop")) ftext(P.x, P.y - 60, "NEED FULL HYPE", GREY, 16);
    }
    if (R.dropCharge >= 0) {
      R.dropCharge += sdt;
      if (R.dropCharge >= barLen()) {
        R.dropCharge = -1;
        R.hype = 0;
        R.dropSteps = R.cols;
        SND.drop();
        banner("THE DROP!", "EVERY INSTRUMENT · EVERY STEP");
        G.shake = 20;
      }
    }
  } else if (R.dropCharge >= 0) {
    R.dropCharge = -1;
    ftext(P.x, P.y - 60, "DROP CANCELLED", GREY, 14);
  }
  R.songT += sdt;
  R.time += sdt;
  // sequencer clock
  R.stepT += sdt;
  let sd = stepDur(),
    guard = 0;
  while (R.stepT >= sd && guard++ < 16) {
    R.stepT -= sd;
    advanceStep();
    sd = stepDur();
  }
  if (R.step >= 0) {
    const bp = (R.step + R.stepT / sd) / R.cols;
    const bi = R.bar * 4 + Math.floor(bp * 4),
      hi = R.bar * 8 + Math.floor(bp * 8);
    if (bi !== R.beatIdx) {
      R.beatIdx = bi;
      onBeat(bi);
    }
    if (hi !== R.halfIdx) {
      R.halfIdx = hi;
      if (hi & 1) onOffbeat();
    }
  }
  // player
  let mx = 0,
    my = 0;
  const arw = !G.gridOpen; // with the grid open the arrows drive the grid cursor (WASD still moves)
  if (keys.KeyA || (arw && keys.ArrowLeft)) mx--;
  if (keys.KeyD || (arw && keys.ArrowRight)) mx++;
  if (keys.KeyW || (arw && keys.ArrowUp)) my--;
  if (keys.KeyS || (arw && keys.ArrowDown)) my++;
  if (pad.x || pad.y) {
    mx = pad.x;
    my = pad.y;
  }
  if (touches.joy !== null) {
    const l = Math.hypot(touches.jdx, touches.jdy);
    if (l > 8) {
      mx = touches.jdx / Math.max(l, 50);
      my = touches.jdy / Math.max(l, 50);
    }
  }
  const ml = Math.hypot(mx, my);
  P.moving = false;
  if (P.stun > 0) P.stun -= sdt;
  else if (ml > 0.05) {
    const k = Math.min(1, ml) / ml;
    const spd = P.sp * (1 + 0.08 * (R.spdLv || 0));
    P.x = wx(P.x + mx * k * spd * sdt);
    P.y = clamp(P.y + my * k * spd * sdt, 20, H - 20);
    P.fx = mx / ml;
    P.fy = my / ml;
    P.moving = true;
    P.walk += sdt * 10;
  }
  if (R.calm && (P.moving || R.songT > 8)) R.calm = false;
  if (R.regen && P.hp > 0) P.hp = Math.min(P.mhp, P.hp + 0.8 * R.regen * sdt);
  if (P.inv > 0) P.inv -= sdt;
  if (P.accFx > 0) P.accFx -= dt;
  if (R.lockT > 0) R.lockT -= dt;
  // encore / clear
  if (!R.bossOn && R.songT >= R.songLen - 30) { saveCheckpoint("play",true); spawnBoss(); }
  if (R.bossOn && !R.shoutDone && R.songT > R.songLen - 31) {
    R.shoutDone = true;
  }
  // Overtime: the song is over but the Encore boss still stands -> it enrages, the Hush keep coming
  if (R.boss && R.boss.a && R.songT > R.songLen) {
    if (!R.overT) banner("OVERTIME!", "THE ENCORE WON'T END UNTIL THE CONDUCTOR FALLS");
    R.overT = (R.overT || 0) + sdt;
  }
  updateTutorial(dt);
  if (R.clearT > 0) {
    R.clearT -= dt;
    if (R.clearT <= 0) {
      venueCleared();
      return;
    }
  }
  gridBuild();
  spawnTick(sdt);
  updateEnemies(sdt);
  gridBuild();
  updateProj(sdt);
  updatePickups(sdt);
  updateParts(sdt);
  if(!R.bossOn && G.state==="play" && R.songT >= (R.nextSave || 12)) { R.nextSave=R.songT+12; saveCheckpoint("play"); }
  G.beatPulse = false;
  if (R.pend > 0 && G.state === "play" && !G.gridOpen && R.clearT <= 0) {
    G.state = "card";
    G.cardT = 0;
    UIF.idx = -1;
    G.card = genCards();
    G.drag = null;
  }
  G.camX = wx(G.camX + wdx(P.x - G.camX) * Math.min(1, dt * 7));
  const vh = VH / G.SC;
  G.camY = clamp(G.camY + (P.y - G.camY) * Math.min(1, dt * 7), Math.min(vh / 4,H/2), Math.max(H/2,H-vh/4));
  for (let i = G.msg.length - 1; i >= 0; i--) {
    G.msg[i].t -= dt;
    if (G.msg[i].t <= 0) G.msg.splice(i, 1);
  }
  if (OPTS.shake <= 0) G.shake = 0;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 40);
  if (G.flash > 0) G.flash -= dt;
}

// ---- First-run tutorial: short contextual tips during the first song, until the first venue is cleared ----
const TIPS_KEY = [
  [1, 7, "MOVE WITH WASD / ARROWS · your instruments fire by themselves, on the beat"],
  [8, 7, "THE PAPER TAPE AT THE BOTTOM IS YOUR SEQUENCER · the pink playhead fires each step"],
  [16, 8, "PRESS SPACE WHEN THE RING FLASHES YELLOW (step 1) = ACCENT: double fire, double size"],
  [26, 7, "Q / E CHANGE THE TEMPO · faster = more shots, more Hush, more Hype"],
  [35, 7, "SNARE, BRASS & CYMBAL FIRE WHERE YOU LAST MOVED · aim by moving"],
  [44, 7, "TAB (or G) OPENS THE GRID · drag instruments around, the game pauses while it's open"],
];
const TIPS_TOUCH = [
  [1, 7, "DRAG ON THE LEFT SIDE TO MOVE · your instruments fire by themselves, on the beat"],
  [8, 7, "THE PAPER TAPE AT THE BOTTOM IS YOUR SEQUENCER · the pink playhead fires each step"],
  [16, 8, "TAP ACCENT WHEN THE RING FLASHES YELLOW (step 1): double fire, double size"],
  [26, 7, "- / + CHANGE THE TEMPO · faster = more shots, more Hush, more Hype"],
  [35, 7, "SNARE, BRASS & CYMBAL FIRE WHERE YOU LAST MOVED · aim by moving"],
  [44, 7, "GRID OPENS THE SEQUENCER · drag instruments around, the game pauses while it's open"],
];
function updateTutorial(dt) {
  const R = G.run;
  G.tip = null;
  if (META.tut >= 1 || R.loop > 0 || R.vi > 0) return;
  G.tutT = (G.tutT || 0) + dt;
  for (const [t0, d, txt] of touchMode ? TIPS_TOUCH : TIPS_KEY)
    if (G.tutT >= t0 && G.tutT < t0 + d) {
      G.tip = txt;
      G.tipA = Math.min(1, (G.tutT - t0) * 3, (t0 + d - G.tutT) * 2);
    }
  if (G.tutT > 60) {
    META.tut = 1;
    saveMeta();
  }
}

