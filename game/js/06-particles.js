"use strict";
// ================= PARTICLES =================
function part(k, x, y, vx, vy, life, sz, col) {
  const p = PT.get();
  if (!p) return null;
  p.k = k;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.life = p.ml = life;
  p.sz = sz;
  p.col = col;
  p.rot = rr(-0.3, 0.3);
  return p;
}
function ftext(x, y, txt, col, sz) {
  const p = part(1, x, y, rr(-20, 20), -60, 0.8, sz, col);
  if (p) p.txt = txt;
}
function inkBurst(x, y, n, col, sp) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU,
      s = rr(0.3, 1) * sp;
    part(0, x, y, Math.cos(a) * s, Math.sin(a) * s, rr(0.3, 0.6), rr(2, 6), col);
  }
}
