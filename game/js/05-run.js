"use strict";
// ================= INSTRUMENTS / RUN =================
const INST = [
  { n: "KICK DRUM", g: "K", c: PINK, txt: "BOOM", dir: 0, base: 16, d: "Shockwave ring around you" },
  { n: "SNARE", g: "S", c: YEL, txt: "KRAK!", dir: 1, base: 7, d: "Fan of shrapnel where you face" },
  { n: "HI-HAT", g: "H", c: TEAL, txt: "TSSS", dir: 0, base: 4.5, d: "Fast tick stream at the nearest Hush" },
  { n: "BASSLINE", g: "B", c: PINK, txt: "WUBB", dir: 0, base: 11, d: "Rolling ground waves both ways" },
  { n: "BRASS", g: "Br", c: TEAL, txt: "BWAAH", dir: 1, base: 26, d: "Piercing beam where you face" },
  { n: "CHOIR", g: "C", c: YEL, txt: "AAAH", dir: 0, base: 10, d: "Homing musical notes" },
  { n: "CYMBAL", g: "Y", c: PINK, txt: "CRASH", dir: 1, base: 15, d: "Spinning crash disc thrown ahead" },
];
const STATN = ["VOLUME", "REVERB", "ECHO", "DISTORTION", "HARMONY"],
  STATD = ["+damage", "+area / size", "+1 echo repeat", "+pierce & chain", "+extra projectiles"];
const PEDALS = [
  { id: "delay", n: "DELAY PEDAL", d: "Every shot repeats one beat later", c: 60, m: 1.55 },
  { id: "oct", n: "OCTAVER", d: "Adds a smaller twin of each projectile", c: 80, m: 1.55 },
  { id: "loop", n: "LOOPER", d: "Replays your last bar as a ghost track", c: 100, m: 1.6 },
  { id: "fuzz", n: "FUZZ BOX", d: "+15% damage for every instrument", c: 45, m: 1.4 },
  { id: "comp", n: "COMPRESSOR", d: "+20 max HP, full heal", c: 40, m: 1.45 },
  { id: "metro", n: "CLICK TRACK", d: "Wider Accent timing window", c: 35, m: 1.5 },
  { id: "water", n: "BOTTLED WATER", d: "Heal 50% HP", c: 25, m: 1.2 },
  // big-ticket gear: this is where royalties turn into raw power
  { id: "col", n: "EXTRA STEP", d: "+1 step in every bar: more shots per loop", c: 140, m: 1.7 },
  { id: "row", n: "EXTRA TRACK", d: "+1 sequencer track (fills from the rack)", c: 180, m: 1.75 },
  { id: "hire", n: "SESSION PLAYER", d: "A new instrument joins the grid", c: 110, m: 1.55 },
  { id: "regen", n: "ROADIE", d: "+0.8 HP regen per second", c: 70, m: 1.6 },
  { id: "mag", n: "MAGNET STRAP", d: "+35% pickup range", c: 45, m: 1.5 },
];
const SYN = [
  { id: "quake", n: "EARTHQUAKE DROP", h: "Kick + Bassline in the same column" },
  { id: "roll", n: "MACHINE-GUN ROLL", h: "Snare + Delay Pedal + Snare Echo 5" },
  { id: "cath", n: "BRASS CHOIR CATHEDRAL", h: "Brass + Choir on adjacent tracks" },
  { id: "bliz", n: "HI-HAT BLIZZARD", h: "Hi-Hat on every step of a track + Distortion 4" },
  { id: "orbit", n: "CRASH ORBIT", h: "Cymbal + Octaver + Looper" },
  { id: "band", n: "FULL BAND HIT", h: "4 different instruments on the downbeat + Accent" },
];
// projectile kinds
const K_RING = 0,
  K_QUAKE = 1,
  K_SHARD = 2,
  K_TICK = 3,
  K_WAVE = 4,
  K_BEAM = 5,
  K_NOTE = 6,
  K_DISC = 7,
  K_ORBIT = 8,
  K_BOLT = 9,
  K_TRENCH = 10,
  K_BAND = 11;
