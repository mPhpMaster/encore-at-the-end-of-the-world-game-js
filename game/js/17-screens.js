"use strict";
// ================= SCREENS =================
function dim2(a) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = "rgba(242,232,210," + (a || 0.82) + ")";
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = grainPat;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "source-over";
}
function drawCards() {
  const R = G.run;
  dim2(0.78);
  G.cardT = (G.cardT || 0) + G.dt;
  const locked = G.cardT < 0.35; // FIX: a tap/click already in flight when the card screen pops can't pick a card by accident
  T("RIFF CARD!", VW / 2, VH * 0.14, Math.min(52, VW / 12), PINK, "center", TEAL);
  T(
    "LEVEL " + R.level + " · pick 1 of 3" + (touchMode ? "" : " (1-3, or arrows + enter)") + (R.pend > 1 ? " · " + R.pend + " more waiting" : ""),
    VW / 2, VH * 0.14 + 28, Math.min(14, VW / 50), INK, "center",
  );
  const n = G.card.length,
    cw = Math.min(250, (VW - 60) / n - 16),
    chh = Math.min(300, VH * 0.5),
    tot = n * cw + (n - 1) * 18,
    x0 = (VW - tot) / 2,
    y0 = VH * 0.24;
  const cards = G.card;
  cards.forEach((c, i) => {
    if (!G.card) return;
    const [g, title, desc, col] = cardText(c);
    const x = x0 + i * (cw + 18);
    const [hv, act] = focusable(x, y0, cw, chh);
    const lift = hv ? -8 : 0;
    panel(x, y0 + lift, cw, chh, "#f8f0da", hv ? PINK : TEAL);
    if (UIF.idx === i) focusRing(x, y0 + lift, cw, chh);
    ctx.fillStyle = col;
    ctx.fillRect(x, y0 + lift, cw, chh * 0.38);
    ctx.fillStyle = HT.pinkS;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, y0 + lift + chh * 0.3, cw, chh * 0.08);
    ctx.globalAlpha = 1;
    // picture in the coloured header: the instrument (or grid) icon, with the letter beside it
    const hy = y0 + lift + chh * 0.19, isz = Math.min(cw * 0.42, chh * 0.27);
    const main = c.t === "col" || c.t === "row" ? c.t : c.t === "perk" ? "p_" + c.p : c.i;
    // halftone "spotlight" disc behind the picture, like the title screen's printed circles
    ctx.fillStyle = col === YEL ? HT.pink : HT.yel;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x + cw / 2, hy, isz * 0.66, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    icon(main, x + cw / 2, hy, isz, col);
    if (c.t === "up") {
      // stat badge: what this upgrade does (volume, reverb, echo, distortion, harmony)
      const bx = x + cw / 2 + isz * 0.62, by2 = hy + isz * 0.34, br = isz * 0.3;
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by2, br, 0, TAU);
      ctx.fill();
      ctx.stroke();
      icon("s" + c.s, bx, by2, br * 1.45, PAPER);
    }
    if (g && main !== "col" && main !== "row") T(g, x + cw - 12, y0 + lift + chh * 0.34, Math.min(22, cw * 0.1), INK, "right", PAPER);
    T(i + 1 + "", x + 14, y0 + lift + 24, 16, INK);
    if (c.t === "inst" && !owned(c.i)) T("NEW!", x + cw - 12, y0 + lift + 24, 13, PINK, "right", PAPER);
    wrapT(title, x + cw / 2, y0 + lift + chh * 0.5, cw - 20, Math.min(17, cw / 12), INK, 20);
    wrapT(desc, x + cw / 2, y0 + lift + chh * 0.72, cw - 24, Math.min(12, cw / 15), DGREY, 16);
    if (c.t === "up" && ((c.i === 1 && c.s === 2) || (c.i === 2 && c.s === 3)))
      wrapT(c.i === 1 ? "toward MACHINE-GUN ROLL (Echo 5)" : "toward HI-HAT BLIZZARD (Dist 4)", x + cw / 2, y0 + lift + chh - 18, cw - 20, 10, PINK, 13);
    if (!locked && (act || kp("Digit" + (i + 1)) || kp("Numpad" + (i + 1)))) {
      G.cardT = 0;
      UIF.idx = -1;
      applyCard(c);
    }
  });
  if (G.card && R.rerolls > 0)
    btn(VW / 2 - 100, y0 + chh + 24, 200, 40, (touchMode ? "REROLL · " : "REROLL (X) · ") + R.rerolls, PAPER, doReroll);
  if (G.card && R.rerolls > 0 && kp("KeyX")) doReroll();
}
function doReroll() {
  const R = G.run;
  if (R.rerolls <= 0 || !G.card) return;
  R.rerolls--;
  G.card = genCards();
  SND.buy();
}
function buildLines() {
  const R = G.run,
    out = [];
  for (let i = 0; i < 7; i++) {
    if (!owned(i)) continue;
    let n = 0;
    for (const row of R.grid) for (const v of row) if (v === i) n++;
    out.push([
      INST[i].c,
      INST[i].n +
        " x" +
        n +
        "  V" +
        R.lv[i][0] +
        " R" +
        R.lv[i][1] +
        " E" +
        R.lv[i][2] +
        " D" +
        R.lv[i][3] +
        " H" +
        R.lv[i][4],
    ]);
  }
  for (const p of PEDALS) if (R.ped[p.id] && !["water", "col", "row", "hire", "regen", "mag"].includes(p.id)) out.push([TEAL, p.n + " x" + R.ped[p.id]]);
  for (const s of SYN) if (R.found[s.id]) out.push([PINK, "* " + s.n + (R.syn[s.id] ? " (active)" : "")]);
  return out;
}
// Shared options strip (pause + title): volume sliders as steps, shake + flash toggles, mute.
function drawOptions(cx, y, w) {
  const bw = Math.max(110, (w - 30) / 4), h = 38, x0 = cx - (bw * 4 + 30) / 2;
  const step = (v) => (v >= 1 ? 0 : Math.round((v + 0.25) * 4) / 4);
  btn(x0, y, bw, h, "SFX " + Math.round(OPTS.sfx * 100) + "%", PAPER, () => { OPTS.sfx = step(OPTS.sfx); applyVolume(); saveMeta(); SND.hit(); }, 13);
  btn(x0 + bw + 10, y, bw, h, "MUSIC " + Math.round(OPTS.music * 100) + "%", PAPER, () => { OPTS.music = step(OPTS.music); applyVolume(); saveMeta(); }, 13);
  btn(x0 + (bw + 10) * 2, y, bw, h, "SHAKE " + (OPTS.shake ? "ON" : "OFF"), PAPER, () => { OPTS.shake = OPTS.shake ? 0 : 1; saveMeta(); }, 13);
  btn(x0 + (bw + 10) * 3, y, bw, h, MUTE.sdk ? "MUTED (SITE)" : MUTE.user ? "SOUND OFF (M)" : "SOUND ON (M)", PAPER, () => { toggleMute(); }, 13);
}
function toggleMute() {
  if (G.run && G.run.ctl) G.run.ctl.pause = true; // counts as trying the pause/mute row
  setMute("user", !MUTE.user);
  saveMeta();
}
function drawPause() {
  const R = G.run;
  dim2(0.85);
  T("PAUSED", VW / 2, VH * 0.12, Math.min(60, VW / 10), PINK, "center", TEAL);
  T(
    "Grid " + R.cols + " steps x " + R.rows + " tracks · " + Math.round(R.bpm) + " BPM · " + VENUES[R.vi].n + " · " + mmss(R.songT),
    VW / 2, VH * 0.12 + 30, Math.min(14, VW / 55), INK, "center",
  );
  let y = VH * 0.12 + 60;
  const lines = buildLines(), lh = clamp((VH * 0.42) / Math.max(1, lines.length), 12, 19);
  for (const [c, l] of lines) {
    ctx.fillStyle = c;
    ctx.fillRect(VW / 2 - 200, y - lh * 0.6, lh * 0.6, lh * 0.6);
    T(l, VW / 2 - 180, y, Math.min(13, lh * 0.75), INK);
    y += lh;
  }
  const by = Math.min(VH - 120, y + 14);
  btn(VW / 2 - 250, by, 160, 44, touchMode ? "RESUME" : "RESUME (P)", YEL, () => { G.state = "play"; G.quitArm = 0; });
  btn(VW / 2 - 80, by, 160, 44, "HOW TO PLAY", PAPER, () => { G.help = 1; });
  btn(VW / 2 + 90, by, 160, 44, G.quitArm ? "SURE? END RUN" : "END RUN", G.quitArm ? PINK : PAPER, () => {
    if (G.quitArm) { G.quitArm = 0; endRun(false); } else G.quitArm = 1;
  });
  drawOptions(VW / 2, by + 58, Math.min(620, VW - 40));
  if (G.help) drawHelp();
  else if (kp("Escape") || kp("KeyP") || kp("T_pause")) { G.state = "play"; G.quitArm = 0; }
}
// Full controls + rules sheet, used from title and pause
function drawHelp() {
  dim2(0.96);
  T("HOW TO PLAY", VW / 2, 48, Math.min(40, VW / 18), PINK, "center", TEAL);
  const L = touchMode ? [
    ["LEFT SIDE", "drag anywhere to move · your facing aims Snare, Brass and Cymbal"],
    ["ACCENT", "tap on the yellow downbeat (step 1): that beat fires twice, double size"],
    ["- / +", "slow down / speed up the tempo · above base tempo = RED ZONE = Hype"],
    ["DROP", "hold for one bar with full Hype: every instrument fires on every step"],
    ["GRID", "open the sequencer (game pauses) · drag instruments between cells"],
  ] : [
    ["WASD / ARROWS", "move · your facing aims Snare, Brass and Cymbal"],
    ["SPACE", "Accent on the yellow downbeat (step 1): double fire, double size"],
    ["Q / E", "slow down / speed up the tempo · above base tempo = RED ZONE = Hype"],
    ["R (hold 1 bar)", "the Drop · costs full Hype · every instrument on every step"],
    ["TAB or G", "edit the sequencer grid (game pauses) · drag & drop"],
    ["P / ESC  ·  M", "pause · mute"],
    ["GAMEPAD", "stick move · A accent · B drop · LB/RB tempo · Y grid · Start pause"],
  ];
  let y = 90;
  const fs = Math.min(15, VW / 55);
  for (const [k, d] of L) {
    T(k, VW / 2 - 20, y, fs, PINK, "right");
    T(d, VW / 2, y, fs * 0.85, INK, "left");
    y += fs * 1.9;
  }
  y += 8;
  const tips = [
    "You never pull a trigger: instruments in the grid fire when the playhead reaches them.",
    "Kills drop Notes (XP) and Royalties ($). Full XP bar = a Riff Card: new instrument, upgrade, or a bigger grid.",
    "Faster tempo = more shots AND more, faster Hush. In the last 30 s of each song, the Encore boss arrives.",
    "Shushers silence a track · Bootleggers steal a cell (kill them to get it back) · Static Swarms teleport on the offbeat.",
    "Synergies: Kick + Bass in one column · Brass next to Choir · Hi-Hat on a full track + Distortion 4 · and more.",
  ];
  for (const t of tips) {
    wrapT(t, VW / 2, y, Math.min(760, VW - 40), Math.min(12, VW / 70), DGREY, 16);
    y += 34;
  }
  btn(VW / 2 - 90, Math.min(VH - 60, y + 6), 180, 42, "GOT IT", YEL, () => { G.help = 0; });
  if (kp("Escape") || kp("KeyP") || kp("T_pause")) G.help = 0;
}
const MAPN = [
  [0.1, 0.72],
  [0.23, 0.42],
  [0.37, 0.7],
  [0.5, 0.36],
  [0.63, 0.66],
  [0.77, 0.34],
  [0.9, 0.6],
];
function mapPt(i) {
  return [MAPN[i][0] * VW, MAPN[i][1] * VH * 0.8 + VH * 0.06];
}
function routePt(a, b, ch, t) {
  const [x0, y0] = mapPt(a),
    [x1, y1] = mapPt(b);
  const mx = (x0 + x1) / 2,
    my = (y0 + y1) / 2;
  const nx = -(y1 - y0),
    ny = x1 - x0,
    l = Math.hypot(nx, ny) + 0.01;
  const off = (ch ? -1 : 1) * Math.min(110, l * 0.35);
  const cx = mx + (nx / l) * off,
    cy = my + (ny / l) * off;
  const u = 1 - t;
  let x = u * u * x0 + 2 * u * t * cx + t * t * x1,
    y = u * u * y0 + 2 * u * t * cy + t * t * y1;
  if (ch) {
    x += Math.sin(t * 30) * 6;
    y += Math.cos(t * 30) * 6;
  }
  return [x, y];
}
function drawLegacyMap(dt) {
  const R = G.run,
    M = G.map;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "multiply";
  for (let i = 0; i < 70; i++) {
    const x = ((((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1) * VW,
      y = ((((Math.sin(i * 78.233) * 12543.1) % 1) + 1) % 1) * VH;
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = [TEAL, PINK, YEL][i % 3];
    ctx.fillRect(x, y, 30 + ((i * 37) % 90), 20 + ((i * 53) % 70));
  }
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = HT.teal;
  ctx.fillRect(0, VH * 0.82, VW, VH * 0.18);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = grainPat;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "source-over";
  T("THE SETLIST · CITY MAP", VW / 2, 40, Math.min(34, VW / 22), PINK, "center", TEAL);
  T("Royalties $" + R.cash + " · HP " + Math.ceil(P.hp) + "/" + P.mhp + (R.loop ? " · INFINITE TOUR " + R.loop : ""), VW / 2, 62, 13, INK, "center");
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const [x, y] = mapPt(i);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  for (let ch = 0; ch < 2; ch++) {
    ctx.strokeStyle = ch ? PINK : TEAL;
    ctx.lineWidth = M.choice === ch ? 7 : 4;
    ctx.globalAlpha = M.choice < 0 || M.choice === ch ? 1 : 0.25;
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.02) {
      const [x, y] = routePt(M.from, M.to, ch, t);
      t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const ns = clamp(VH / 15, 30, 48);
  for (let i = 0; i < 7; i++) {
    const [x, y] = mapPt(i);
    const done = R.loop > 0 || i <= M.from;
    panel(x - ns / 2, y - ns / 2, ns, ns, i === M.to ? YEL : done ? "#cfe9e6" : "#f7eed3", i === M.to ? PINK : TEAL);
    T(i + 1 + "", x, y + ns * 0.17, ns * 0.45, INK, "center");
    T(VENUES[i].n, x, y + ns / 2 + 16, Math.min(12, VW / 80), INK, "center");
    if (i <= M.from && R.loop === 0) {
      ctx.save();
      ctx.translate(x, y - ns / 2 - 6);
      ctx.rotate(-0.2);
      T("PLAYED", 0, 0, 11, PINK, "center");
      ctx.restore();
    }
  }
  if (M.choice < 0) {
    const bw = Math.min(380, VW / 2 - 30), by = VH - Math.min(112, VH * 0.2);
    btn(VW / 2 - bw - 10, by, bw, 46, "1 · MAIN STREET (normal)", PAPER, () => pickRoute(0), Math.min(15, bw / 22));
    btn(VW / 2 + 10, by, bw, 46, "2 · BACK ALLEY (+50% Hush, x1.75 pay)", PAPER, () => pickRoute(1), Math.min(15, bw / 24));
    T("Next: " + VENUES[M.to].n + " · opens at " + (VENUES[M.to].bpm + (R.loop + (M.to === 0 ? 1 : 0)) * 22) + " BPM", VW / 2, by - 18, 13, INK, "center");
    if (kp("Digit1")) pickRoute(0);
    if (kp("Digit2")) pickRoute(1);
  } else {
    M.t += dt / 1.6;
    const [x, y] = routePt(M.from, M.to, M.choice, Math.min(1, M.t));
    ctx.fillStyle = PINK;
    ctx.fillRect(x - 8, y - 14, 16, 18);
    ctx.fillStyle = YEL;
    ctx.beginPath();
    ctx.arc(x, y - 20, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = TEAL;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 10, 5, 0, 0, TAU);
    ctx.fill();
    T("walking to the Merch Tent...", VW / 2, VH - 70, 16, INK, "center");
    if (M.t >= 1 || kp("Enter") || kp("Space") || mouse.clicked) {
      mouse.clicked = false;
      G.shop = {};
      G.state = "shop";
      saveTour(); // progress save: the tour can be continued from here
    }
  }
}
function pickRoute(ch) {
  const R = G.run;
  G.map.choice = ch;
  G.map.t = 0;
  R.risk = ch ? 1.5 : 1;
  R.pay = ch ? 1.75 : 1;
  UIF.idx = -1;
  SND.buy();
}
function drawShop() {
  const R = G.run;
  dim2(1);
  ctx.fillStyle = HT.pink;
  ctx.globalAlpha = 0.2;
  ctx.fillRect(0, 0, VW, VH * 0.18);
  ctx.globalAlpha = 1;
  T("MERCH TENT", VW / 2, 52, Math.min(48, VW / 14), PINK, "center", YEL);
  T("Royalties: $" + R.cash + " · HP " + Math.ceil(P.hp) + "/" + P.mhp + (touchMode ? "" : " · keys 1-9, 0 to buy, ENTER to play"), VW / 2, 78, Math.min(13, VW / 60), INK, "center");
  const cols = VW > 900 ? 4 : VW > 640 ? 3 : 2,
    rows = Math.ceil(PEDALS.length / cols),
    cw = Math.min(240, (VW - 40) / cols - 14),
    chh = clamp((VH - 210) / rows - 12, 64, 104);
  const x0 = (VW - (cols * cw + (cols - 1) * 14)) / 2;
  const gy = Math.max(96, (VH - (rows * (chh + 12) + 80)) / 2);
  PEDALS.forEach((pd, i) => {
    const x = x0 + (i % cols) * (cw + 14),
      y = gy + Math.floor(i / cols) * (chh + 12);
    const cost = pedalCost(pd),
      can = R.cash >= cost;
    const [hv, act] = focusable(x, y, cw, chh);
    panel(x, y, cw, chh, can ? (hv ? YEL : "#f8f0da") : "#ddd2ba", hv ? PINK : TEAL);
    if (UIF.idx === UIF.list.length - 1) focusRing(x, y, cw, chh);
    T((i < 10 ? ((i + 1) % 10) + " · " : "") + pd.n, x + 10, y + 20, Math.min(14, cw / 15), INK);
    wrapT(pd.d, x + cw / 2, y + 40, cw - 16, 11, DGREY, 13);
    T("$" + cost, x + 10, y + chh - 10, 16, can ? PINK : GREY);
    if (R.ped[pd.id] && pd.id !== "water") T("owned x" + R.ped[pd.id], x + cw - 10, y + chh - 10, 11, TEAL, "right");
    if (act || (i < 10 && (kp("Digit" + ((i + 1) % 10)) || kp("Numpad" + ((i + 1) % 10))))) buyPedal(i);
  });
  const by = gy + rows * (chh + 12) + 6;
  const hint = SYN.filter((s) => !R.found[s.id]).map((s) => s.h).slice(0, 2).join(" · ");
  if (hint) T("Synergy hints: " + hint, VW / 2, by + 4, Math.min(11, VW / 75), TEAL, "center");
  btn(VW / 2 - 150, Math.min(VH - 58, by + 16), 300, 48, "PLAY " + VENUES[G.map.to].n + " >", YEL, leaveShop, 16);
  if (kp("Enter")) leaveShop();
}
const FSHOP = [
  {
    n: "STARTING INSTRUMENT",
    d: () => (META.unl >= 4 ? "all unlocked" : "+" + ["", "Hi-Hat", "Bassline", "Choir"][META.unl]),
    c: () => (META.unl >= 4 ? 0 : [0, 30, 60, 100][META.unl]),
    f: () => META.unl++,
  },
  {
    n: "+1 STARTING STEP",
    d: () => "start with " + (5 + META.startCols) + " steps",
    c: () => 80 * (META.startCols + 1),
    f: () => META.startCols++,
  },
  {
    n: "+1 STARTING TRACK",
    d: () => "start with " + (3 + META.startRows) + " tracks",
    c: () => 100 * (META.startRows + 1),
    f: () => META.startRows++,
  },
  {
    n: "+1 REROLL",
    d: () => "start with " + (2 + META.rerolls) + " rerolls",
    c: () => 40 * (META.rerolls + 1),
    f: () => META.rerolls++,
  },
];
function titleBg() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "multiply";
  for (let i = 0; i < 14; i++) {
    ctx.save();
    ctx.translate((i * 263) % VW, (i * 157) % VH);
    ctx.rotate(((i % 5) - 2) * 0.08);
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = [PINK, TEAL, YEL][i % 3];
    ctx.fillRect(-90, -70, 180 + ((i * 31) % 120), 140);
    ctx.restore();
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = HT.pink;
  ctx.beginPath();
  ctx.arc(VW * 0.78, VH * 0.3, Math.min(VW, VH) * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = HT.teal;
  ctx.beginPath();
  ctx.arc(VW * 0.2, VH * 0.75, Math.min(VW, VH) * 0.18, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  // a marching row of Hush silhouettes along the bottom
  const sh = SPR[0], n = Math.ceil(VW / 60) + 2;
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < n; i++) {
    const x = ((i * 60 + G.t * 40) % (VW + 120)) - 60, hop = Math.abs(Math.sin(G.t * 4 + i)) * 4;
    ctx.drawImage(sh.n, x, VH - sh.h - 4 - hop);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = grainPat;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = "source-over";
}
function titleLogo(cx, cy, s) {
  const wob = Math.sin(G.t * 4) * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.04);
  T("ENCORE", 5 + wob, 5, 130 * s, TEAL, "center");
  T("ENCORE", 0, 0, 130 * s, PINK, "center");
  ctx.restore();
  T("AT THE END OF THE WORLD", cx, cy + 52 * s, 40 * s, INK, "center", YEL);
}
function drawTitle() {
  titleBg();
  if (!PLAT.ready) {
    T("TUNING UP...", VW / 2, VH / 2, 24, PINK, "center", TEAL);
    return;
  }
  // first visit ever: skip the menu and drop the player straight into the first song
  if (!G.autoTried) {
    G.autoTried = true;
    const d = claimDaily();
    if (d) {
      G.daily = d;
      G.dailyT = 6;
      SND.buy();
    }
    if (META.runs === 0 && !loadTour()) {
      newRun();
      return;
    }
  }
  const s = Math.min(1, VW / 1100, VH / 640);
  const top = VH * 0.17;
  titleLogo(VW / 2, top, s);
  let y = top + 52 * s + 34 * s;
  y = wrapT(
    "You are the last street drummer in a city overrun by the Hush. Every weapon is an instrument on a step-sequencer, and it fires on the beat. Play the 7-venue setlist and make the city sing again.",
    VW / 2, y, Math.min(700, VW - 40), Math.max(11, 15 * s), INK, Math.max(14, 20 * s),
  ) + 4;
  T(touchMode ? "drag left side to move · tap ACCENT on the yellow beat · open GRID to rearrange"
    : "WASD move & aim · SPACE accent on the yellow beat · Q/E tempo · R drop · TAB grid · P pause",
    VW / 2, y, Math.max(10, 13 * s), DGREY, "center");
  y += Math.max(18, 26 * s);
  // main actions
  const tour = loadTourCached();
  const bw = Math.min(260, VW / 3 - 20), bh = Math.max(40, 54 * s);
  if (tour) {
    btn(VW / 2 - bw - 8, y, bw, bh, "CONTINUE · " + VENUES[tour.map.to].n, YEL, () => { initAudio(); continueTour(); }, 15);
    btn(VW / 2 + 8, y, bw, bh, "NEW TOUR", PINK, () => { initAudio(); newRun(); }, 17);
  } else btn(VW / 2 - bw / 2, y, bw, bh, touchMode ? "START THE TOUR" : "START THE TOUR (ENTER)", PINK, () => { initAudio(); newRun(); }, 17);
  y += bh + Math.max(14, 22 * s);
  // fame perks
  T("FAME " + META.fame + " · spend it on tour perks:", VW / 2, y, 14, TEAL, "center");
  y += 10;
  const fw = Math.min(220, (VW - 40) / 4 - 10), fh = Math.max(46, 58 * s);
  const bx = (VW - (fw * 4 + 30)) / 2;
  FSHOP.forEach((f, i) => {
    const x = bx + i * (fw + 10),
      c = f.c();
    const [hv, act] = focusable(x, y, fw, fh);
    panel(x, y, fw, fh, c && META.fame >= c ? (hv ? YEL : "#f8f0da") : "#ddd2ba");
    if (UIF.idx === UIF.list.length - 1) focusRing(x, y, fw, fh);
    T(f.n, x + fw / 2, y + fh * 0.32, Math.min(12, fw / 16), INK, "center");
    T(f.d(), x + fw / 2, y + fh * 0.6, 10, DGREY, "center");
    T(c ? "FAME " + c : "MAX", x + fw / 2, y + fh * 0.88, 11, PINK, "center");
    if (act) {
      if (c && META.fame >= c) {
        META.fame -= c;
        f.f();
        saveMeta();
        SND.buy();
      } else SND.flub();
    }
  });
  y += fh + 14;
  btn(VW / 2 - 90, Math.min(VH - 50, y), 180, 36, "HOW TO PLAY", PAPER, () => { G.help = 1; }, 13);
  // records
  if (META.runs > 0)
    T("BEST: " + META.bestVenues + " venues · " + META.bestKills + " silenced · " + META.bestBpm + " BPM · score " + META.bestScore + (META.wins ? " · tours won " + META.wins : ""),
      VW / 2, VH - 8, 11, INK, "center");
  T(MUTE.user ? "SOUND OFF (M)" : "", VW - 10, 18, 11, GREY, "right");
  // daily reward toast
  if (G.daily && G.dailyT > 0) {
    G.dailyT -= G.dt;
    const a = Math.min(1, G.dailyT), w = Math.min(420, VW - 40), h = 54;
    ctx.globalAlpha = a;
    panel(VW / 2 - w / 2, 14, w, h, YEL, PINK);
    T("DAILY ENCORE!  +" + G.daily.fame + " FAME", VW / 2, 14 + 24, 18, INK, "center");
    T("day " + G.daily.streak + " streak · come back tomorrow for +" + dailyBonus(G.daily.streak + 1), VW / 2, 14 + 44, 12, DGREY, "center");
    ctx.globalAlpha = 1;
  }
  if (G.help) return drawHelp();
  if (kp("Enter") || kp("Space")) {
    initAudio();
    tour ? continueTour() : newRun();
  }
}
let _tourCache = null, _tourCacheT = -1;
function loadTourCached() {
  if (PLAT.ready && (_tourCacheT < 0 || G.t - _tourCacheT > 5 || G.t < _tourCacheT)) { _tourCache = loadTour(); _tourCacheT = G.t; }
  return _tourCache;
}
function drawEnd(won) {
  const R = G.run;
  dim2(0.9);
  const s = Math.min(1, VW / 900, VH / 620);
  const top = VH * 0.13;
  T(won ? "THE CITY SINGS AGAIN" : "SILENCED", VW / 2, top, Math.min(64, VW / 12, VH / 9), won ? PINK : DGREY, "center", won ? YEL : TEAL);
  T(won ? "All 7 venues played. The Hush retreats... for now." : "The Hush took your last beat at " + VENUES[R.vi].n + (R.loop ? " (remix " + R.loop + ")" : "") + ".",
    VW / 2, top + 30, Math.min(15, VW / 50), INK, "center");
  const sc = runScore(R);
  const scoreY = top + 30 + Math.max(24, 28 * s); // clear of the line above on short (phone) screens
  T("SCORE " + sc + (R.newBest ? "  · NEW BEST!" : ""), VW / 2, scoreY, Math.min(22, VW / 35), R.newBest ? PINK : INK, "center", R.newBest ? YEL : null);
  const st = [
    ["TIME ON TOUR", mmss(R.time)],
    ["VENUES CLEARED", R.cleared + ""],
    ["HUSH SILENCED", R.kills + ""],
    ["LEVEL", R.level + ""],
    ["TOP TEMPO", Math.round(R.maxBpm) + " BPM"],
    ["ROYALTIES EARNED", "$" + R.cashTot],
    ["BIGGEST HIT", Math.round(R.stats.maxHit) + ""],
    ["TOTAL DAMAGE", Math.round(R.dmg) + ""],
    ["FAME EARNED", "+" + (R.fameAdded || 0)],
    ["GRID", R.cols + " x " + R.rows],
  ];
  const lh = Math.max(17, 24 * s);
  let y = scoreY + lh * 1.2;
  st.forEach(([a, b], i) => {
    const col = i % 2;
    const lx = col ? VW / 2 + 30 : VW / 2 - 260 * s;
    T(a, lx, y, Math.max(10, 13 * s), TEAL, "left");
    T(b, lx + 230 * s, y, Math.max(11, 15 * s), INK, "right");
    if (col) y += lh;
  });
  y += 6;
  // optional rewarded ads (CrazyGames only): one revive per run, and double the Fame from this run
  const canRevive = !won && PLAT.canReward() && !R.revived,
    canDouble = !won && PLAT.canReward() && !R.fameDoubled && (R.fameAdded || 0) > 0;
  const rwH = canRevive || canDouble ? 58 : 0, tipH = won ? 0 : 20;
  const bl = buildLines(), maxL = Math.max(0, Math.floor((VH - y - 80 - rwH - tipH) / 15));
  for (let i = 0; i < bl.length && i < Math.min(10, maxL); i++) {
    T(bl[i][1], VW / 2, y, 12, bl[i][0] === YEL ? INK : bl[i][0], "center");
    y += 15;
  }
  const by = Math.min(VH - 60 - tipH, y + 12 + rwH);
  {
    if (canRevive || canDouble) {
      const rw = Math.min(230, VW / 2 - 20), rby = by - 58;
      if (canRevive)
        btn(canDouble ? VW / 2 - rw - 10 : VW / 2 - rw / 2, rby, rw, 46, "▶ REVIVE (WATCH AD)", YEL, () => PLAT.rewarded(reviveRun), 14);
      if (canDouble)
        btn(canRevive ? VW / 2 + 10 : VW / 2 - rw / 2, rby, rw, 46, "▶ x2 FAME +" + R.fameAdded + " (AD)", TEAL, () => PLAT.rewarded(doubleFame), 14);
    }
  }
  if (!won) T("Come back tomorrow for a daily bonus of +" + dailyBonus((META.streak || 0) + 1) + " FAME", VW / 2, by + 64, 12, TEAL, "center");
  const again = () => PLAT.midgame(() => newRun()); // natural break: offer an ad before the next run
  if (won) {
    btn(VW / 2 - 280, by, 180, 46, "INFINITE TOUR", YEL, () => {
      G.map = { from: 6, to: 0, t: 0, choice: -1 };
      G.state = "map";
    });
  }
  btn(won ? VW / 2 - 90 : VW / 2 - 190, by, 180, 46, touchMode ? "PLAY AGAIN" : "PLAY AGAIN (ENTER)", PINK, again);
  btn(won ? VW / 2 + 100 : VW / 2 + 10, by, 180, 46, "TITLE", PAPER, () => {
    G.state = "title";
  });
  if (won && kp("KeyI")) {
    G.map = { from: 6, to: 0, t: 0, choice: -1 };
    G.state = "map";
  }
  if (G.endT > 0.6 && kp("Enter")) again();
}

