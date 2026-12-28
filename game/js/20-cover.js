"use strict";
// ================= STORE COVER ART (dev only: open index.html?cover) =================
// Renders a static key-art composition at the window size, used to export the CrazyGames covers
// (1920x1080, 800x1200, 800x800). Only text: the game title.
// sprites re-cut at cover resolution so nothing is upscaled (blurry art is a common store rejection)
const COVER_SPR = {};
function coverSpr(t, k) {
  const key = t + ":" + k.toFixed(2);
  if (!COVER_SPR[key]) {
    const base = [[34, 46], [26, 84], [64, 52], [26, 26], [46, 58], [40, 44], [150, 200]][t];
    COVER_SPR[key] = makeSprite(t, Math.round(base[0] * k), Math.round(base[1] * k));
  }
  return COVER_SPR[key];
}
function drawCover() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const w = VW, h = VH, m = Math.min(w, h), portrait = h > w * 1.1;
  let seed = 7;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "multiply";
  // torn flyer layers
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.translate(R() * w, R() * h);
    ctx.rotate((R() - 0.5) * 0.5);
    ctx.globalAlpha = 0.1 + R() * 0.1;
    ctx.fillStyle = [PINK, TEAL, YEL][i % 3];
    ctx.fillRect(-m * 0.2, -m * 0.15, m * (0.25 + R() * 0.25), m * (0.2 + R() * 0.2));
    ctx.restore();
  }
  // halftone sun behind the drummer
  const cx = w * (portrait ? 0.5 : 0.5), cy = h * (portrait ? 0.62 : 0.62);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = HT.yel;
  ctx.beginPath();
  ctx.arc(cx, cy, m * 0.42, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  // shockwave rings (misregistered pink over teal)
  for (let k = 0; k < 4; k++) {
    const r = m * (0.14 + k * 0.085), lw = m * (0.03 - k * 0.005);
    ctx.lineWidth = lw;
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = TEAL;
    ctx.beginPath();
    ctx.arc(cx + lw * 0.35, cy + lw * 0.25, r, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1 - k * 0.18;
    ctx.strokeStyle = PINK;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
  }
  // the Hush closing in from both sides, fading to paper-white as the sound hits them
  const crowd = portrait ? 10 : 16;
  for (let i = 0; i < crowd; i++) {
    const side = i % 2 ? 1 : -1, t = (i >> 1) / (crowd / 2);
    const k = (m / 360) * (0.8 + R() * 0.5);
    const s = coverSpr([0, 0, 1, 2, 0, 5, 4, 0][i % 8], k);
    const sc = 1;
    const x = cx + side * (m * 0.36 + t * (portrait ? w * 0.35 : w * 0.42)) + (R() - 0.5) * 40;
    const y = cy + (R() - 0.3) * h * (portrait ? 0.5 : 0.45);
    const img = t < 0.25 ? s.f : s.n;
    ctx.globalAlpha = t < 0.25 ? 0.75 : 0.95;
    ctx.drawImage(img, x - (s.w * sc) / 2, y - (s.h * sc) / 2, s.w * sc, s.h * sc);
  }
  ctx.globalAlpha = 1;
  // the Encore conductor looming at the back
  const wide = w > h * 1.3;
  const bs = coverSpr(6, wide ? m / 330 : m / 460), bsc = 1;
  const bx = w * (wide ? 0.8 : 0.83), byy = h * (wide ? 0.38 : 0.56);
  ctx.globalAlpha = 0.35;
  ctx.drawImage(bs.n, bx - (bs.w * bsc) / 2 + 8, byy - (bs.h * bsc) / 2 + 5, bs.w * bsc, bs.h * bsc);
  ctx.globalAlpha = 0.9;
  ctx.drawImage(bs.n, bx - (bs.w * bsc) / 2, byy - (bs.h * bsc) / 2, bs.w * bsc, bs.h * bsc);
  ctx.globalAlpha = 1;
  // shrapnel zigzags + notes flying out
  ctx.strokeStyle = YEL;
  ctx.lineWidth = m * 0.012;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.2, d = m * (0.22 + R() * 0.2), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, s = m * 0.018;
    const ca = Math.cos(a), sa = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(x - ca * s * 2, y - sa * s * 2);
    ctx.lineTo(x - ca * s - sa * s, y - sa * s + ca * s);
    ctx.lineTo(x + sa * s, y - ca * s);
    ctx.lineTo(x + ca * s * 2, y + sa * s * 2);
    ctx.stroke();
  }
  // the drummer, big
  const ps = m / 170;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(ps, ps);
  ctx.fillStyle = WHITE;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.ellipse(0, -4, 24, 36, 0, 0, TAU);
  ctx.fill();
  for (let L = 0; L < 2; L++) {
    const ox = L ? 0 : 3, oy = L ? 0 : 2;
    ctx.globalAlpha = L ? 1 : 0.45;
    const c1 = L ? PINK : TEAL, c2 = L ? YEL : TEAL;
    ctx.fillStyle = TEAL;
    ctx.fillRect(-8 + ox, 6 + oy, 6, 16);
    ctx.fillRect(2 + ox, 6 + oy, 6, 12);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(-11 + ox, -14 + oy);
    ctx.lineTo(11 + ox, -14 + oy);
    ctx.lineTo(13 + ox, 8 + oy);
    ctx.lineTo(-13 + ox, 8 + oy);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(ox, -22 + oy, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = TEAL;
    ctx.fillRect(-9 + ox, -31 + oy, 18, 5);
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.ellipse(6 + ox, 4 + oy, 14, 7, 0, 0, TAU);
    ctx.fill();
    if (L) {
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.ellipse(6, 2, 10, 4, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-16, -20);
  ctx.moveTo(6, -6);
  ctx.lineTo(16, -12);
  ctx.stroke();
  ctx.restore();
  // title (the only text allowed on covers)
  ctx.font = "150px " + FONT;
  const ts = Math.min(portrait ? 1.6 : Math.min(w / 1100, h / 640) * 0.95, (w * 0.86) / ctx.measureText("ENCORE").width);
  const ty = portrait ? h * 0.16 : h * 0.2;
  ctx.save();
  ctx.translate(w / 2, ty);
  ctx.rotate(-0.04);
  T("ENCORE", 6 * ts, 6 * ts, 150 * ts, TEAL, "center");
  T("ENCORE", 0, 0, 150 * ts, PINK, "center");
  ctx.restore();
  ctx.font = "44px " + FONT;
  const ss = Math.min(ts, (w * 0.88) / ctx.measureText("AT THE END OF THE WORLD").width);
  T("AT THE END OF THE WORLD", w / 2, ty + 62 * ts, 44 * ss, INK, "center", YEL);
  // grain over everything
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = grainPat;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}
