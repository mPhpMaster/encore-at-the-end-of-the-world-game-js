"use strict";
// ================= HUD =================
function tapeL() {
  const R = G.run;
  const cw = Math.min(44, (VW * 0.66) / R.cols),
    ch = clamp((VH * 0.2) / R.rows, 7, 26);
  const w = cw * R.cols + 56,
    h = ch * R.rows + 22;
  return { cw, ch, w, h, x0: (VW - w) / 2, y0: VH - h - 8 };
}
function drawTape() {
  const R = G.run,
    L = tapeL(),
    { cw, ch, w, h, x0, y0 } = L;
  ctx.fillStyle = TEAL;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x0 + 4, y0 + 4, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = R.dropSteps > 0 && G.frame & 2 ? YEL : "#f7eed3";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let x = 0; x <= w; x += 10) ctx.lineTo(x0 + x, y0 + ((x / 10) % 2 ? 2 : 0));
  for (let x = w; x >= 0; x -= 10) ctx.lineTo(x0 + x, y0 + h - ((x / 10) % 2 ? 2 : 0));
  ctx.fill();
  ctx.fillStyle = "rgba(58,34,64,0.25)";
  for (let x = x0 + 8; x < x0 + w - 4; x += 14) {
    ctx.beginPath();
    ctx.arc(x, y0 + 5, 2.2, 0, TAU);
    ctx.arc(x, y0 + h - 5, 2.2, 0, TAU);
    ctx.fill();
  }
  const gx = x0 + 44,
    gy = y0 + 11,
    sd = stepDur();
  ctx.fillStyle = YEL;
  ctx.fillRect(gx, gy - 3, cw, 3);
  for (let r = 0; r < R.rows; r++) {
    const y = gy + r * ch,
      sil = silencedRow(r);
    if (ch > 9) T(r + 1 + "", x0 + 22, y + ch * 0.72, Math.min(13, ch * 0.7), INK, "center");
    for (let c = 0; c < R.cols; c++) {
      const v = R.grid[r][c],
        x = gx + c * cw;
      if (v < 0) {
        ctx.strokeStyle = "rgba(58,34,64,0.3)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x + cw / 2, y + ch / 2, Math.min(cw, ch) * 0.22, 0, TAU);
        ctx.stroke();
      } else {
        ctx.fillStyle = INST[v].c;
        ctx.fillRect(x + 2, y + 1.5, cw - 4, ch - 3);
        if (cw > 16 && ch > 11) {
          if (cw >= ch * 1.4 && ch >= 14) instTile(v, x + 2, y + 1.5, cw - 4, ch - 3);
          else T(INST[v].g, x + cw / 2, y + ch * 0.72, Math.min(13, ch * 0.62), INK, "center");
        }
      }
    }
    if (sil) {
      ctx.fillStyle = "rgba(119,115,109,0.75)";
      ctx.fillRect(gx, y, cw * R.cols, ch);
      if (ch > 9)
        T("SHHH... SILENCED", gx + (cw * R.cols) / 2, y + ch * 0.72, Math.min(12, ch * 0.7), WHITE, "center");
    }
  }
  const ph = R.step < 0 ? 0 : R.step + R.stepT / sd;
  ctx.fillStyle = PINK;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(gx + Math.floor(ph) * cw, gy - 2, cw, R.rows * ch + 4);
  ctx.globalAlpha = 1;
  ctx.fillRect(gx + ph * cw - 1.5, gy - 5, 3, R.rows * ch + 10);
  if (R.ped.loop > 0) {
    ctx.fillStyle = TEAL;
    const lb = R.loopBuf;
    for (let i = 0; i < lb.length; i += 2)
      ctx.fillRect(gx + lb[i] * cw + cw / 2 - 2, gy + R.rows * ch + 2, 4, 3);
  }
  if (R.dropCharge >= 0) {
    ctx.fillStyle = "rgba(10,163,163,0.7)";
    ctx.fillRect(gx, gy, (cw * R.cols * R.dropCharge) / barLen(), R.rows * ch);
    T("BREAKDOWN", VW / 2, gy + (R.rows * ch) / 2 + 6, 16, WHITE, "center");
  }
  if (R.lockT > 0) {
    T("PLAYHEAD LOCKED!", VW / 2, y0 - 8, 16, GREY, "center");
  }
  if (!touchMode) T("TAB: EDIT GRID", x0 + w - 4, y0 - 6, 11, INK, "right");
}
function drawHUD() {
  const R = G.run;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // band glyph
  for (const p of PR.items) {
    if (!p.a || p.k !== K_BAND) continue;
    const t = p.life / p.ml;
    ctx.globalAlpha = t;
    const n = 60;
    for (let i = 0; i < n; i++) {
      const x = (i / n) * VW,
        hh = Math.abs(Math.sin(i * 0.45 + t * 6)) * VH * 0.38 * (0.4 + t * 0.6);
      ctx.fillStyle = i % 3 === 0 ? YEL : i % 3 === 1 ? PINK : TEAL;
      ctx.fillRect(x, VH / 2 - hh, (VW / n) * 0.6, hh * 2);
    }
    T("FULL BAND HIT", VW / 2, VH / 2 + 20, Math.min(90, VW / 9), INK, "center", PINK);
    ctx.globalAlpha = 1;
  }
  const s = Math.min(1, VW / 1000) + 0.0001;
  panel(10, 10, 240 * s + 20, 86, "#f7eed3");
  T("HP", 18, 30, 13, INK);
  bar(46, 19, 200 * s, 13, P.hp / P.mhp, PINK);
  T(Math.ceil(P.hp) + "/" + P.mhp, 50 + 200 * s, 30, 11, INK, "right");
  T("LV " + R.level, 18, 52, 13, INK);
  bar(70, 42, 176 * s, 10, R.xp / R.need, YEL);
  T("$ " + R.cash, 18, 74, 15, PINK);
  T("KILLS " + R.kills, 120, 74, 12, INK);
  T("FAME " + META.fame, 18, 90, 10, TEAL);
  // song
  const cw = Math.min(380, VW * 0.36),
    cx = VW / 2 - cw / 2;
  T(
    VENUES[R.vi].n + (R.loop ? " · REMIX " + R.loop : ""),
    VW / 2,
    26,
    Math.min(20, VW / 40),
    INK,
    "center",
    PINK,
  );
  bar(cx, 34, cw, 9, R.songT / R.songLen, TEAL);
  ctx.fillStyle = PINK;
  ctx.fillRect(cx + (cw * (R.songLen - 30)) / R.songLen, 31, 3, 15);
  if (R.overT > 0) T("OVERTIME +" + mmss(R.overT), VW / 2, 58, 12, PINK, "center", YEL);
  else T(mmss(R.songT) + " / " + mmss(R.songLen), VW / 2, 58, 11, INK, "center");
  if (R.boss && R.boss.a) {
    T(BOSSES[R.vi], VW / 2, 78, 15, INK, "center", YEL);
    bar(cx, 84, cw, 12, R.boss.hp / R.boss.mhp, DGREY);
  } else if (R.bossOn && R.clearT > 0) {
    T("ENCORE CLEARED", VW / 2, 82, 16, PINK, "center", YEL);
  } else if (R.songT > R.songLen - 40) {
    if (((G.t * 3) | 0) % 2) T("THE CROWD WANTS AN ENCORE...", VW / 2, 80, 13, PINK, "center");
  }
  // tempo dial
  const rx = VW - 10 - 200 * s - 20;
  panel(rx, 10, 200 * s + 20, 102, "#f7eed3", RED > 0 ? PINK : TEAL);
  const zone = R.bpmOff > 4 ? "RED ZONE" : R.bpmOff < -4 ? "CHILL ZONE" : "IN THE POCKET",
    zc = R.bpmOff > 4 ? PINK : R.bpmOff < -4 ? TEAL : INK;
  T(Math.round(R.bpm) + "", rx + 10, 52, 34, zc, "left", R.bpmOff > 4 ? YEL : null);
  T("BPM", rx + 14 + ctx.measureText(Math.round(R.bpm) + "").width, 50, 12, INK);
  T(zone, rx + 200 * s + 12, 28, 11, zc, "right");
  T("base " + Math.round(R.baseBpm) + (touchMode ? "" : " · Q/E"), rx + 200 * s + 12, 44, 10, INK, "right");
  T("HYPE x" + hypeMul().toFixed(1), rx + 10, 72, 12, INK);
  bar(rx + 10, 78, 200 * s, 10, R.hype / 100, R.hype >= 100 ? (G.frame & 8 ? YEL : PINK) : PINK);
  // amp heat gauge (only once it starts warming up): the price of living in the red zone
  const heat = R.heat || 0;
  if (heat > 0.5 || R.ampT > 0) {
    const hot = heat > 70 || R.ampT > 0, blink = hot && G.frame & 8;
    ctx.fillStyle = "#ddd2ba";
    ctx.fillRect(rx + 10, 91, 200 * s, 6);
    ctx.fillStyle = R.ampT > 0 ? GREY : blink ? YEL : hot ? PINK : "#f08a3c";
    ctx.fillRect(rx + 10, 91, (200 * s * heat) / 100, 6);
    T(R.ampT > 0 ? "AMP BLOWN · " + Math.ceil(R.ampT) + "s" : "AMP HEAT " + Math.round(heat) + "%", rx + 10, 106, 10, hot ? PINK : INK);
  } else
    T(
      R.hype >= 100 ? (touchMode ? "HOLD DROP: READY!" : "HOLD R: DROP READY") : R.risk > 1 ? "BACK ALLEY x1.75" : "",
      rx + 10,
      102,
      10,
      R.hype >= 100 ? PINK : TEAL,
    );
  // build list
  let y = 128;
  const sy = [];
  for (const sn of SYN) if (R.syn[sn.id]) sy.push(sn.n);
  if (sy.length) {
    T("SYNERGIES", VW - 14, y, 11, TEAL, "right");
    y += 15;
    for (const n of sy) {
      T(n, VW - 14, y, 12, PINK, "right", YEL);
      y += 15;
    }
  }
  const pd = [];
  for (const p of PEDALS)
    if (R.ped[p.id] && !["water", "comp", "col", "row", "hire", "regen", "mag"].includes(p.id)) pd.push(p.n + " x" + R.ped[p.id]);
  if (pd.length) {
    y += 4;
    T("PEDALS", VW - 14, y, 11, TEAL, "right");
    y += 14;
    for (const n of pd) {
      T(n, VW - 14, y, 11, INK, "right");
      y += 13;
    }
  }
  if (R.orbitN > 0) {
    T("ORBIT DISCS " + R.orbitN, VW - 14, y + 4, 11, PINK, "right");
  }
  // banners
  let by = VH * 0.3;
  for (const m of G.msg) {
    const a = Math.min(1, m.t * 2, (3.2 - m.t) * 4);
    ctx.globalAlpha = Math.max(0, a);
    const sz = Math.min(54, VW / 14);
    T(m.a, VW / 2, by, sz, PINK, "center", TEAL);
    T(m.b, VW / 2, by + sz * 0.6, Math.min(18, VW / 40), INK, "center");
    by += sz * 1.3;
  }
  ctx.globalAlpha = 1;
  // first-run tips
  if (G.tip) {
    // fit between the left edge and the touch buttons (or the full width on desktop)
    const L = tapeL(), right = touchMode && TBTN.length ? Math.min(...TBTN.filter((b) => b.y > VH * 0.4).map((b) => b.x - b.r)) - 12 : VW - 10;
    // ...and to the right of the controls card if it sits at the same height (box from last frame)
    const cb = G.ctlBox, tipY = L.y0 - 60;
    const left = cb && cb.y + cb.h > tipY ? cb.x + cb.w + 10 : 10;
    const avail = right - left, cxT = left + avail / 2;
    let fs = Math.min(15, VW / 55);
    ctx.font = fs + "px " + FONT;
    const w0 = ctx.measureText(G.tip).width;
    if (w0 + 30 > avail) fs = Math.max(8, (fs * (avail - 30)) / w0);
    ctx.font = fs + "px " + FONT;
    const tw = Math.min(avail, ctx.measureText(G.tip).width + 30);
    ctx.globalAlpha = G.tipA;
    panel(cxT - tw / 2, L.y0 - fs * 2.6 - 18, tw, fs * 2, YEL, PINK);
    T(G.tip, cxT, L.y0 - fs * 1.2 - 18, fs, INK, "center");
    ctx.globalAlpha = 1;
  }
  // low-HP warning: pulsing pink print at the edges
  if (P.hp < P.mhp * 0.3 && P.hp > 0) {
    const a = (0.25 + 0.2 * Math.sin(G.t * 8)) * OPTS.flash;
    const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7);
    g.addColorStop(0, "rgba(255,79,163,0)");
    g.addColorStop(1, "rgba(255,79,163," + a.toFixed(3) + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
  }
  drawTape();
  if (touchMode && !G.gridOpen) drawTouch();
  else TBTN.length = 0;
  drawControls();
}
// ---- first-game controls card: a printed flyer on the side listing every input, ticked off as you use them ----
const CTL_REQ = ["move", "acc", "tempo", "grid"]; // the drop needs full Hype, pause/mute are optional
function controlsActive() {
  const R = G.run;
  return R && META.ctl !== 1 && R.vi === 0 && R.loop === 0 && G.state === "play";
}
function ctlRows() {
  if (touchMode)
    return [
      ["move", ["DRAG"], "left side: move & aim"],
      ["acc", ["ACCENT"], "tap on the yellow beat"],
      ["tempo", ["TEMPO -", "+"], "slower / faster"],
      ["drop", ["DROP"], "hold at full Hype"],
      ["grid", ["GRID"], "rearrange instruments"],
      ["pause", ["II"], "pause"],
    ];
  if (pad.active)
    return [
      ["move", ["STICK"], "move & aim"],
      ["acc", ["A"], "accent on the yellow beat"],
      ["tempo", ["LB", "RB"], "tempo down / up"],
      ["drop", ["B"], "hold at full Hype: Drop"],
      ["grid", ["Y"], "edit the sequencer grid"],
      ["pause", ["START"], "pause"],
    ];
  return [
    ["move", ["W", "A", "S", "D"], "move & aim"],
    ["acc", ["SPACE"], "accent on the yellow beat"],
    ["tempo", ["Q", "E"], "tempo down / up"],
    ["drop", ["R"], "hold at full Hype: Drop"],
    ["grid", ["TAB"], "edit the sequencer grid"],
    ["pause", ["P"], "pause · M mute"],
  ];
}
function keyCap(x, y, label, h, hot) {
  ctx.font = "bold " + Math.round(h * 0.52) + "px " + FONT;
  const w = Math.max(h, ctx.measureText(label).width + h * 0.55);
  ctx.fillStyle = TEAL;
  ctx.globalAlpha *= 0.8;
  ctx.fillRect(x + 2, y + 2, w, h);
  ctx.globalAlpha /= 0.8;
  ctx.fillStyle = hot ? YEL : "#fbf3df";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  T(label, x + w / 2, y + h * 0.72, Math.round(h * 0.52), INK, "center");
  return w;
}
function drawControls() {
  G.ctlBox = null;
  if (!controlsActive() || G.gridOpen) return;
  const R = G.run, used = (R.ctl = R.ctl || {});
  const small = VH < 520;
  const rh = small ? 20 : 26, kh = small ? 15 : 19, fs = small ? 10 : 12;
  const rows = ctlRows();
  const w = Math.min(small ? 250 : 290, VW * 0.34);
  let y0 = 106;
  if (touchMode) {
    const gb = TBTN.find((b) => b.id === "grid");
    if (gb) y0 = gb.y + gb.r + 10;
  }
  const h = 30 + rows.length * rh + 6;
  if (y0 + h > VH - 10) y0 = Math.max(100, VH - 10 - h);
  // fade in at the start, fade out once everything required has been tried
  const allDone = CTL_REQ.every((k) => used[k]);
  if (allDone) used.doneT = (used.doneT || 0) + G.dt;
  if (allDone && used.doneT > 4) {
    META.ctl = 1;
    saveMeta();
    return;
  }
  G.ctlBox = { x: 10, y: y0, w, h };
  const a = Math.min(1, (R.songT || 0) * 2, allDone ? 1 - Math.max(0, used.doneT - 3) : 1);
  ctx.save();
  ctx.globalAlpha = a;
  // paper flyer with a misregistered pink edge, a strip of tape on top
  ctx.fillStyle = PINK;
  ctx.globalAlpha = a * 0.7;
  ctx.fillRect(13, y0 + 3, w, h);
  ctx.globalAlpha = a * 0.94;
  ctx.fillStyle = "#f7eed3";
  ctx.fillRect(10, y0, w, h);
  ctx.fillStyle = grainPat;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillRect(10, y0, w, h);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(255,198,46,0.75)";
  ctx.save();
  ctx.translate(10 + w / 2, y0 + 1);
  ctx.rotate(-0.05);
  ctx.fillRect(-28, -6, 56, 12);
  ctx.restore();
  T("CONTROLS", 20, y0 + 22, small ? 14 : 16, PINK, "left", TEAL);
  const doneN = rows.filter((r) => used[r[0]]).length;
  T(doneN + "/" + rows.length + " tried", 10 + w - 10, y0 + 22, fs, DGREY, "right");
  // the next required input to try gets a pulsing highlight
  const next = CTL_REQ.find((k) => !used[k]);
  const pulse = 0.5 + 0.5 * Math.sin(G.t * 7);
  let y = y0 + 32;
  for (const [id, caps, label] of rows) {
    const done = !!used[id], hot = id === next;
    if (hot) {
      ctx.fillStyle = "rgba(255,198,46," + (0.25 + pulse * 0.3) + ")";
      ctx.fillRect(12, y - 2, w - 4, rh);
    }
    let kx = 20;
    ctx.globalAlpha = a * (done ? 0.45 : 1);
    for (const c of caps) kx += keyCap(kx, y + (rh - kh) / 2 - 1, c, kh, hot) + 3;
    T(label, kx + 5, y + rh * 0.62, fs, done ? DGREY : INK, "left");
    ctx.globalAlpha = a;
    if (done) {
      // hand-drawn tick in teal
      const tx = 10 + w - 18, ty = y + rh / 2;
      ctx.strokeStyle = TEAL;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tx - 6, ty);
      ctx.lineTo(tx - 1, ty + 5);
      ctx.lineTo(tx + 7, ty - 6);
      ctx.stroke();
    }
    y += rh;
  }
  ctx.restore();
  // touch: ring the on-screen button the player should try next
  if (touchMode && next) {
    const map = { acc: "acc", tempo: "fast", grid: "grid" };
    const b = TBTN.find((t) => t.id === map[next]);
    if (b) {
      ctx.strokeStyle = YEL;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.5 + pulse * 0.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 6 + pulse * 5, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
function drawTouch() {
  const L = tapeL();
  const k = clamp(Math.min(VW, VH * 1.6) / 900, 0.72, 1.25);
  const by = L.y0 - 64 * k,
    bx = VW - 74 * k;
  TBTN = [
    { id: "acc", x: bx, y: by - 10 * k, r: 44 * k, l: "ACCENT" },
    { id: "drop", x: bx - 104 * k, y: by + 8 * k, r: 31 * k, l: "DROP" },
    { id: "slow", x: bx - 78 * k, y: by - 100 * k, r: 27 * k, l: "TEMPO -" },
    { id: "fast", x: bx + 8 * k, y: by - 118 * k, r: 27 * k, l: "TEMPO +" },
    // just under the HP panel (which ends at y=96), whatever the scale
    { id: "grid", x: 44 * k, y: Math.max(140 * k, 106 + 28 * k), r: 28 * k, l: "GRID" },
    { id: "pause", x: 44 * k + 66 * k, y: Math.max(140 * k, 106 + 28 * k), r: 22 * k, l: "II" },
  ];
  for (const b of TBTN) {
    ctx.globalAlpha = keys["T_" + b.id] ? 0.9 : 0.55;
    ctx.fillStyle = b.id === "acc" ? PINK : b.id === "drop" ? YEL : TEAL;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    T(b.l, b.x, b.y + 4, Math.max(9, b.r * (b.id === "acc" ? 0.3 : 0.36)), INK, "center");
    if (b.id === "acc") {
      // ring flashes yellow inside the accent window, so touch players can time it
      const R = G.run, sd = stepDur(), tb = (R.step < 0 ? 0 : R.step) * sd + R.stepT, w = accentWindow();
      if (tb < w || barLen() - tb < w) {
        ctx.strokeStyle = YEL;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 5, 0, TAU);
        ctx.stroke();
      }
    }
  }
  if (touches.joy !== null) {
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(touches.joyX, touches.joyY, 50, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = PINK;
    ctx.beginPath();
    ctx.arc(
      touches.joyX + clamp(touches.jdx, -50, 50),
      touches.joyY + clamp(touches.jdy, -50, 50),
      22,
      0,
      TAU,
    );
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
