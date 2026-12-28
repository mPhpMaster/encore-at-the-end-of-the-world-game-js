"use strict";
// ================= UI HELPERS =================
function T(s, x, y, size, col, align, off) {
  ctx.font = size + "px " + FONT;
  ctx.textAlign = align || "left";
  if (off) {
    ctx.fillStyle = off;
    ctx.fillText(s, x + Math.max(2, size * 0.06), y + Math.max(2, size * 0.05));
  }
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}
function panel(x, y, w, h, col, off) {
  ctx.fillStyle = off || TEAL;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(x + 4, y + 4, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}
function inR(x, y, w, h) {
  return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
}
function btn(x, y, w, h, label, col, fn, size) {
  const [hv, act] = focusable(x, y, w, h);
  panel(x, y, w, h, hv ? YEL : col, hv ? PINK : TEAL);
  if (hv && UIF.idx >= 0 && UIF.list.length - 1 === UIF.idx) focusRing(x, y, w, h);
  let sz = size || 16;
  ctx.font = sz + "px " + FONT;
  while (sz > 9 && ctx.measureText(label).width > w - 12) {
    sz--;
    ctx.font = sz + "px " + FONT;
  }
  T(label, x + w / 2, y + h / 2 + sz * 0.36, sz, INK, "center");
  if (act) fn();
}
// dashed ink ring around the keyboard/gamepad-focused widget
function focusRing(x, y, w, h) {
  ctx.save();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.lineDashOffset = -G.t * 30;
  ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
  ctx.restore();
}
function wrapT(s, x, y, mw, size, col, lh) {
  ctx.font = size + "px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = col;
  const words = s.split(" ");
  let line = "",
    yy = y;
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > mw && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lh; // y of the next free line
}
function bar(x, y, w, h, f, col, bg) {
  ctx.fillStyle = bg || "rgba(58,34,64,0.18)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = TEAL;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(x + 2, y + 2, w * clamp(f, 0, 1), h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w * clamp(f, 0, 1), h);
}
function mmss(t) {
  t = Math.max(0, t | 0);
  return ((t / 60) | 0) + ":" + ("0" + (t % 60)).slice(-2);
}
