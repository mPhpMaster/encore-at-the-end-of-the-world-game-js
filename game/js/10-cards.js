"use strict";
// ================= RIFF CARDS =================
function emptyCells() {
  const R = G.run;
  let n = 0;
  for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) if (R.grid[r][c] < 0) n++;
  return n;
}
// drummer perks (cards and Merch Tent): HP regen, pickup range, move speed, max HP
const PERKS = [
  { id: "regen", n: "ROADIE", c: TEAL, w: 0.55, d: (R) => "+0.8 HP per second · now " + (0.8 * (R.regen || 0)).toFixed(1) + "/s" },
  { id: "mag", n: "MAGNET STRAP", c: YEL, w: 0.5, d: (R) => "+35% pickup range · Lv " + (R.magLv || 0) + " > " + ((R.magLv || 0) + 1) },
  { id: "speed", n: "STAGE SNEAKERS", c: PINK, w: 0.45, d: (R) => "+8% move speed · Lv " + (R.spdLv || 0) + " > " + ((R.spdLv || 0) + 1) },
  { id: "maxhp", n: "THICK SKIN", c: PINK, w: 0.45, d: () => "+15 max HP, heals 15" },
];
function givePerk(id) {
  const R = G.run;
  if (id === "regen") R.regen = (R.regen || 0) + 1;
  else if (id === "mag") R.magLv = (R.magLv || 0) + 1;
  else if (id === "speed") R.spdLv = (R.spdLv || 0) + 1;
  else if (id === "maxhp") {
    P.mhp += 15;
    P.hp = Math.min(P.mhp, P.hp + 15);
  }
}
function owned(i) {
  return gridHas(i) || G.run.rack.includes(i);
}
function genCards() {
  const R = G.run;
  if (R.vi===0 && R.loop===0 && !R.firstCardChosen) return [{t:"inst",i:2},{t:"inst",i:3},{t:"perk",p:"regen"}];
  const pool = [],
    ec = emptyCells();
  for (let i = 0; i < 7; i++) {
    pool.push({ t: "inst", i, w: (owned(i) ? 1.1 : 2.2) * (ec > 0 ? 1 : 0.25) });
  }
  for (let i = 0; i < 7; i++) {
    if (!owned(i)) continue;
    for (let s = 0; s < 5; s++) {
      let w = 0.75;
      if (i === 1 && s === 2 && R.lv[1][2] < 5) w = 1.3;
      if (i === 2 && s === 3 && R.lv[2][3] < 4) w = 1.2;
      pool.push({ t: "up", i, s, w });
    }
  }
  // drummer perks: survival & comfort upgrades
  for (const p of PERKS) pool.push({ t: "perk", p: p.id, w: p.w });
  pool.push({ t: "col", w: ec < 2 ? 3 : 0.7 });
  pool.push({ t: "row", w: ec < 2 ? 2.6 : 0.6 });
  const out = [];
  for (let k = 0; k < 3; k++) {
    let sum = 0;
    for (const c of pool) sum += c.w;
    let r = rnd() * sum;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].w;
      if (r <= 0) {
        out.push(pool[j]);
        pool.splice(j, 1);
        break;
      }
    }
  }
  return out;
}
function cardText(c) {
  const R = G.run;
  if (c.t === "inst")
    return [
      INST[c.i].g,
      "NEW " + INST[c.i].n,
      INST[c.i].d + (owned(c.i) ? " · copies stack!" : ""),
      INST[c.i].c,
    ];
  if (c.t === "up")
    return [
      INST[c.i].g,
      INST[c.i].n + " " + STATN[c.s],
      STATD[c.s] + " · Lv " + R.lv[c.i][c.s] + " > " + (R.lv[c.i][c.s] + 1),
      INST[c.i].c,
    ];
  if (c.t === "perk") {
    const p = PERKS.find((q) => q.id === c.p);
    return ["", p.n, p.d(R), p.c];
  }
  if (c.t === "col")
    return [
      "+|",
      "GRID EXPANSION: STEP",
      "Add a column · " + R.cols + " > " + (R.cols + 1) + " steps per bar",
      YEL,
    ];
  return ["+=", "GRID EXPANSION: TRACK", "Add a row · " + R.rows + " > " + (R.rows + 1) + " tracks", TEAL];
}
function placeInst(i) {
  const R = G.run,
    g = R.grid;
  const cand = [];
  for (let r = 0; r < R.rows; r++)
    for (let c = 0; c < R.cols; c++) {
      if (g[r][c] >= 0) continue;
      let sc = rnd();
      const col = [];
      for (let rr2 = 0; rr2 < R.rows; rr2++) col.push(g[rr2][c]);
      if (i === 3 && col.includes(0)) sc += 5;
      if (i === 0 && col.includes(3)) sc += 5;
      if (i === 0 && c === 0) sc += 2;
      if (i === 5 && ((r > 0 && g[r - 1].includes(4)) || (r < R.rows - 1 && g[r + 1].includes(4)))) sc += 5;
      if (i === 4 && ((r > 0 && g[r - 1].includes(5)) || (r < R.rows - 1 && g[r + 1].includes(5)))) sc += 5;
      if (i === 2) sc += g[r].filter((v) => v === 2).length * 2;
      if (c === 0 && !col.includes(i)) sc += 1.5;
      cand.push([sc, r, c]);
    }
  if (!cand.length) {
    R.rack.push(i);
    return;
  }
  cand.sort((a, b) => b[0] - a[0]);
  g[cand[0][1]][cand[0][2]] = i;
}
function applyCard(c) {
  const R = G.run;
  SND.level();
  if (c.t === "perk") givePerk(c.p);
  else if (c.t === "inst") placeInst(c.i);
  else if (c.t === "up") R.lv[c.i][c.s]++;
  else if (c.t === "col") {
    for (const row of R.grid) row.push(-1);
    R.cols++;
  } else {
    R.grid.push(new Array(R.cols).fill(-1));
    R.rows++;
    R.silenced.push(-1);
    if (R.rack.length) placeInst(R.rack.shift());
  }
  P.hp = Math.min(P.mhp, P.hp + 4);
  R.pend--;
  R.firstCardChosen = true;
  calcSyn();
  G.card = null;
  G.state = "play";
  saveCheckpoint("play");
}
