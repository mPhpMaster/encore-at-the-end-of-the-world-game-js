"use strict";
// ================= PROJECTILES =================
function hitMove(p, rad) {
  const n = gQuery(p.x, p.y, rad + 80);
  const it = EN.items;
  for (let k = 0; k < n; k++) {
    const e = it[QB[k]];
    if (!e.a || eHit(e, p.ser)) continue;
    const dx = wdx(e.x - p.x),
      dy = e.y - p.y,
      rs = rad + e.r;
    if (dx * dx + dy * dy > rs * rs) continue;
    return e;
  }
  return null;
}
function retarget(p, e, sp) {
  const n = gQuery(p.x, p.y, 320);
  let best = null,
    bd = 1e9;
  for (let k = 0; k < n; k++) {
    const o = EN.items[QB[k]];
    if (o === e || eHit(o, p.ser)) continue;
    const dx = wdx(o.x - p.x),
      dy = o.y - p.y,
      d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  if (!best) return false;
  const a = Math.atan2(best.y - p.y, wdx(best.x - p.x));
  p.vx = Math.cos(a) * sp;
  p.vy = Math.sin(a) * sp;
  p.life = Math.max(p.life, 0.3);
  part(4, p.x, p.y, best.x, best.y, 0.15, 2, TEAL);
  return true;
}
function updateProj(dt) {
  const R = G.run,
    it = EN.items;
  const beatHit = G.beatPulse;
  KN.fill(0);
  for (const p of PR.items) if (p.a) KN[p.k]++;
  for (const p of PR.items) {
    if (!p.a) continue;
    p.age += dt;
    if (p.k === K_ORBIT) {
      p.ang += p.spin * dt;
      p.x = wx(P.x + Math.cos(p.ang) * p.orb);
      p.y = P.y + Math.sin(p.ang) * p.orb;
      p.serT += dt;
      if (p.serT > 0.3) {
        p.serT = 0;
        p.ser = ser();
      }
      const n = gQuery(p.x, p.y, p.r + 80);
      for (let k = 0; k < n; k++) {
        const e = it[QB[k]];
        if (eHit(e, p.ser)) continue;
        const dx = wdx(e.x - p.x),
          dy = e.y - p.y,
          rs = p.r + e.r;
        if (dx * dx + dy * dy < rs * rs) {
          eMark(e, p.ser);
          hurtE(e, p.dmg, dx * 4, dy * 4, 0);
        }
      }
      continue;
    }
    p.life -= dt;
    if (p.life <= 0) {
      PR.rel(p);
      continue;
    }
    const k = p.k;
    if (k === K_RING || k === K_QUAKE) {
      if (p.age < 0) {
        p.life += dt;
        continue;
      }
      const t = Math.min(1, p.age / p.ml),
        r = p.mr * (1 - (1 - t) * (1 - t));
      const n = gQuery(p.x, p.y, r + 60);
      for (let j = 0; j < n; j++) {
        const e = it[QB[j]];
        if (eHit(e, p.ser)) continue;
        const dx = wdx(e.x - p.x),
          dy = e.y - p.y,
          d = Math.sqrt(dx * dx + dy * dy) + 0.01;
        if (d < r + e.r && d > p.pr - e.r - 6) {
          eMark(e, p.ser);
          const kb = k === K_QUAKE ? 420 : 260;
          hurtE(e, p.dmg, (dx / d) * kb, (dy / d) * kb, p.stun);
        }
      }
      p.pr = r;
      p.r = r;
    } else if (k === K_TRENCH) {
      if (beatHit) {
        const ca = Math.cos(p.ang),
          sa = Math.sin(p.ang);
        const n = gQuery(p.x, p.y, p.len / 2 + p.mr);
        for (let j = 0; j < n; j++) {
          const e = it[QB[j]];
          const dx = wdx(e.x - p.x),
            dy = e.y - p.y;
          const u = dx * ca + dy * sa,
            v = -dx * sa + dy * ca;
          if (Math.abs(u) < p.len / 2 + e.r && Math.abs(v) < p.mr + e.r) {
            hurtE(e, p.dmg, 0, 0, 0.55);
          }
        }
        p.serT = 0.2;
      }
      if (p.serT > 0) p.serT -= dt;
    } else if (k === K_BEAM || k === K_BAND) {
    } else if (k === K_WAVE) {
      p.x = wx(p.x + p.vx * dt);
      p.y += p.vy * dt;
      const n = gQuery(p.x, p.y, p.mr + 40);
      const ca = Math.cos(p.ang),
        sa = Math.sin(p.ang);
      for (let j = 0; j < n; j++) {
        const e = it[QB[j]];
        if (eHit(e, p.ser)) continue;
        const dx = wdx(e.x - p.x),
          dy = e.y - p.y;
        const u = dx * ca + dy * sa,
          v = -dx * sa + dy * ca;
        if (Math.abs(u) < 26 * p.sz + e.r && Math.abs(v) < p.mr + e.r) {
          eMark(e, p.ser);
          hurtE(e, p.dmg, ca * 180, sa * 180, 0.15);
        }
      }
    } else {
      // moving bullets
      if (k === K_NOTE || k === K_BOLT) {
        if (p.tg < 0 || !it[p.tg].a || ((p.age * 4) | 0) !== (((p.age - dt) * 4) | 0)) {
          p.tg = nearestEnemy(p.x, p.y, 650);
        }
        const mx = k === K_BOLT ? 720 : 430;
        if (p.tg >= 0) {
          const e = it[p.tg];
          const a = Math.atan2(e.y - p.y, wdx(e.x - p.x));
          const tr = (k === K_BOLT ? 9 : 6) * dt;
          p.vx += (Math.cos(a) * mx - p.vx) * tr;
          p.vy += (Math.sin(a) * mx - p.vy) * tr;
        } else {
          p.vx *= 1 + dt;
          p.vy *= 1 + dt;
        }
        const s = Math.hypot(p.vx, p.vy);
        if (s > mx) {
          p.vx *= mx / s;
          p.vy *= mx / s;
        }
        if (k === K_BOLT && G.frame & 1) part(5, p.x, p.y, 0, 0, 0.25, p.r * 0.8, TEAL);
      } else if (k === K_DISC) {
        const f = Math.exp(-1.7 * dt);
        p.vx *= f;
        p.vy *= f;
        p.serT += dt;
        if (p.serT > 0.22) {
          p.serT = 0;
          p.ser = ser();
        }
      }
      p.x = wx(p.x + p.vx * dt);
      p.y += p.vy * dt;
      if (p.y < -60 || p.y > H + 60) {
        PR.rel(p);
        continue;
      }
      const e = hitMove(p, p.r);
      if (e) {
        eMark(e, p.ser);
        const s = Math.hypot(p.vx, p.vy) + 0.01;
        hurtE(e, p.dmg, (p.vx / s) * 140, (p.vy / s) * 140, 0);
        if (k === K_BOLT && rnd() < 0.6)
          spawnNotes(e.x, e.y, 1, dmgMul(5) * 0.5, G.run.lv[5][3], areaMul(5), 1);
        if (rnd() < 0.25)
          part(
            0,
            e.x,
            e.y,
            rr(-80, 80),
            rr(-80, 80),
            0.3,
            rr(2, 5),
            INST[k === K_SHARD ? 1 : k === K_TICK ? 2 : k === K_NOTE ? 5 : 6].c,
          );
        if (k !== K_DISC) {
          p.pierce--;
          if (p.pierce < 0) {
            if (p.chain > 0 && retarget(p, e, Math.hypot(p.vx, p.vy))) {
              p.chain--;
              p.pierce = 0;
            } else PR.rel(p);
          }
        }
      }
    }
  }
  // Hi-Hat Blizzard: continuous chaining storm
  if (R.syn.bliz && !silencedRow(R.syn.blizRow) && R.dropCharge < 0) {
    R.blizT -= dt;
    let guard = 0;
    while (R.blizT <= 0 && guard++ < 8) {
      R.blizT += 0.045 * (100 / R.bpm);
      const tg = nearestEnemy(P.x + rr(-200, 200), P.y + rr(-200, 200), 500);
      const a = tg >= 0 ? Math.atan2(it[tg].y - P.y, wdx(it[tg].x - P.x)) + rr(-0.1, 0.1) : rnd() * TAU;
      const p = newP(K_TICK, P.x, P.y);
      if (!p) break;
      p.vx = Math.cos(a) * 950;
      p.vy = Math.sin(a) * 950;
      p.ml = p.life = 0.6;
      p.dmg = dmgMul(2) * 0.55;
      p.pierce = 1;
      p.chain = 2 + R.lv[2][3];
      p.r = 5 * areaMul(2);
      p.sz = 1;
    }
    if (G.frame % 6 === 0) SND.hat(0.5);
  }
  // delayed fire queue
  for (const q of FQ.items) {
    if (q.a && R.songT >= q.t) {
      FQ.rel(q);
      fireInst(q.inst, q.pow, q.sz, q.fl, q.ang, q.row);
      if (q.fl & 8) {
        if (G.frame % 2 === 0) SND.snare(0.5);
      }
    }
  }
}
function updateParts(dt) {
  for (const p of PT.items) {
    if (!p.a) continue;
    p.life -= dt;
    if (p.life <= 0) {
      PT.rel(p);
      continue;
    }
    if (p.k !== 4) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.k === 0) {
      const f = Math.exp(-6.3 * dt); // FIX: frame-rate independent drag (was *0.9 per frame)
      p.vx *= f;
      p.vy *= f;
    }
  }
}
function gainXP(v) {
  const R = G.run;
  // the first song starts with few Hush, so each one is worth more XP: upgrades keep pace with the build-up
  R.xp += v * hypeMul() * R.pay * (R.vi === 0 && R.loop === 0 && R.level < 10 ? 2 : 1);
  while (R.xp >= R.need) {
    R.xp -= R.need;
    R.level++;
    R.pend++;
    // early levels are cheaper so the first Riff Cards arrive within the first minute
    // steeper past the early levels so the build doesn't outrun the later venues
    R.need = Math.floor((10 + R.level * 7 + Math.pow(R.level, 1.5) + Math.pow(Math.max(0, R.level - 12), 1.9)) * (R.level < 5 ? 0.6 : 1));
  }
}
function gainCash(v) {
  const R = G.run;
  const c = Math.round(v * hypeMul() * R.pay);
  R.cash += c;
  R.cashTot += c;
}
function updatePickups(dt) {
  const mag = (130 + G.run.level * 3) * (1 + 0.35 * (G.run.magLv || 0));
  for (const p of PK.items) {
    if (!p.a) continue;
    p.age += dt;
    const dx = wdx(P.x - p.x),
      dy = P.y - p.y,
      d = Math.sqrt(dx * dx + dy * dy) + 0.01;
    if (d < mag || p.mag || G.run.clearT > 0) {
      p.mag = 1;
      const s = Math.min(900, 240 + p.age * 300);
      p.vx = (dx / d) * s;
      p.vy = (dy / d) * s;
    } else {
      const f = Math.exp(-5 * dt); // FIX: frame-rate independent (was *0.92 per frame)
      p.vx *= f;
      p.vy *= f;
    }
    p.x = wx(p.x + p.vx * dt);
    p.y += p.vy * dt;
    if (d < 20) {
      if (p.k === 0) gainXP(p.v);
      else gainCash(p.v);
      SND.pick();
      PK.rel(p);
    }
  }
}
