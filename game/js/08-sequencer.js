"use strict";
// ================= SEQUENCER =================
function silencedRow(r) {
  return G.run.silenced[r] > G.run.bar;
}
function advanceStep() {
  const R = G.run;
  R.step++;
  if (R.skip > 0 && R.step > 0) {
    R.skip--;
    R.step++;
    ftext(P.x, P.y - 60, "SKIP!", GREY, 16);
  }
  if (R.step >= R.cols) R.step = 0;
  if (R.step === 0) newBar();
  fireStep(R.step);
}
function newBar() {
  const R = G.run;
  R.bar++;
  R.baseBpm += 0.3;
  R.loopBuf = R.recBuf;
  R.recBuf = [];
  musicBar(R.bar, R.bpm);
}
function fireStep(s) {
  const R = G.run,
    S = R.syn;
  calcSyn();
  if (R.dropCharge >= 0) return; // breakdown: grid goes quiet
  const drop = R.dropSteps > 0;
  const acc = s === 0 && R.accentArmed;
  if (acc) {
    R.accentArmed = false;
  }
  let mask = 0;
  for (let r = 0; r < R.rows; r++) {
    if (silencedRow(r)) continue;
    const row = R.grid[r];
    if (drop) {
      for (let c = 0; c < R.cols; c++) {
        const v = row[c];
        if (v < 0) continue;
        fireInst(v, 1, 1, v === 0 && S.quakeCols[c] ? 16 : 0, rr(-0.3, 0.3), r);
        mask |= 1 << v;
      }
    } else {
      const v = row[s];
      if (v < 0) continue;
      const fl = v === 0 && S.quakeCols[s] ? 16 : 0;
      if (acc) {
        fireInst(v, 1, 2, fl, 0, r);
        fireInst(v, 1, 2, fl | 1, 0.05, r);
      } else fireInst(v, 1, 1, fl, 0, r);
      mask |= 1 << v;
      if (R.recBuf.length < 600) R.recBuf.push(s, v);
    }
  }
  if (R.ped.loop > 0 && !drop) {
    const pw = 0.45 * dim(R.ped.loop),
      lb = R.loopBuf;
    for (let i = 0; i < lb.length; i += 2)
      if (lb[i] === s) {
        fireInst(lb[i + 1], pw, 1, 1 | 2 | (64 * (R.syn.orbit ? 0 : 0)), 0, -1);
        mask |= 1 << lb[i + 1];
      }
  }
  if (acc) accentLanded();
  const v = drop ? 1.2 : 1;
  if (mask & 1) SND.kick(v);
  if (mask & 2) SND.snare(v);
  if (mask & 4) SND.hat(v);
  if (mask & 8) SND.bass(v, s);
  if (mask & 16) SND.brass(v, s);
  if (mask & 32) SND.choir(v, s);
  if (mask & 64) SND.cym(v);
  if (drop) {
    R.dropSteps--;
    G.shake = Math.max(G.shake, 6);
  }
}
function accentLanded() {
  const R = G.run;
  SND.accent();
  ftext(P.x, P.y - 56, "ACCENT!", PINK, 22);
  P.accFx = 0.35;
  if (R.syn.band) {
    fullBand(R.syn.bandN);
  }
}
function fullBand(n) {
  const R = G.run;
  let vol = 0;
  for (let i = 0; i < 7; i++) vol += R.lv[i][0];
  const dmg = 45 * n * (1 + 0.3 * dim(vol)) * (1 + 0.15 * dim(R.ped.fuzz)) * (1 + R.vi * 0.3 + R.loop);
  const vw = VW / G.SC / 2 + 60,
    vh = VH / G.SC / 2 + 60;
  for (const e of EN.items) {
    if (!e.a) continue;
    if (Math.abs(wdx(e.x - G.camX)) < vw && Math.abs(e.y - G.camY) < vh)
      hurtE(e, dmg, wdx(e.x - P.x) > 0 ? 300 : -300, 0, 0.4);
  }
  const p = newP(K_BAND, G.camX, G.camY);
  if (p) {
    p.ml = p.life = 0.9;
    p.mr = n;
  }
  G.shake = 26;
  SND.full();
  banner("FULL BAND HIT!", n + " INSTRUMENTS · " + Math.round(dmg) + " EACH");
}
function tryAccent() {
  const R = G.run;
  const sd = stepDur(),
    bl = barLen();
  const tb = (R.step < 0 ? 0 : R.step) * sd + R.stepT;
  const w = accentWindow();
  if (tb < w && R.accentBar !== R.bar) {
    R.accentBar = R.bar;
    const S = R.syn;
    for (let r = 0; r < R.rows; r++) {
      if (silencedRow(r)) continue;
      const v = R.grid[r][0];
      if (v < 0) continue;
      const fl = v === 0 && S.quakeCols[0] ? 16 : 0;
      fireInst(v, 1, 2, fl, 0, r);
      fireInst(v, 1, 2, fl | 1, 0.05, r);
    }
    accentLanded();
  } else if (bl - tb < w && R.accentBar !== R.bar + 1) {
    R.accentArmed = true;
    R.accentBar = R.bar + 1;
  } else if (R.accentBar === R.bar || R.accentArmed) {
    /* already accented this downbeat */
  } else {
    P.stun = R.vi===0 && R.loop===0 && R.songT<45 ? 0 : 0.5;
    SND.flub();
    ftext(P.x, P.y - 56, "FLUB!", GREY, 22);
    G.shake = Math.max(G.shake, 4);
  }
}
// Accent timing window (seconds either side of the downbeat). Click Track pedal widens it;
// touch screens get +25% to absorb tap latency.
function accentWindow() {
  const R = G.run;
  return ((R.vi===0 && R.loop===0 && R.songT<45 ? 0.23 : 0.1) + 0.03 * dim(R.ped.metro)) * clamp(110 / R.bpm, 0.6, 1.15) * (touchMode ? 1.25 : 1);
}