// live projectile count per kind (recounted every frame in updateProj, bumped by newP)
const KN = new Int32Array(12);
// Persistent profile: Fame perks, records, options. Saved through PLAT (CrazyGames Data module or localStorage).
let META = {
  fame: 0, startCols: 0, startRows: 0, rerolls: 0, unl: 1,
  runs: 0, wins: 0, bestVenues: 0, bestKills: 0, bestScore: 0, bestBpm: 0, tut: 0, opts: null,
  day: 0, streak: 0, ctl: 0,
};
// ---- daily reward: Fame for coming back, growing with the streak (day 1: 10 ... day 7+: 40) ----
function todayN() {
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}
function dailyBonus(streak) {
  return 10 + 5 * Math.min(Math.max(0, streak - 1), 6);
}
// called once per session when the menu first shows; returns the reward granted (or null)
function claimDaily() {
  const t = todayN();
  if (META.day === t) return null;
  const first = !META.day;
  META.streak = META.day === t - 1 ? (META.streak || 0) + 1 : 1;
  META.day = t;
  if (first) {
    // very first visit: no bonus yet, so tomorrow's visit is the first reward
    saveMeta();
    return null;
  }
  const f = dailyBonus(META.streak);
  META.fame += f;
  saveMeta();
  return { fame: f, streak: META.streak };
}
function loadMeta() {
  try {
    const m = JSON.parse(PLAT.get("encoreMeta") || "null");
    if (m && typeof m === "object") Object.assign(META, m);
  } catch (e) {}
  if (META.opts) Object.assign(OPTS, META.opts);
  if (typeof META.mute === "boolean") MUTE.user = META.mute;
}
function saveMeta() {
  META.opts = Object.assign({}, OPTS);
  META.mute = MUTE.user;
  PLAT.set("encoreMeta", JSON.stringify(META));
}
// ---- Mid-tour save: written when you reach the Merch Tent, so a closed tab can continue the tour ----
function saveTour() {
  const R = G.run;
  if (!R || !G.map) return;
  const snap = Object.assign({}, R, { boss: null, bossOn: false, orbitN: 0 });
  PLAT.set("encoreTour", JSON.stringify({ v: 1, R: snap, map: { from: G.map.from, to: G.map.to }, hp: P.hp, mhp: P.mhp }));
}
function clearTour() {
  PLAT.remove("encoreTour");
}
function loadTour() {
  try {
    const s = JSON.parse(PLAT.get("encoreTour") || "null");
    if (s && s.v === 1 && s.R && Array.isArray(s.R.grid)) return s;
  } catch (e) {}
  return null;
}
function continueTour() {
  const s = loadTour();
  if (!s) return newRun();
  EN.clear(); PR.clear(); PT.clear(); PK.clear(); BU.clear(); FQ.clear();
  G.run = s.R;
  G.run.syn.quakeCols = [];
  P.mhp = s.mhp; P.hp = s.hp; P.inv = 0; P.stun = 0; P.fx = 1; P.fy = 0;
  G.map = { from: s.map.from, to: s.map.to, t: 1, choice: 0 };
  G.msg.length = 0;
  G.posted = false;
  G.gridOpen = false;
  calcSyn();
  G.shop = {};
  G.state = "shop";
}
// Score for the Infinite Tour leaderboard-style record
function runScore(R) {
  return Math.round(R.kills * 10 + R.cleared * 2500 + R.level * 100 + R.maxBpm * 20 + R.cashTot);
}
const G = {
  state: "title",
  run: null,
  gridOpen: false,
  t: 0,
  shake: 0,
  camX: W / 2,
  camY: H / 2,
  SC: 1,
  msg: [],
  card: null,
  shop: null,
  map: null,
  posted: false,
  flash: 0,
  bandFx: 0,
};
const P = {
  x: W / 2,
  y: H / 2,
  hp: 100,
  mhp: 100,
  fx: 1,
  fy: 0,
  inv: 0,
  stun: 0,
  sp: 230,
  hist: new Float32Array(64),
  hi: 0,
  moving: false,
  walk: 0,
};
function newRun(mode = "tour") {
  const cols = 4 + META.startCols,
    rows = 2 + META.startRows;
  const grid = [];
  for (let r = 0; r < rows; r++) {
    grid.push(new Array(cols).fill(-1));
  }
  grid[0][0] = 0;
  grid[0][2] = 1;
  if (META.unl >= 2) grid[1][1] = 2;
  if (META.unl >= 3) grid[1][3 % cols] = 3;
  if (META.unl >= 4) grid[rows - 1][cols - 1] = 5;
  const lv = [];
  for (let i = 0; i < 7; i++) lv.push([0, 0, 0, 0, 0]);
  G.run = {
    vi: 0,
    loop: 0,
    mode: mode,
    dailyDate: mode === "daily" ? todayN() : null,
    dailyInstrument: mode === "daily" ? dailySetlist().inst : null,
    started: true,
    key: 0,
    baseBpm: 90,
    bpmOff: 0,
    bpm: 90,
    cols,
    rows,
    grid,
    rack: [],
    lv,
    ped: { delay: 0, oct: 0, loop: 0, fuzz: 0, comp: 0, metro: 0, water: 0, col: 0, row: 0, hire: 0, regen: 0, mag: 0 },
    hype: 0,
    step: 0,
    stepT: 0,
    bar: 0,
    beatIdx: -1,
    halfIdx: -1,
    songT: 0,
    songLen: 180,
    bossOn: false,
    boss: null,
    bossDead: false,
    clearT: 0,
    xp: 0,
    need: 16, // first reward after several introductions

    level: 1,
    pend: 0,
    cash: 0,
    cashTot: 0,
    kills: 0,
    time: 0,
    silenced: new Array(rows).fill(-1),
    accentArmed: false,
    accentBar: -9,
    dropCharge: -1,
    dropSteps: 0,
    loopBuf: [],
    recBuf: [],
    risk: 1,
    pay: 1,
    won: false,
    fameAdded: 0,
    maxBpm: 90,
    cleared: 0,
    dmg: 0,
    rerolls: 1 + META.rerolls,
    syn: { quakeCols: [], roll: false, cath: false, bliz: false, blizRow: -1, orbit: false, band: false },
    found: {},
    orbitN: 0,
    blizT: 0,
    spawnT: 0,
    lockT: 0,
    skip: 0,
    stats: { maxHit: 0 },
    encoreT: 0,
    shoutDone: false,
    fame0: META.fame,
  };
  if (mode === "daily") G.run.grid[1][0] = G.run.dailyInstrument;
  G.run.key = VENUES[0].key;
  P.x = W / 2;
  P.y = H / 2;
  P.mhp = 100;
  P.hp = 100;
  P.inv = 0;
  P.stun = 0;
  P.fx = 1;
  P.fy = 0;
  EN.clear();
  PR.clear();
  PT.clear();
  PK.clear();
  BU.clear();
  FQ.clear();
  G.posted = false;
  G.msg.length = 0;
  META.runs++;
  clearTour();
  saveMeta();
  G.gridOpen = false;
  G.camX = P.x;
  G.camY = P.y;
  startVenue(0);
  if(mode==="daily") G.run.bpm=G.run.baseBpm=dailySetlist().bpm;
  P.inv = 3;
  G.run.calm = false;
  G.run.intro = true;
  G.run.introSpawn = 0;
  saveCheckpoint("play");
  G.run.revived = false;
  G.run.fameDoubled = false;
}
function startVenue(vi) {
  const R = G.run;
  R.vi = vi;
  R.key = VENUES[vi].key;
  R.baseBpm = VENUES[vi].bpm + R.loop * 22;
  R.bpmOff = 0;
  R.heat = 0;
  R.ampT = 0;
  R.songT = 0;
  R.songLen = vi === 0 && R.loop === 0 ? 90 : 180;
  R.bossOn = false;
  R.boss = null;
  R.bossDead = false;
  R.clearT = 0;
  R.shoutDone = false;
  R.step = -1;
  R.stepT = 0;
  R.beatIdx = -1;
  R.halfIdx = -1;
  R.spawnT = 0;
  R.loopBuf = [];
  R.recBuf = [];
  R.silenced.fill(-1);
  R.dropCharge = -1;
  R.dropSteps = 0;
  R.overT = 0;
  // FIX: instruments still held by Bootleggers when the song ended used to vanish forever
  for (const e of EN.items) if (e.a && e.t === 5 && e.carry >= 0) {
    R.rack.push(e.carry);
    e.carry = -1;
  }
  EN.clear();
  BU.clear();
  FQ.clear();
  PK.clear();
  for (const p of PR.items) if (p.a && p.k !== K_ORBIT) PR.rel(p);
  buildVenueBg(vi, R.loop);
  P.x = W / 2;
  P.y = H / 2;
  G.camX = P.x;
  G.camY = P.y;
  G.tutT = 0;
  G.msg.length = 0;
  if (vi !== 0 || R.loop > 0) banner(
    VENUES[vi].n,
    (R.loop ? "INFINITE TOUR " + R.loop + " · " : "") +
      "SONG " +
      (vi + 1) +
      "/7 · " +
      Math.round(R.baseBpm) +
      " BPM",
  );
  G.state = "play";
  G.shopPage = 0;
  G.gridRow = G.gridCol = G.rackPage = 0;
  G.gridPick = null;
}
function banner(a, b) {
  G.msg.push({ a, b, t: 3.2 });
}
function barLen() {
  return 240 / G.run.bpm;
}
function stepDur() {
  return barLen() / G.run.cols;
}
function hypeMul() {
  return 1 + G.run.hype / 40;
}
function dmgMul(i) {
  return INST[i].base * (1 + 0.45 * dim(G.run.lv[i][0])) * (1 + 0.15 * dim(G.run.ped.fuzz));
}
function areaMul(i) {
  return 1 + 0.22 * dim(G.run.lv[i][1]);
}
function gridHas(i) {
  const R = G.run;
  for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) if (R.grid[r][c] === i) return true;
  return false;
}
function calcSyn() {
  const R = G.run,
    S = R.syn,
    g = R.grid;
  S.quakeCols.length = R.cols;
  let anyQ = false;
  for (let c = 0; c < R.cols; c++) {
    let k = false,
      b = false;
    for (let r = 0; r < R.rows; r++) {
      if (g[r][c] === 0) k = true;
      if (g[r][c] === 3) b = true;
    }
    S.quakeCols[c] = k && b;
    if (k && b) anyQ = true;
  }
  S.quake = anyQ;
  S.roll = gridHas(1) && R.ped.delay > 0 && R.lv[1][2] >= 5;
  S.cath = false;
  for (let r = 0; r < R.rows && !S.cath; r++) {
    if (!g[r].includes(4)) continue;
    if ((r > 0 && g[r - 1].includes(5)) || (r < R.rows - 1 && g[r + 1].includes(5))) S.cath = true;
  }
  S.bliz = false;
  S.blizRow = -1;
  if (R.lv[2][3] >= 4)
    for (let r = 0; r < R.rows; r++) {
      if (g[r].every((v) => v === 2)) {
        S.bliz = true;
        S.blizRow = r;
        break;
      }
    }
  S.orbit = gridHas(6) && R.ped.oct > 0 && R.ped.loop > 0;
  const set = {};
  let n = 0;
  for (let r = 0; r < R.rows; r++) {
    const v = g[r][0];
    if (v >= 0 && !set[v]) {
      set[v] = 1;
      n++;
    }
  }
  S.band = n >= 4;
  S.bandN = n;
  for (const s of SYN) {
    if (S[s.id] && !R.found[s.id]) {
      R.found[s.id] = 1;
      banner("SYNERGY!", s.n);
      SND.level();
    }
  }
}
function nearestEnemy(x, y, maxD) {
  let best = -1,
    bd = maxD * maxD;
  const n = gQuery(x, y, maxD);
  for (let k = 0; k < n; k++) {
    const e = EN.items[QB[k]];
    const dx = wdx(e.x - x),
      dy = e.y - y,
      d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = QB[k];
    }
  }
  return best;
}
function queueFire(t, inst, pow, sz, fl, ang, row) {
  const q = FQ.get();
  if (!q) return;
  q.t = t;
  q.inst = inst;
  q.pow = pow;
  q.sz = sz;
  q.fl = fl;
  q.ang = ang;
  q.row = row;
}
function newP(k, x, y) {
  const p = PR.get();
  if (!p) return null;
  KN[k]++;
  p.k = k;
  p.x = x;
  p.y = y;
  p.vx = p.vy = 0;
  p.age = 0;
  p.pierce = 0;
  p.chain = 0;
  p.ser = ser();
  p.tg = -1;
  p.stun = 0;
  p.orb = 0;
  p.ghost = 0;
  p.sz = 1;
  p.spin = 0;
  p.serT = 0;
  p.r = 6;
  p.pr = 0;
  return p;
}
function fireInst(inst, pow, sz, fl, ang, row) {
  const R = G.run,
    L = R.lv[inst];
  // echoes (Echo stat): extra repeat shots
  if (!(fl & 2) && L[2] > 0) {
    const n = Math.min(L[2], 8),
      em = L[2] > 8 ? L[2] / 8 : 1;
    for (let k = 1; k <= n; k++)
      queueFire(
        R.songT + 0.075 * k,
        inst,
        pow * 0.6 * em,
        sz * 0.9,
        fl | 2 | 1,
        ang + (k % 2 ? 0.08 : -0.08) * k * 0.3,
        row,
      );
  }
  // delay pedal: repeats on later beats
  if (!(fl & 1) && R.ped.delay > 0) {
    const bl = barLen() / 4,
      n = Math.min(R.ped.delay, 6),
      dm = R.ped.delay > 6 ? R.ped.delay / 6 : 1;
    for (let k = 1; k <= n; k++) queueFire(R.songT + bl * k, inst, pow * 0.75 * dm, sz, fl | 1 | 2, ang, row);
  }
  // machine-gun roll
  if (inst === 1 && R.syn.roll && !(fl & 8)) {
    for (let k = 0; k < 8; k++)
      queueFire(R.songT + 0.035 * (k + 1), 1, pow * 0.8, sz, fl | 8 | 1 | 2, ang - 0.95 + k * (1.9 / 7), row);
  }
  // octaver twins
  const oct = R.ped.oct,
    on = Math.min(oct, 4),
    om = oct > 4 ? oct / 4 : 1;
  core(inst, pow, sz, fl, ang);
  for (let k = 1; k <= on; k++)
    core(inst, pow * 0.5 * om, sz * 0.6, fl | 32, ang + k * 0.12 * (k % 2 ? 1 : -1));
}
function core(inst, pow, sz, fl, ang) {
  // PERF: projectile pool saturated -> skip work that could only spawn projectiles (Brass still hits: beams are instant)
  if (!PR.free.length && inst !== 4) return;
  const R = G.run,
    L = R.lv[inst],
    dmg = dmgMul(inst) * pow,
    ar = areaMul(inst) * sz,
    harm = L[4],
    pier = L[3];
  const fa = (R.vi===0 && R.loop===0 && INST[inst].dir ? starterAim() : Math.atan2(P.fy, P.fx)) + ang,
    px = P.x,
    py = P.y;
  if (stampBudget > 0 && rnd() < 0.12 && !(fl & 32))
    stampText(
      wx(px + rr(-60, 60)),
      clamp(py + rr(-60, 60), 20, H - 20),
      INST[inst].txt,
      INST[inst].c,
      (22 + 18 * sz) | 0,
    );
  if (inst === 0) {
    const quake = fl & 16;
    // PERF: past ~80 live rings, extra rings merge into one ring carrying their damage (same DPS, far less fill-rate)
    const crowd = KN[K_RING] + KN[K_QUAKE] > 80;
    const n = crowd ? 1 : Math.min(1 + harm, 7),
      hm = crowd ? 1 + harm : harm > 6 ? (1 + harm) / 7 : 1;
    for (let k = 0; k < n; k++) {
      const p = newP(quake ? K_QUAKE : K_RING, px, py);
      if (!p) break;
      p.mr = (quake ? 280 : 150) * ar * (1 + k * 0.22);
      p.ml = (quake ? 0.75 : 0.4) + k * 0.06;
      p.life = p.ml;
      p.dmg = dmg * (quake ? 1.7 : 1) * hm;
      p.stun = quake ? 0.7 : 0;
      p.r = 4;
      p.pr = 4;
      p.sz = sz;
      p.age = -k * 0.06;
    }
    if (quake && !(fl & 32) && KN[K_TRENCH] >= 10) {
      // PERF: cap live trenches; a new one re-energises the oldest instead
      for (const q of PR.items)
        if (q.a && q.k === K_TRENCH) {
          q.x = px; q.y = py; q.ang = fa;
          q.dmg = Math.max(q.dmg, dmgMul(3) * 0.6 * pow) * 1.15;
          q.ml = q.life = barLen() * 1.1;
          break;
        }
    } else if (quake && !(fl & 32)) {
      const t = newP(K_TRENCH, px, py);
      if (t) {
        t.len = 380 * ar;
        t.mr = 52 * ar;
        t.ml = t.life = barLen() * 1.1;
        t.dmg = dmgMul(3) * 0.6 * pow;
        t.serT = 0;
        t.ang = fa;
      }
    }
  } else if (inst === 1) {
    const n = Math.min(5 + harm * 2, 40),
      hm = 5 + harm * 2 > 40 ? (5 + harm * 2) / 40 : 1,
      spread = 0.85 + Math.min(harm, 6) * 0.06;
    for (let k = 0; k < n; k++) {
      const a = fa - spread / 2 + spread * (n > 1 ? k / (n - 1) : 0.5) + rr(-0.04, 0.04);
      const p = newP(K_SHARD, px, py);
      if (!p) break;
      const sp = rr(560, 680);
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.ml = p.life = 0.42 * Math.sqrt(ar);
      p.dmg = dmg * hm;
      p.pierce = 1 + pier;
      p.r = 7 * ar;
      p.sz = sz * Math.sqrt(ar);
      p.ang = a;
    }
  } else if (inst === 2) {
    const n = Math.min(3 + harm, 24),
      hm = 3 + harm > 24 ? (3 + harm) / 24 : 1;
    const tg = nearestEnemy(px, py, 520);
    let a0 = fa;
    if (tg >= 0) {
      const e = EN.items[tg];
      a0 = Math.atan2(e.y - py, wdx(e.x - px));
    }
    for (let k = 0; k < n; k++) {
      const a = a0 + rr(-0.12, 0.12) * (1 + k * 0.1);
      const p = newP(K_TICK, px, py);
      if (!p) break;
      const sp = rr(850, 1000);
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.x += p.vx * 0.012 * k;
      p.y += p.vy * 0.012 * k;
      p.ml = p.life = 0.5;
      p.dmg = dmg * hm;
      p.pierce = pier > 0 ? 1 + (pier >> 1) : 0;
      p.chain = (pier >> 1) + (R.syn.bliz ? pier : 0);
      p.r = 5 * ar;
      p.sz = sz;
    }
  } else if (inst === 3) {
    const crowd = KN[K_WAVE] > 60;
    const n = crowd ? 1 : Math.min(1 + harm, 6),
      hm = crowd ? 1 + harm : 1 + harm > 6 ? (1 + harm) / 6 : 1;
    for (let k = 0; k < n; k++) {
      for (let s = -1; s <= 1; s += 2) {
        const p = newP(K_WAVE, px, py);
        if (!p) break;
        const a = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.45;
        p.vx = Math.cos(a) * s * 430;
        p.vy = Math.sin(a) * 430;
        p.ml = p.life = 0.85 * Math.sqrt(ar);
        p.mr = 62 * ar;
        p.dmg = dmg * hm;
        p.sz = sz;
        p.ang = Math.atan2(p.vy, p.vx);
      }
    }
  } else if (inst === 4) {
    const n = Math.min(1 + harm, 9),
      hm = 1 + harm > 9 ? (1 + harm) / 9 : 1;
    for (let k = 0; k < n; k++) {
      const a = fa + (k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16);
      beam(px, py, a, (620 + 120 * dim(L[1])) * Math.sqrt(sz), 14 * ar * (1 + 0.08 * pier), dmg * hm, sz);
    }
    if (R.syn.cath) {
      const nb = Math.min(2 + harm, 14);
      for (let k = 0; k < nb; k++) {
        const p = newP(K_BOLT, px, py);
        if (!p) break;
        const a = fa + rr(-1.2, 1.2);
        p.vx = Math.cos(a) * 520;
        p.vy = Math.sin(a) * 520;
        p.ml = p.life = 1.6;
        p.dmg = dmg * 0.55;
        p.pierce = 2 + pier;
        p.r = 9 * ar;
        p.sz = sz;
      }
    }
  } else if (inst === 5) {
    spawnNotes(px, py, Math.min(2 + harm, 30), dmg * (2 + harm > 30 ? (2 + harm) / 30 : 1), pier, ar, sz);
  } else if (inst === 6) {
    const n = Math.min(1 + harm, 10),
      hm = 1 + harm > 10 ? (1 + harm) / 10 : 1;
    for (let k = 0; k < n; k++) {
      const a = fa + (n > 1 ? (k / (n - 1) - 0.5) * 0.9 : 0);
      if (R.syn.orbit && !(fl & 64)) {
        let p = null;
        if (R.orbitN < 180) {
          p = newP(K_ORBIT, px, py);
          if (p) R.orbitN++;
        } else {
          for (const q of PR.items)
            if (q.a && q.k === K_ORBIT) {
              q.dmg += dmg * hm * 0.25;
              break;
            }
        }
        if (p) {
          p.ang = rnd() * TAU;
          p.orb = 70 + (R.orbitN % 6) * 30 + rnd() * 14;
          p.dmg = dmg * hm * 0.7;
          p.r = 16 * Math.min(ar, 3);
          p.sz = sz;
          p.spin = (R.orbitN % 2 ? 1 : -1) * rr(2.2, 3.2);
          p.life = p.ml = 1e9;
          p.vx = Math.cos(a) * 500;
          p.vy = Math.sin(a) * 500;
          p.pierce = 999;
        }
      } else {
        const p = newP(K_DISC, px, py);
        if (!p) break;
        p.vx = Math.cos(a) * 560;
        p.vy = Math.sin(a) * 560;
        p.ml = p.life = 1.3;
        p.dmg = dmg * hm;
        p.r = 17 * ar;
        p.sz = sz * Math.sqrt(ar);
        p.spin = 0;
        p.pierce = 999;
      }
    }
  }
}
function spawnNotes(x, y, n, dmg, pier, ar, sz) {
  for (let k = 0; k < n; k++) {
    const p = newP(K_NOTE, x, y);
    if (!p) return;
    const a = rnd() * TAU;
    p.vx = Math.cos(a) * 200;
    p.vy = Math.sin(a) * 200;
    p.ml = p.life = 2.6;
    p.dmg = dmg;
    p.pierce = pier;
    p.r = 9 * ar;
    p.sz = sz;
    p.ang = ri(0, 2);
  }
}
function beam(x, y, a, len, w, dmg, sz) {
  const p = KN[K_BEAM] > 40 ? null : newP(K_BEAM, x, y); // PERF: damage is instant; only the visual is capped
  if (p) {
    p.ang = a;
    p.len = len;
    p.mr = w;
    p.ml = p.life = 0.28;
    p.sz = sz;
  }
  const ca = Math.cos(a),
    sa = Math.sin(a);
  const it = EN.items;
  let hits = 0;
  // PERF: only active enemies (ACT is rebuilt every frame; enemies spawned this frame get hit next frame)
  for (let j = 0; j < ACTN; j++) {
    const e = it[ACT[j]];
    if (!e.a) continue;
    const dx = wdx(e.x - x),
      dy = e.y - y;
    const t = dx * ca + dy * sa;
    if (t < 0 || t > len) continue;
    const pp = -dx * sa + dy * ca;
    if (pp < w + e.r && pp > -w - e.r) {
      hurtE(e, dmg, ca * 120, sa * 120, 0);
      hits++;
      if (G.run.syn.cath && hits <= 3 && rnd() < 0.35)
        spawnNotes(e.x, e.y, 1, dmgMul(5) * 0.6, G.run.lv[5][3], areaMul(5), 1);
    }
  }
}


