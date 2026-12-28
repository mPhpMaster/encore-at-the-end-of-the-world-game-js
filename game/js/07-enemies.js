"use strict";
// ================= ENEMIES =================
const ED = [
  // r, hp, sp, dmg, val
  [16, 12, 150, 8, 1],
  [14, 34, 55, 9, 3],
  [28, 75, 42, 12, 4],
  [11, 9, 95, 6, 1],
  [22, 60, 50, 10, 5],
  [18, 30, 175, 4, 4],
  [75, 1, 70, 20, 0],
];
function hpScale() {
  const R = G.run;
  return (
    (1 + R.vi * 0.85 + R.loop * 2.4) * (0.55 + R.bpm / 200) * (1 + (R.songT / 180) * 0.7) * Math.sqrt(R.risk)
  );
}
function spScale() {
  // later venues: the Hush move a little faster (+5% per venue)
  return (0.72 + G.run.bpm / 330) * (1 + G.run.vi * 0.05);
}
// later venues: the Hush also hit harder (+15% per venue, +50% per remix loop)
function dmgScale() {
  return 1 + G.run.vi * 0.15 + G.run.loop * 0.5;
}
function spawnE(t, x, y, gen) {
  const e = EN.get();
  if (!e) return null;
  const d = ED[t];
  e.t = t;
  e.x = wx(x);
  e.y = clamp(y, 12, H - 12);
  e.vx = e.vy = e.kx = e.ky = 0;
  e.gen = gen || 0;
  const gm = t === 2 ? [1, 0.55, 0.32][e.gen] : 1;
  e.r = d[0] * (t === 2 ? [1, 0.72, 0.5][e.gen] : 1);
  e.mhp = e.hp = d[1] * hpScale() * gm * (t === 2 && e.gen ? 0.5 : 1);
  e.sp = d[2] * (t === 2 ? 1 + e.gen * 0.45 : 1) * rr(0.85, 1.15);
  e.dmg = d[3] * dmgScale();
  e.val = Math.max(1, Math.round(d[4] * gm));
  e.fl = 0;
  e.st = 0;
  e.s = 0;
  e.tm = rr(2, 5);
  e.carry = -1;
  e.ph = rnd() * TAU;
  e.ang = 0;
  e.boss = 0;
  e.h0 = e.h1 = e.h2 = e.h3 = 0;
  e.grp = 0;
  e.quakeT = 0;
  return e;
}
function spawnEdge() {
  const R = G.run;
  const vw = VW / G.SC,
    vh = VH / G.SC;
  const side = rnd();
  let x, y;
  if (side < 0.7) {
    x = G.camX + (rnd() < 0.5 ? -1 : 1) * (vw / 2 + rr(40, 120));
    y = rr(20, H - 20);
  } else {
    x = G.camX + rr(-vw / 2, vw / 2);
    y = G.camY + (rnd() < 0.5 ? -1 : 1) * (vh / 2 + 60);
    if (y < 10 || y > H - 10) y = rnd() < 0.5 ? 15 : H - 15;
  }
  return [x, y];
}
function pickType() {
  const R = G.run,
    t = R.songT,
    early = R.vi === 0 && R.loop === 0;
  const w = [
    10,
    t > 40 || !early ? 2.2 : 0,
    t > 20 || !early ? 1.6 : 0,
    t > 60 || !early ? 1.8 : 0,
    t > 100 || !early ? 0.8 : 0,
    t > 75 || !early ? 0.7 : 0,
  ];
  if (R.loop > 0) {
    const m = R.loop % 3;
    w[m + 1] *= 2.2;
    w[(m + 3) % 6] *= 1.8;
  }
  let s = 0;
  for (const v of w) s += v;
  let r = rnd() * s;
  for (let i = 0; i < 6; i++) {
    r -= w[i];
    if (r <= 0) return i;
  }
  return 0;
}
function spawnTick(dt) {
  const R = G.run;
  if (R.clearT > 0 || R.calm) return;
  if (R.vi === 0 && R.loop === 0 && R.songT < 16) {
    if (R.songT < 2) return;
    const count = Math.floor((R.songT - 2) / 2.8) + 1;
    if ((R.introSpawn || 0) < count) {
      R.introSpawn = (R.introSpawn || 0) + 1;
      const a = Math.atan2(P.fy, P.fx) + (R.introSpawn % 2 ? 0.25 : -0.25);
      const e = spawnE(0, P.x + Math.cos(a)*95, P.y + Math.sin(a)*95);
      if (e) { e.hp = e.mhp = 8; e.sp *= 0.72; e.val = 3; }
    }
    return;
  }
  const rate =
    (1.5 + (R.songT / 180) * 5.5 + R.vi * 1.3 + R.loop * 3) * (R.bpm / 100) * R.risk * (R.bossOn ? (R.overT > 0 ? 1.2 : 0.6) : 1) *
    (R.vi === 0 && R.loop === 0 ? Math.min(0.48, 0.2 + R.songT / 210) : 1);
  // the first song builds up one by one: pack sizes grow from 1 to the full 5-10 over the first ~100 s
  const first = R.vi === 0 && R.loop === 0;
  const packMax = first ? Math.min(4, 1 + Math.floor(R.songT / 23)) : 10,
    packMin = first ? Math.max(1, packMax - 5) : 5;
  R.spawnT += rate * dt;
  while (R.spawnT >= 1) {
    R.spawnT -= 1;
    if (EN.n > 780) continue;
    const t = pickType();
    const [x, y] = spawnEdge();
    if (t === 0) {
      const n = ri(packMin, packMax);
      for (let k = 0; k < n; k++) spawnE(0, x + rr(-50, 50), y + rr(-60, 60));
    } else if (t === 3) {
      const g = ri(1, 1e6),
        n = ri(4, 7);
      for (let k = 0; k < n; k++) {
        const e = spawnE(3, x + rr(-30, 30), y + rr(-30, 30));
        if (e) e.grp = g;
      }
    } else spawnE(t, x, y);
  }
}
function hurtE(e, dmg, kx, ky, stun) {
  if (!e.a) return;
  const R = G.run;
  e.hp -= dmg;
  e.fl = 0.09;
  R.dmg += dmg;
  if (dmg > R.stats.maxHit) R.stats.maxHit = dmg;
  if (!e.boss) {
    e.kx += kx;
    e.ky += ky;
    if (stun > e.st) e.st = stun;
  }
  if (dmg > e.mhp * 0.35 || rnd() < 0.08)
    ftext(e.x + rr(-8, 8), e.y - e.r, "" + Math.round(dmg), rnd() < 0.5 ? INK : PINK, dmg > 200 ? 20 : 14);
  if (rnd() < 0.2) SND.hit();
  if (e.hp <= 0) killE(e);
}
function dropPK(k, x, y, v) {
  const p = PK.get();
  if (!p) {
    if (k === 0) gainXP(v);
    else gainCash(v);
    return;
  }
  p.k = k;
  p.x = x;
  p.y = y;
  const a = rnd() * TAU;
  p.vx = Math.cos(a) * rr(40, 120);
  p.vy = Math.sin(a) * rr(40, 120);
  p.v = v;
  p.mag = 0;
  p.age = 0;
}
function killE(e) {
  const R = G.run;
  R.kills++;
  R.hype = Math.min(100, R.hype + 0.06);
  dropPK(0, e.x, e.y, e.val);
  // royalties are rare: the Merch Tent should be a real choice, not a buy-everything stop
  if (rnd() < 0.045 / (1 + R.vi * 1.2 + R.loop * 2)) dropPK(1, e.x + rr(-6, 6), e.y, Math.max(1, Math.ceil(e.val * 0.6)));
  const g = part(2, e.x, e.y, 0, 0, 0.45, 1, "");
  if (g) g.spr = e.boss ? 6 : e.t;
  inkBurst(e.x, e.y, e.boss ? 40 : 3, rnd() < 0.5 ? PINK : TEAL, e.boss ? 400 : 120);
  if (rnd() < 0.35) splat(e.x, e.y, [PINK, TEAL, YEL][ri(0, 2)], rr(5, 11));
  if (rnd() < 0.04)
    stampText(
      e.x,
      e.y,
      ["POW", "SHH-NO", "HUSHED", "BLAM", "KA-CHUNK"][ri(0, 4)],
      [PINK, TEAL, YEL][ri(0, 2)],
      ri(20, 34),
    );
  SND.kill();
  if (e.t === 2 && e.gen < 2) {
    for (let k = 0; k < 2; k++) {
      const n = spawnE(2, e.x + rr(-12, 12), e.y + rr(-12, 12), e.gen + 1);
      if (n) {
        n.kx = rr(-200, 200);
        n.ky = rr(-200, 200);
      }
    }
  }
  if (e.t === 5 && e.carry >= 0) {
    restoreCell(e);
  }
  if (e.boss) {
    R.bossDead = true;
    R.boss = null;
    R.clearT = 3;
    G.shake = 30;
    banner("ENCORE CLEARED!", BOSSES[R.vi] + " IS SILENCED");
    for (let i = 0; i < 10; i++) dropPK(1, e.x + rr(-80, 80), e.y + rr(-80, 80), Math.ceil(6 * (1 + R.vi * 0.6)));
    for (let i = 0; i < 14; i++) dropPK(0, e.x + rr(-90, 90), e.y + rr(-90, 90), Math.ceil(6 * (1 + R.vi)));
    for (let i = 0; i < 8; i++) {
      stampBudget++;
      splat(e.x + rr(-150, 150), e.y + rr(-150, 150), [PINK, TEAL, YEL][i % 3], rr(14, 30));
    }
    stampBudget += 2;
    stampText(e.x, e.y, "ENCORE!!", PINK, 80);
  }
  EN.rel(e);
}
function restoreCell(e) {
  const R = G.run;
  if (e.cr < R.rows && e.cc < R.cols && R.grid[e.cr][e.cc] < 0) R.grid[e.cr][e.cc] = e.carry;
  else R.rack.push(e.carry);
  ftext(e.x, e.y - 30, "GOT " + INST[e.carry].n + " BACK!", TEAL, 16);
  e.carry = -1;
}
function silenceTrack() {
  const R = G.run;
  const opts = [];
  for (let r = 0; r < R.rows; r++) if (R.silenced[r] <= R.bar) opts.push(r);
  // never mute the last playing track: the band is never fully silenced
  if (opts.length <= 1) return;
  const r = opts[ri(0, opts.length - 1)];
  R.silenced[r] = R.bar + 2;
  SND.shush();
  ftext(P.x, P.y - 50, "TRACK " + (r + 1) + " SILENCED", GREY, 18);
}
function spawnBoss() {
  const R = G.run;
  const [x, y] = R.vi===0 && R.loop===0 ? [P.x+Math.sign(P.fx || 1)*220,P.y] : spawnEdge();
  const e = spawnE(6, x, clamp(y, 150, H - 150));
  if (!e) return;
  e.boss = 1;
  e.r = 75;
  e.mhp = e.hp = (R.vi === 0 && R.loop === 0 ? 180 : 1500) * hpScale() * (1 + R.vi * 0.55) * (1 + R.loop);
  e.sp = 70;
  e.dmg = 20;
  e.bt = R.vi === 6 ? 3 : R.vi % 3;
  e.s = 0;
  e.tx = P.x;
  e.ty = P.y;
  R.boss = e;
  if(R.vi===0&&R.loop===0){P.hp=Math.min(P.mhp,P.hp+20);P.inv=Math.max(P.inv,1.25);}
  R.bossOn = true;
  SND.boss();
  SND.crowd();
  banner("ENCORE! ENCORE!", BOSSES[R.vi] + " TAKES THE STAGE");
  G.shake = 18;
}
function bullet(x, y, a, sp, k, life) {
  const b = BU.get();
  if (!b) return null;
  b.x = x;
  b.y = y;
  b.vx = Math.cos(a) * sp;
  b.vy = Math.sin(a) * sp;
  b.k = k || 0;
  b.life = life || 5;
  b.r = k === 1 ? 70 : 9;
  b.dmg = 10 + G.run.vi * 1.5 + G.run.loop * 4;
  b.tm = 0;
  return b;
}
function bossBeat(e, bc) {
  const R = G.run;
  const dx = wdx(P.x - e.x),
    dy = P.y - e.y,
    pa = Math.atan2(dy, dx);
  let pat = e.bt === 3 ? Math.floor(R.beatIdx / 16) % 3 : e.bt;
  // all bosses step toward a hover point on the beat
  e.tx = wx(P.x - Math.cos(pa) * 300);
  e.ty = clamp(P.y - Math.sin(pa) * 300, 90, H - 90);
  const sp = (0.6 + R.vi * 0.08) * (R.overT > 0 ? 1.35 : 1); // overtime: the conductor rushes
  if (pat === 0) {
    if (bc < 4) {
      e.s = 1;
    } else if (bc < 8) {
      e.s = 0;
      const n = 12 + R.vi * 2;
      for (let k = 0; k < n; k++) bullet(e.x, e.y, (k / n) * TAU + bc * 0.2, 170 * sp + 40);
      SND.bossShot();
    } else if (bc < 12) {
      for (let k = -2; k <= 2; k++) bullet(e.x, e.y, pa + k * 0.16, 260 * sp + 60);
      SND.bossShot();
    } else if (bc === 12) {
      for (let k = 0; k < 8; k++)
        spawnE(0, e.x + Math.cos((k / 8) * TAU) * 120, e.y + Math.sin((k / 8) * TAU) * 120);
    }
  } else if (pat === 1) {
    if (bc < 8) {
      for (let k = 0; k < 4; k++) bullet(e.x, e.y, (k / 4) * TAU + bc * 0.33, 190 * sp + 40);
      for (let k = 0; k < 4; k++) bullet(e.x, e.y, (k / 4) * TAU - bc * 0.33 + 0.4, 150 * sp + 30);
      SND.bossShot();
    } else if (bc === 8 || bc === 10) {
      for (let k = 0; k < 3; k++) {
        const b = bullet(wx(P.x + rr(-90, 90)), clamp(P.y + rr(-90, 90), 20, H - 20), 0, 0, 1, 99);
        if (b) b.tm = 2;
      }
    } else if (bc >= 12) {
      e.kx = Math.cos(pa) * 620;
      e.ky = Math.sin(pa) * 620;
    }
  } else {
    if (bc === 0 || bc === 8) {
      e.s = 2;
      e.ang = pa;
    } else if (bc === 2 || bc === 10) {
      e.s = 0;
      e.kx = Math.cos(e.ang) * 1100;
      e.ky = Math.sin(e.ang) * 1100;
      G.shake = 10;
    } else if (bc >= 4 && bc < 7) {
      const perp = pa + Math.PI / 2;
      for (let k = -5; k <= 5; k++) {
        bullet(wx(e.x + Math.cos(perp) * k * 38), e.y + Math.sin(perp) * k * 38, pa, 140 * sp + 40);
      }
      SND.bossShot();
    } else if (bc === 12) {
      spawnE(5, e.x, e.y);
      for (let k = 0; k < 6; k++) spawnE(0, e.x + rr(-90, 90), e.y + rr(-90, 90));
    } else if (bc === 14) {
      e.s = 3;
      e.ang = pa;
    } else if (bc === 15) {
      if (
        Math.hypot(dx, dy) < 520 &&
        Math.abs(((Math.atan2(dy, dx) - e.ang + Math.PI * 3) % TAU) - Math.PI) < 0.45
      )
        silenceTrack();
      e.s = 0;
    }
  }
}
function onBeat(b) {
  const R = G.run;
  const bInBar = ((b % 4) + 4) % 4;
  SND.click(bInBar === 0);
  P.bx = P.x;
  P.by = P.y;
  G.beatPulse = true;
  if (R.boss && R.boss.a && R.boss.st <= 0) bossBeat(R.boss, ((b % 16) + 16) % 16);
  for (const bl of BU.items) {
    if (bl.a && bl.k === 1) {
      bl.tm--;
      if (bl.tm <= 0) {
        for (let k = 0; k < 10; k++) bullet(bl.x, bl.y, (k / 10) * TAU, 200);
        inkBurst(bl.x, bl.y, 8, GREY, 200);
        BU.rel(bl);
      }
    }
  }
}
let swarmFlip = 0;
function onOffbeat() {
  swarmFlip ^= 1;
  if (!swarmFlip) return;
  const it = EN.items;
  for (let i = 0; i < EMAX; i++) {
    const e = it[i];
    if (!e.a || e.t !== 3 || e.st > 0) continue;
    const dx = wdx(P.x - e.x),
      dy = P.y - e.y;
    if (dx * dx + dy * dy > 700 * 700) continue;
    const h = (((e.grp * 7919) % 1000) / 1000) * TAU;
    part(3, e.x, e.y, 0, 0, 0.25, e.r * 1.5, GREY);
    e.x = wx((P.bx || P.x) + Math.cos(h + i) * rr(10, 70));
    e.y = clamp((P.by || P.y) + Math.sin(h + i) * rr(10, 70), 10, H - 10);
    e.fl = 0.05;
  }
}
function updateEnemies(dt) {
  const R = G.run,
    it = EN.items;
  const sd = stepDur(),
    bpos = R.step < 0 ? 0 : (((R.step + R.stepT / sd) / R.cols) * 4) % 1;
  const pulse = bpos < 0.3 ? (1 - bpos / 0.3) * 2.7 : 0.06,
    spS = spScale(),
    dmS = 1 + R.vi * 0.12 + R.loop * 0.4;
  let hurt = false;
  for (let i = 0; i < EMAX; i++) {
    const e = it[i];
    if (!e.a) continue;
    if (e.fl > 0) e.fl -= dt;
    e.x += e.kx * dt;
    e.y += e.ky * dt;
    const kd = Math.exp(-(e.boss ? 3 : 7) * dt);
    e.kx *= kd;
    e.ky *= kd;
    const dx = wdx(P.x - e.x),
      dy = P.y - e.y,
      d = Math.sqrt(dx * dx + dy * dy) + 0.001,
      ux = dx / d,
      uy = dy / d;
    if (e.st > 0) {
      e.st -= dt;
    } else {
      let m = 0;
      const t = e.t;
      if (t === 0) m = e.sp * pulse * spS;
      else if (t === 1) {
        if (e.s === 0) {
          m = e.sp * spS;
          e.tm -= dt;
          if (e.tm <= 0 && d < 380) {
            e.s = 1;
            e.tm = 1.4;
            e.ang = Math.atan2(dy, dx);
          }
        } else {
          e.tm -= dt;
          if (e.tm <= 0) {
            e.s = 0;
            e.tm = rr(4, 6);
            const da = Math.abs(((Math.atan2(dy, dx) - e.ang + Math.PI * 3) % TAU) - Math.PI);
            if (d < 430 && da < 0.42) silenceTrack();
          }
        }
      } else if (t === 2) {
        m = e.sp * spS;
        e.ang += ((m * dt) / e.r) * (dx > 0 ? 1 : -1);
      } else if (t === 3) {
        m = e.sp * spS * 0.5;
      } else if (t === 4) {
        if (d > 400) m = e.sp * spS;
        e.tm -= dt;
        if (e.tm <= 0 && d < 700) {
          e.tm = rr(6, 9);
          R.skip = 1;
          R.lockT = 0.8;
          e.fl = 0.3;
          ftext(e.x, e.y - 40, "TICK-LOCK!", GREY, 16);
        }
      } else if (t === 5) {
        if (e.carry < 0) {
          m = e.sp * spS;
          if (d < e.r + 18) {
            const cells = [];
            for (let r = 0; r < R.rows; r++)
              for (let c = 0; c < R.cols; c++) if (R.grid[r][c] >= 0) cells.push(r * 100 + c);
            // at most a third of the band can be bootlegged at once (and never the last instrument)
            let carried = 0;
            for (const o of EN.items) if (o.a && o.t === 5 && o.carry >= 0) carried++;
            if (cells.length > 1 && carried < Math.max(1, Math.floor((cells.length + carried) / 3))) {
              const k = cells[ri(0, cells.length - 1)];
              e.cr = (k / 100) | 0;
              e.cc = k % 100;
              e.carry = R.grid[e.cr][e.cc];
              R.grid[e.cr][e.cc] = -1;
              e.tm = 10;
              SND.steal();
              ftext(P.x, P.y - 50, "BOOTLEGGED " + INST[e.carry].n + "!", PINK, 18);
              e.kx = -ux * 300;
              e.ky = -uy * 300;
            } else e.tm = 99;
          }
        } else {
          m = -e.sp * spS * 0.9;
          e.tm -= dt;
          if (e.tm <= 0) {
            ftext(P.x, P.y - 50, INST[e.carry].n + " LOST!", GREY, 18);
            EN.rel(e);
            continue;
          }
        }
      } else if (t === 6) {
        const tx = wdx(e.tx - e.x),
          ty = e.ty - e.y;
        const k = pulse * 1.2;
        e.x += tx * k * dt;
        e.y += ty * k * dt;
        m = 0;
      }
      e.x += ux * m * dt;
      e.y += uy * m * dt;
    }
    if ((i & 1) === (G.frame & 1) && e.t !== 6) {
      const n = gQuery(e.x, e.y, e.r + 20);
      let c = 0;
      for (let k = 0; k < n && c < 6; k++) {
        const o = it[QB[k]];
        if (o === e) continue;
        const ox = wdx(e.x - o.x),
          oy = e.y - o.y,
          dd = ox * ox + oy * oy,
          rs = e.r + o.r;
        if (dd < rs * rs && dd > 0.01) {
          const dl = Math.sqrt(dd),
            push = (rs - dl) * 0.5;
          e.x += (ox / dl) * push;
          e.y += (oy / dl) * push;
          c++;
        }
      }
    }
    e.x = wx(e.x);
    e.y = clamp(e.y, 10, H - 10);
    if (d < e.r + 13 && P.inv <= 0 && !hurt) {
      hurt = true;
      hurtP(e.dmg * dmS);
    }
  }
  for (const b of BU.items) {
    if (!b.a) continue;
    b.life -= dt;
    if (b.life <= 0) {
      BU.rel(b);
      continue;
    }
    b.x = wx(b.x + b.vx * dt);
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > H + 20) {
      BU.rel(b);
      continue;
    }
    if (b.k === 0) {
      const dx = wdx(P.x - b.x),
        dy = P.y - b.y;
      if (dx * dx + dy * dy < (b.r + 11) * (b.r + 11) && P.inv <= 0) {
        hurtP(b.dmg);
        BU.rel(b);
      }
    }
  }
}
function hurtP(d) {
  if (G.state !== "play") return;
  const R = G.run;
  if (R.vi === 0 && R.loop === 0) d *= R.songT < 35 ? 0.3 : 0.42; // accessible opening
  P.hp -= d;
  P.inv = 0.55;
  G.shake = Math.max(G.shake, 9);
  G.flash = 0.2;
  SND.hurt();
  inkBurst(P.x, P.y, 8, PINK, 200);
  if (P.hp <= 0) {
    P.hp = 0;
    endRun(false);
  }
}


