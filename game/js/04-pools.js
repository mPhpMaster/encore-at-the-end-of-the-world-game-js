"use strict";
// ================= POOLS =================
function Pool(n, mk) {
  this.items = new Array(n);
  this.free = [];
  for (let i = 0; i < n; i++) {
    const o = mk();
    o.i = i;
    o.a = false;
    this.items[i] = o;
  }
  for (let i = n - 1; i >= 0; i--) this.free.push(i);
  this.n = 0;
}
Pool.prototype.get = function () {
  if (!this.free.length) return null;
  const o = this.items[this.free.pop()];
  o.a = true;
  this.n++;
  return o;
};
Pool.prototype.rel = function (o) {
  if (!o.a) return;
  o.a = false;
  this.free.push(o.i);
  this.n--;
};
Pool.prototype.clear = function () {
  this.free.length = 0;
  for (let i = this.items.length - 1; i >= 0; i--) {
    this.items[i].a = false;
    this.free.push(i);
  }
  this.n = 0;
};
const EMAX = 900,
  PMAX = 3600,
  QMAX = 2600,
  KMAX = 700,
  BMAX = 800,
  FMAX = 4000;
const EN = new Pool(EMAX, () => ({
  t: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  hp: 1,
  mhp: 1,
  r: 10,
  sp: 1,
  fl: 0,
  st: 0,
  kx: 0,
  ky: 0,
  s: 0,
  tm: 0,
  gen: 0,
  grp: 0,
  carry: -1,
  cr: 0,
  cc: 0,
  h0: 0,
  h1: 0,
  h2: 0,
  h3: 0,
  hi: 0,
  dmg: 1,
  ph: 0,
  ang: 0,
  val: 1,
  boss: 0,
  bt: 0,
  tx: 0,
  ty: 0,
  quakeT: 0,
}));
const PR = new Pool(PMAX, () => ({
  k: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  ml: 1,
  r: 0,
  pr: 0,
  mr: 0,
  dmg: 0,
  pierce: 0,
  chain: 0,
  ser: 0,
  inst: 0,
  ang: 0,
  spin: 0,
  tg: -1,
  sz: 1,
  age: 0,
  len: 0,
  ox: 0,
  oy: 0,
  stun: 0,
  orb: 0,
  ghost: 0,
  serT: 0,
}));
const PT = new Pool(QMAX, () => ({
  k: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  ml: 1,
  sz: 1,
  col: "",
  txt: "",
  rot: 0,
  spr: 0,
}));
const PK = new Pool(KMAX, () => ({ k: 0, x: 0, y: 0, vx: 0, vy: 0, v: 1, mag: 0, age: 0 }));
const BU = new Pool(BMAX, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, r: 8, dmg: 8, k: 0, tm: 0 }));
const FQ = new Pool(FMAX, () => ({ t: 0, inst: 0, pow: 1, sz: 1, fl: 0, ang: 0, row: 0, step: 0 }));
let SER = 1;
function ser() {
  SER = (SER + 1) | 0;
  if (SER <= 0) SER = 1;
  return SER;
}
function eHit(e, s) {
  return e.h0 === s || e.h1 === s || e.h2 === s || e.h3 === s;
}
function eMark(e, s) {
  const k = (e.hi = (e.hi + 1) & 3);
  if (k === 0) e.h0 = s;
  else if (k === 1) e.h1 = s;
  else if (k === 2) e.h2 = s;
  else e.h3 = s;
}
// spatial grid
const CS = 80,
  GW = W / CS,
  GH = Math.ceil(H / CS);
const gHead = new Int32Array(GW * GH),
  gNext = new Int32Array(EMAX),
  QB = new Int32Array(EMAX);
// ACT: compact list of active enemy indices, rebuilt with the grid (beams etc. scan this instead of all 900 slots)
const ACT = new Int32Array(EMAX);
let ACTN = 0;
function gridBuild() {
  gHead.fill(-1);
  const it = EN.items;
  ACTN = 0;
  for (let i = 0; i < EMAX; i++) {
    const e = it[i];
    if (!e.a) continue;
    ACT[ACTN++] = i;
    const cx = ((e.x / CS) | 0) % GW,
      cy = clamp((e.y / CS) | 0, 0, GH - 1);
    const c = cy * GW + cx;
    gNext[i] = gHead[c];
    gHead[c] = i;
  }
}
function gQuery(x, y, rad) {
  let n = 0;
  let cx0 = Math.floor((x - rad) / CS),
    cx1 = Math.floor((x + rad) / CS);
  if (cx1 - cx0 >= GW) {
    cx0 = 0;
    cx1 = GW - 1;
  }
  const cy0 = clamp(Math.floor((y - rad) / CS), 0, GH - 1),
    cy1 = clamp(Math.floor((y + rad) / CS), 0, GH - 1);
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cxx = cx0; cxx <= cx1; cxx++) {
      const cx = ((cxx % GW) + GW) % GW;
      let j = gHead[cy * GW + cx];
      while (j !== -1) {
        QB[n++] = j;
        j = gNext[j];
      }
    }
  return n;
}
