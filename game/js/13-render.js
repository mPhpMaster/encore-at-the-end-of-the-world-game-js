"use strict";
// ================= WORLD RENDER =================
// LOD: when the screen is saturated with the player's attacks, drop the costly misregistration/halftone passes
let LOD = false;
// pre-printed crash discs: [thrown disc (yellow/pink), orbit disc (pink/yellow)], radius 32 + 4px offset layer
const DISC_SPR = [0, 1].map((o) => {
  const c = mkC(72, 72), g = c.getContext("2d");
  g.globalAlpha = 0.45; g.fillStyle = TEAL; g.beginPath(); g.arc(38, 37, 32, 0, TAU); g.fill();
  g.globalAlpha = 1; g.fillStyle = o ? PINK : YEL; g.beginPath(); g.arc(36, 36, 32, 0, TAU); g.fill();
  g.fillStyle = o ? YEL : PINK; g.beginPath(); g.arc(36, 36, 11, 0, TAU); g.fill();
  return c;
});
let MIS = 2,
  RED = 0,
  CHILL = 0;
function toS(x) {
  return wdx(x - G.camX);
}
function drawWorld() {
  const R = G.run;
  const SC = G.SC;
  const hw = VW / 2 / SC,
    hh = VH / 2 / SC;
  RED = clamp(R.bpmOff / 30, 0, 1);
  CHILL = clamp(-R.bpmOff / 20, 0, 1);
  MIS = 1.5 + RED * 5;
  LOD = PR.n > 1100 || (touchMode && (PR.n > 350 || EN.n > 150));
  const live = G.state === "play" && !G.gridOpen; // frozen screens: no shake, no jitter
  const shk = live ? G.shake * OPTS.shake : 0,
    shx = (rnd() - 0.5) * shk,
    shy = (rnd() - 0.5) * shk;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, VW, VH);
  // decal ground (wrapping)
  const left = wx(G.camX - hw),
    top = G.camY - hh,
    vw = hw * 2,
    vh = hh * 2;
  if (left + vw <= W) ctx.drawImage(dc, left, top, vw, vh, shx, shy, VW, VH);
  else {
    const w1 = W - left;
    ctx.drawImage(dc, left, top, w1, vh, shx, shy, w1 * SC, VH);
    ctx.drawImage(dc, 0, top, vw - w1, vh, shx + w1 * SC, shy, (vw - w1) * SC, VH);
  }
  // Soften the printed floor behind the drummer and enemies, not their silhouettes.
  ctx.fillStyle="rgba(242,232,210,0.40)";ctx.fillRect(0,0,VW,VH);
  ctx.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * (VW / 2 + shx), DPR * (VH / 2 + shy));
  const cy = G.camY,
    cull = hw + 120;
  // world edges (top/bottom)
  ctx.fillStyle = HT.grey;
  ctx.globalAlpha = 0.5;
  if (cy - hh < 0) ctx.fillRect(-hw, -cy - hh * 2, hw * 2, hh * 2);
  if (cy + hh > H) ctx.fillRect(-hw, H - cy, hw * 2, hh * 2);
  ctx.globalAlpha = 1;
  // trenches + waves (ground)
  for (const p of PR.items) {
    if (!p.a) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (x < -cull - 400 || x > cull + 400) continue;
    if (p.k === K_TRENCH && LOD) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.ang);
      ctx.globalAlpha = Math.min(1, p.life * 2) * 0.35;
      ctx.fillStyle = p.serT > 0 ? YEL : PINK;
      ctx.fillRect(-p.len / 2, -p.mr, p.len, p.mr * 2);
      ctx.restore();
    } else if (p.k === K_TRENCH) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.ang);
      ctx.globalAlpha = Math.min(1, p.life * 2) * 0.8;
      ctx.fillStyle = HT.pink;
      ctx.fillRect(-p.len / 2, -p.mr, p.len, p.mr * 2);
      ctx.fillStyle = p.serT > 0 ? YEL : PINK;
      ctx.globalAlpha *= 0.5;
      for (let k = -p.len / 2; k < p.len / 2; k += 34)
        ctx.fillRect(k, -p.mr + (((k / 34) | 0) % 2) * p.mr, 18, p.mr);
      ctx.restore();
    } else if (p.k === K_WAVE) {
      const t = p.life / p.ml;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.ang);
      ctx.globalAlpha = 0.35 + 0.6 * t;
      if (!LOD) {
        ctx.fillStyle = HT.pink;
        ctx.fillRect(-40 * p.sz, -p.mr, 40 * p.sz, p.mr * 2);
      }
      ctx.fillStyle = PINK;
      ctx.beginPath();
      for (let k = -p.mr; k <= p.mr; k += 8) {
        ctx.lineTo(Math.sin(k * 0.15 + p.age * 20) * 6, k);
      }
      ctx.lineTo(-10 * p.sz, p.mr);
      ctx.lineTo(-10 * p.sz, -p.mr);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  // pickups
  for (const p of PK.items) {
    if (!p.a) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (x < -cull || x > cull) continue;
    if (p.k === 0) {
      ctx.fillStyle = TEAL;
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillRect(x + 2, y - 10, 2, 9);
    } else {
      ctx.fillStyle = YEL;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = PINK;
      ctx.fillRect(x - 1, y - 3, 2, 6);
    }
  }
  // enemies
  for (const e of EN.items) {
    if (!e.a) continue;
    const x = toS(e.x),
      y = e.y - cy;
    if (x < -cull || x > cull || y < -hh - 120 || y > hh + 120) continue;
    const s = SPR[e.t];
    const sc = e.t === 2 ? [1, 0.72, 0.5][e.gen] : 1;
    const img = e.fl > 0 ? s.f : s.n;
    const jx = live && rnd() < 0.06 ? rr(-4, 4) : 0;
    if (e.t === 1 && e.s === 1) {
      ctx.fillStyle = "rgba(110,106,100,0.22)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, 430, e.ang - 0.42, e.ang + 0.42);
      ctx.fill();
      ctx.fillStyle = GREY;
      ctx.font = "16px " + FONT;
      ctx.fillText("SHHH", x + Math.cos(e.ang) * 80 - 20, y + Math.sin(e.ang) * 80);
    }
    if (e.boss) {
      drawBoss(e, x, y);
      continue;
    }
    if (e.t === 2) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(e.ang);
      ctx.drawImage(img, (-s.w * sc) / 2, (-s.h * sc) / 2, s.w * sc, s.h * sc);
      ctx.restore();
    } else ctx.drawImage(img, x - s.w / 2 + jx, y - s.h * 0.6);
    if (e.t === 4) {
      ctx.strokeStyle = DGREY;
      ctx.lineWidth = 3;
      const a = Math.sin(((G.wt || 0) * Math.PI * R.bpm) / 60) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 18);
      ctx.lineTo(x + Math.sin(a) * 30, y + 18 - Math.cos(a) * 30);
      ctx.stroke();
    }
    if (e.t === 5 && e.carry >= 0) {
      ctx.fillStyle = INST[e.carry].c;
      ctx.fillRect(x - 12, y - 48, 24, 18);
      ctx.fillStyle = INK;
      ctx.font = "12px " + FONT;
      ctx.fillText(INST[e.carry].g, x - 7, y - 34);
    }
    if (e.st > 0.05) {
      ctx.fillStyle = YEL;
      ctx.font = "12px " + FONT;
      ctx.fillText("z", x + e.r * 0.6, y - e.r);
    }
  }
  // enemy bullets (silence notes)
  for (const b of BU.items) {
    if (!b.a) continue;
    const x = toS(b.x),
      y = b.y - cy;
    if (x < -cull || x > cull) continue;
    if (b.k === 1) {
      ctx.strokeStyle = DGREY;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(80,78,74,0.18)";
      ctx.fill();
      ctx.fillStyle = DGREY;
      ctx.font = "14px " + FONT;
      ctx.fillText("DEAD AIR", x - 34, y + 5);
    } else {
      ctx.fillStyle = DGREY;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.fillRect(x - 4, y - 1.5, 8, 3);
    }
  }
  drawProjectiles(cy, cull);
  drawPlayer(toS(P.x), P.y - cy);
  drawParticles(cy, cull);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // riso print overlays
  ctx.globalCompositeOperation = "multiply";
  if (CHILL > 0) {
    ctx.globalAlpha = 0.25 * CHILL;
    ctx.fillStyle = "#7fd6d0";
    ctx.fillRect(0, 0, VW, VH);
  }
  if (RED > 0) {
    ctx.globalAlpha = 0.18 * RED;
    ctx.fillStyle = "#ff9ec8";
    ctx.fillRect(0, 0, VW, VH);
    ctx.globalAlpha = 0.12 * RED;
    ctx.fillStyle = YEL;
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = grainPat;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "source-over";
  if (G.flash > 0) {
    ctx.globalAlpha = Math.min(1, G.flash * 2) * OPTS.flash;
    ctx.fillStyle = PINK;
    ctx.fillRect(0, 0, VW, 8);
    ctx.fillRect(0, VH - 8, VW, 8);
    ctx.fillRect(0, 0, 8, VH);
    ctx.fillRect(VW - 8, 0, 8, VH);
    ctx.globalAlpha = 1;
  }
}
function drawBoss(e, x, y) {
  const s = SPR[6];
  const bob = Math.sin((G.wt || 0) * 6) * 4;
  if (e.s === 2) {
    ctx.strokeStyle = PINK;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 40;
    ctx.setLineDash([20, 16]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(e.ang) * 900, y + Math.sin(e.ang) * 900);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  if (e.s === 3) {
    ctx.fillStyle = "rgba(255,250,240,0.6)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 520, e.ang - 0.45, e.ang + 0.45);
    ctx.fill();
  }
  ctx.globalAlpha = 0.35;
  ctx.drawImage(s.n, x - s.w / 2 + MIS * 2, y - s.h / 2 + bob + MIS);
  ctx.globalAlpha = 1;
  ctx.drawImage(e.fl > 0 ? s.f : s.n, x - s.w / 2, y - s.h / 2 + bob);
  ctx.strokeStyle = DGREY;
  ctx.lineWidth = 5;
  const ba = Math.sin(((G.wt || 0) * Math.PI * G.run.bpm) / 60) * 0.9 - 0.8;
  ctx.beginPath();
  ctx.moveTo(x + 50, y - 30 + bob);
  ctx.lineTo(x + 50 + Math.cos(ba) * 80, y - 30 + bob + Math.sin(ba) * 80);
  ctx.stroke();
  if (e.s === 1) {
    ctx.fillStyle = DGREY;
    ctx.font = "22px " + FONT;
    ctx.fillText("♩ ♩ ♩", x - 40, y - 120);
  }
}
function drawProjectiles(cy, cull) {
  const R = G.run;
  for (const p of PR.items) {
    if (!p.a) continue;
    const k = p.k;
    if (k === K_TRENCH || k === K_WAVE || k === K_BAND) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (k === K_RING || k === K_QUAKE) {
      if (p.age < 0) continue;
      const t = Math.min(1, p.age / p.ml),
        r = p.r;
      if (x + r < -cull || x - r > cull) continue;
      const lw = (k === K_QUAKE ? 22 : 12) * (1 - t) * Math.min(2, p.sz) + 3;
      ctx.lineWidth = lw;
      if (!LOD) {
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = k === K_QUAKE ? YEL : TEAL;
        ctx.beginPath();
        ctx.arc(x + MIS, y + MIS * 0.6, r, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1 - t * 0.6;
      ctx.strokeStyle = PINK;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
      if (k === K_QUAKE) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        for (let a = 0; a < TAU; a += 0.35) {
          const rr2 = r * (0.86 + (((a * 7) | 0) % 2) * 0.08);
          ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      continue;
    }
    if (x < -cull - 800 || x > cull + 800) continue;
    if (k === K_BEAM) {
      const t = p.life / p.ml;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.ang);
      ctx.globalAlpha = t * 0.5;
      ctx.fillStyle = PINK;
      ctx.fillRect(0, -p.mr * 0.5 + MIS, p.len, p.mr);
      ctx.globalAlpha = t;
      if (!LOD) {
        ctx.fillStyle = HT.teal;
        ctx.fillRect(0, -p.mr * 1.6, p.len, p.mr * 3.2);
      }
      ctx.fillStyle = TEAL;
      ctx.fillRect(0, -p.mr * 0.55, p.len, p.mr * 1.1);
      ctx.fillStyle = WHITE;
      ctx.globalAlpha = t * 0.7;
      ctx.fillRect(0, -p.mr * 0.12, p.len, p.mr * 0.24);
      ctx.restore();
      ctx.globalAlpha = 1;
      continue;
    }
    if (x < -cull || x > cull) continue;
    if (k === K_DISC || k === K_ORBIT) {
      const r = p.r,
        a = p.age * 14;
      // PERF: discs are pre-printed sprites (2 inks + offset layer) instead of 3 arcs each
      const spr = k === K_ORBIT ? DISC_SPR[1] : DISC_SPR[0], d = r * 2 * (64 + 8) / 64;
      ctx.drawImage(spr, x - r * 72 / 64, y - r * 72 / 64, d, d);
      if (LOD) continue;
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
      ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      ctx.moveTo(x - Math.cos(a) * r * 0.5, y - Math.sin(a) * r * 0.5);
      ctx.lineTo(x - Math.cos(a) * r * 0.95, y - Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
  }
  // batched small stuff
  ctx.strokeStyle = YEL;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "miter";
  ctx.beginPath();
  for (const p of PR.items) {
    if (!p.a || p.k !== K_SHARD) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (x < -cull || x > cull) continue;
    const ca = Math.cos(p.ang),
      sa = Math.sin(p.ang),
      s = p.sz * 4 + 3;
    ctx.moveTo(x - ca * s * 2, y - sa * s * 2);
    ctx.lineTo(x - ca * s - sa * s, y - sa * s + ca * s);
    ctx.lineTo(x + sa * s, y - ca * s);
    ctx.lineTo(x + ca * s * 2, y + sa * s * 2);
  }
  ctx.stroke();
  ctx.fillStyle = TEAL;
  for (const p of PR.items) {
    if (!p.a || (p.k !== K_TICK && p.k !== K_BOLT)) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (x < -cull || x > cull) continue;
    if (p.k === K_TICK) {
      const s = p.r;
      ctx.fillRect(x - s * 0.6, y - s * 0.6, s * 1.2, s * 1.2);
    } else {
      // PERF: rotated rect as a path (no save/restore per bolt)
      const sp = Math.hypot(p.vx, p.vy) || 1, ca = p.vx / sp, sa = p.vy / sp, L = p.r * 2.2, Wd = p.r * 0.45;
      ctx.beginPath();
      ctx.moveTo(x - ca * L + sa * Wd, y - sa * L - ca * Wd);
      ctx.lineTo(x + ca * L + sa * Wd, y + sa * L - ca * Wd);
      ctx.lineTo(x + ca * L - sa * Wd, y + sa * L + ca * Wd);
      ctx.lineTo(x - ca * L - sa * Wd, y - sa * L + ca * Wd);
      ctx.fill();
    }
  }
  ctx.fillStyle = YEL;
  ctx.strokeStyle = YEL;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const p of PR.items) {
    if (!p.a || p.k !== K_NOTE) continue;
    const x = toS(p.x),
      y = p.y - cy;
    if (x < -cull || x > cull) continue;
    const r = p.r * 0.7;
    ctx.moveTo(x + r, y);
    ctx.ellipse(x, y, r, r * 0.7, -0.4, 0, TAU);
    ctx.moveTo(x + r * 0.9, y);
    ctx.rect(x + r * 0.75, y - r * 3, r * 0.35, r * 3);
    ctx.rect(x + r * 0.75, y - r * 3, r * 1.3, r * 0.5);
  }
  ctx.fill();
}
function drawPlayer(x, y) {
  const R = G.run;
  // 4-beat pulse ring
  const sd = stepDur(),
    bp = R.step < 0 ? 0 : (R.step + R.stepT / sd) / R.cols,
    beat = Math.floor(bp * 4),
    ph = (bp * 4) % 1;
  for (let b = 0; b < 4; b++) {
    const a0 = -Math.PI / 2 + (b * TAU) / 4 + 0.12,
      a1 = a0 + TAU / 4 - 0.24;
    ctx.lineWidth = b === beat ? 7 - ph * 3 : 3;
    ctx.strokeStyle = b === beat ? (b === 0 ? YEL : PINK) : "rgba(58,34,64,0.25)";
    ctx.beginPath();
    ctx.arc(x, y, 38 + (b === beat ? (1 - ph) * 6 : 0), a0, a1);
    ctx.stroke();
  }
  const tb = (R.step < 0 ? 0 : R.step) * sd + R.stepT,
    bl = barLen(),
    w = accentWindow();
  if (tb < w || bl - tb < w) {
    ctx.strokeStyle = YEL;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, TAU);
    ctx.stroke();
  }
  if (P.accFx > 0) {
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 6;
    ctx.globalAlpha = P.accFx * 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 60 + (0.35 - P.accFx) * 200, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // ghost arrows for queued directional shots
  const fa = Math.atan2(P.fy, P.fx);
  for (let k = 1; k <= R.cols; k++) {
    const s = (R.step + k) % R.cols;
    let col = null;
    for (let r = 0; r < R.rows; r++) {
      const v = R.grid[r][s];
      if (v >= 0 && INST[v].dir && !silencedRow(r)) {
        col = INST[v].c;
        break;
      }
    }
    if (!col) continue;
    const d = 46 + k * 16;
    ctx.globalAlpha = 0.75 * (1 - k / (R.cols + 1));
    ctx.fillStyle = col;
    ctx.save();
    ctx.translate(x + Math.cos(fa) * d, y + Math.sin(fa) * d);
    ctx.rotate(fa);
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -7);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 7);
    ctx.fill();
    ctx.restore();
  }
  // paper "cut-out" backing so the drummer always reads on top of a screen full of ink
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 22, 34, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = P.inv > 0 && Math.floor((G.wt || 0) * 15) & 1 ? 0.4 : 1;
  const wk = P.moving ? Math.sin(P.walk) * 5 : 0;
  for (let L = 0; L < 2; L++) {
    const ox = L ? 0 : MIS,
      oy = L ? 0 : MIS * 0.6;
    const c1 = L ? PINK : TEAL,
      c2 = L ? YEL : TEAL,
      c3 = L ? TEAL : TEAL;
    if (!L) ctx.globalAlpha *= 0.45;
    ctx.fillStyle = c3;
    ctx.fillRect(x - 8 + ox, y + 6 + oy, 6, 14 + wk);
    ctx.fillRect(x + 2 + ox, y + 6 + oy, 6, 14 - wk);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(x - 11 + ox, y - 14 + oy);
    ctx.lineTo(x + 11 + ox, y - 14 + oy);
    ctx.lineTo(x + 13 + ox, y + 8 + oy);
    ctx.lineTo(x - 13 + ox, y + 8 + oy);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(x + ox, y - 22 + oy, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = c3;
    ctx.fillRect(x - 9 + ox, y - 31 + oy, 18, 5);
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(x + P.fx * 6 + ox, y + 4 + oy, 14, 7, 0, 0, TAU);
    ctx.fill();
    if (L) {
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.ellipse(x + P.fx * 6, y + 2, 10, 4, 0, 0, TAU);
      ctx.fill();
    }
    if (!L) ctx.globalAlpha /= 0.45;
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  const st = Math.sin(((G.wt || 0) * Math.PI * R.bpm) / 30);
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 6);
  ctx.lineTo(x - 14, y - 16 + st * 4);
  ctx.moveTo(x + 6, y - 6);
  ctx.lineTo(x + 14, y - 16 - st * 4);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.save();
  ctx.translate(x + P.fx * 26, y + P.fy * 26);
  ctx.rotate(fa);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-4, -6);
  ctx.lineTo(-4, 6);
  ctx.fill();
  ctx.restore();
  if (P.stun > 0) {
    ctx.fillStyle = GREY;
    ctx.font = "16px " + FONT;
    ctx.fillText("?!", x - 8, y - 40);
  }
  ctx.globalAlpha = 1;
}
function drawParticles(cy, cull) {
  ctx.textAlign = "center";
  for (const p of PT.items) {
    if (!p.a) continue;
    const x = toS(p.x),
      y = p.y - cy;
    const t = p.life / p.ml;
    if (p.k === 4) {
      const x2 = toS(p.vx),
        y2 = p.vy - cy;
      ctx.strokeStyle = TEAL;
      ctx.lineWidth = 2;
      ctx.globalAlpha = t;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo((x + x2) / 2 + rr(-8, 8), (y + y2) / 2 + rr(-8, 8));
      ctx.lineTo(x2, y2);
      ctx.stroke();
      continue;
    }
    if (x < -cull || x > cull) continue;
    if (p.k === 0) {
      ctx.globalAlpha = t;
      ctx.fillStyle = p.col;
      ctx.fillRect(x - p.sz / 2, y - p.sz / 2, p.sz, p.sz);
    } else if (p.k === 1) {
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.font = p.sz + "px " + FONT;
      ctx.fillStyle = TEAL;
      ctx.fillText(p.txt, x + 1.5, y + 1.5);
      ctx.fillStyle = p.col;
      ctx.fillText(p.txt, x, y);
    } else if (p.k === 2) {
      const s = SPR[p.spr],
        sc = 1 + (1 - t) * 0.5;
      ctx.globalAlpha = t;
      ctx.drawImage(s.f, x - (s.w * sc) / 2, y - s.h * sc * 0.6, s.w * sc, s.h * sc);
    } else if (p.k === 3) {
      ctx.globalAlpha = t;
      ctx.strokeStyle = GREY;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - p.sz, y - p.sz, p.sz * 2, p.sz * 2);
    } else if (p.k === 5) {
      ctx.globalAlpha = t * 0.6;
      ctx.fillStyle = TEAL;
      ctx.fillRect(x - p.sz / 2, y - p.sz / 2, p.sz, p.sz);
    }
  }
  ctx.globalAlpha = 1;
}
