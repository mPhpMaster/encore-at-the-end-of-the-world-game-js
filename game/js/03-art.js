"use strict";
// ================= ART PRE-RENDER =================
function mkC(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
const grainC = mkC(256, 256);
(function () {
  const g = grainC.getContext("2d");
  const id = g.createImageData(256, 256);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = Math.random();
    const v = n < 0.5 ? 120 : 90;
    d[i] = v + 40;
    d[i + 1] = v + 20;
    d[i + 2] = v;
    d[i + 3] = n < 0.12 ? 60 : n < 0.3 ? 25 : 0;
  }
  g.putImageData(id, 0, 0);
  g.globalAlpha = 0.08;
  g.strokeStyle = "#7a5c3a";
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    const x = rnd() * 256,
      y = rnd() * 256;
    g.moveTo(x, y);
    g.lineTo(x + rr(-20, 20), y + rr(-3, 3));
    g.stroke();
  }
})();
const grainPat = ctx.createPattern(grainC, "repeat");
function halftone(col, sz, rad) {
  const c = mkC(sz, sz),
    g = c.getContext("2d");
  g.fillStyle = col;
  g.beginPath();
  g.arc(sz / 2, sz / 2, rad, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(0, 0, rad * 0.6, 0, TAU);
  g.arc(sz, 0, rad * 0.6, 0, TAU);
  g.arc(0, sz, rad * 0.6, 0, TAU);
  g.arc(sz, sz, rad * 0.6, 0, TAU);
  g.fill();
  return ctx.createPattern(c, "repeat");
}
const HT = {
  pink: halftone(PINK, 8, 2.4),
  teal: halftone(TEAL, 8, 2.4),
  yel: halftone(YEL, 8, 2.6),
  grey: halftone(GREY, 7, 2),
  tealS: halftone(TEAL, 6, 1.4),
  pinkS: halftone(PINK, 6, 1.4),
};
// Hush silhouettes (photocopied cut-outs)
function shapePath(g, t, w, h) {
  g.beginPath();
  if (t === 0) {
    g.arc(w * 0.5, h * 0.2, w * 0.2, 0, TAU);
    g.moveTo(w * 0.18, h * 0.38);
    g.lineTo(w * 0.82, h * 0.38);
    g.lineTo(w * 0.92, h * 0.75);
    g.lineTo(w * 0.7, h * 0.75);
    g.lineTo(w * 0.72, h);
    g.lineTo(w * 0.56, h);
    g.lineTo(w * 0.5, h * 0.8);
    g.lineTo(w * 0.44, h);
    g.lineTo(w * 0.28, h);
    g.lineTo(w * 0.3, h * 0.75);
    g.lineTo(w * 0.08, h * 0.75);
    g.closePath();
  } else if (t === 1) {
    g.ellipse(w * 0.5, h * 0.1, w * 0.26, h * 0.09, 0, 0, TAU);
    g.moveTo(w * 0.3, h * 0.2);
    g.lineTo(w * 0.7, h * 0.2);
    g.lineTo(w * 0.62, h);
    g.lineTo(w * 0.38, h);
    g.closePath();
    g.rect(w * 0.46, h * 0.02, w * 0.1, h * 0.16);
    g.moveTo(w * 0.7, h * 0.25);
    g.lineTo(w, h * 0.12);
    g.lineTo(w * 0.95, h * 0.08);
    g.lineTo(w * 0.68, h * 0.2);
  } else if (t === 2) {
    g.ellipse(w * 0.5, h * 0.5, w * 0.48, h * 0.4, 0, 0, TAU);
  } else if (t === 3) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * h * 0.5);
      g.lineTo(w / 2 + Math.cos(a + 0.45) * w * 0.22, h / 2 + Math.sin(a + 0.45) * h * 0.22);
    }
    g.closePath();
    g.moveTo(w * 0.7, h * 0.5);
    g.arc(w / 2, h / 2, w * 0.25, 0, TAU);
  } else if (t === 4) {
    g.moveTo(w * 0.35, 0);
    g.lineTo(w * 0.65, 0);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
  } else if (t === 5) {
    g.arc(w * 0.42, h * 0.22, w * 0.17, 0, TAU);
    g.rect(w * 0.2, h * 0.08, w * 0.48, h * 0.08);
    g.moveTo(w * 0.15, h * 0.38);
    g.lineTo(w * 0.7, h * 0.36);
    g.lineTo(w * 0.75, h * 0.8);
    g.lineTo(w * 0.62, h);
    g.lineTo(w * 0.25, h);
    g.lineTo(w * 0.12, h * 0.7);
    g.closePath();
    g.moveTo(w * 0.62, h * 0.4);
    g.arc(w * 0.78, h * 0.55, w * 0.22, 0, TAU);
  } else if (t === 6) {
    g.arc(w * 0.5, h * 0.13, w * 0.11, 0, TAU);
    g.moveTo(w * 0.3, h * 0.25);
    g.lineTo(w * 0.7, h * 0.25);
    g.lineTo(w * 0.82, h * 0.7);
    g.lineTo(w, h);
    g.lineTo(w * 0.6, h * 0.8);
    g.lineTo(w * 0.55, h);
    g.lineTo(w * 0.45, h);
    g.lineTo(w * 0.4, h * 0.8);
    g.lineTo(0, h);
    g.lineTo(w * 0.18, h * 0.7);
    g.closePath();
    g.moveTo(w * 0.7, h * 0.3);
    g.lineTo(w, h * 0.02);
    g.lineTo(w * 0.97, 0);
    g.lineTo(w * 0.66, h * 0.28);
  }
}
function makeSprite(t, w, h) {
  const pad = 10,
    c = mkC(w + pad * 2, h + pad * 2),
    g = c.getContext("2d");
  g.translate(pad, pad);
  g.globalAlpha = 0.25;
  g.fillStyle = DGREY;
  g.save();
  g.translate(-3, 2);
  shapePath(g, t, w, h);
  g.fill("evenodd");
  g.restore();
  g.save();
  g.translate(2, -2);
  shapePath(g, t, w, h);
  g.fill("evenodd");
  g.restore();
  g.globalAlpha = 1;
  g.fillStyle = t === 6 ? "#5f5b57" : GREY;
  shapePath(g, t, w, h);
  g.fill("evenodd");
  g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < (w * h) / 12; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(40,38,36,0.35)" : "rgba(230,225,215,0.3)";
    g.fillRect(rnd() * w, rnd() * h, rr(1, 3), rr(1, 2));
  }
  for (let y = 0; y < h; y += rr(4, 9)) {
    g.fillStyle = "rgba(30,28,26," + rr(0.08, 0.25) + ")";
    g.fillRect(-pad, y, w + pad * 2, rr(1, 2));
  }
  if (t === 4) {
    g.fillStyle = "rgba(20,20,20,0.5)";
    g.fillRect(w * 0.48, h * 0.15, w * 0.06, h * 0.7);
  }
  const f = mkC(c.width, c.height),
    fg = f.getContext("2d");
  fg.drawImage(c, 0, 0);
  fg.globalCompositeOperation = "source-atop";
  fg.fillStyle = WHITE;
  fg.fillRect(0, 0, f.width, f.height);
  return { n: c, f: f, w: c.width, h: c.height };
}
const SPR = [
  makeSprite(0, 34, 46),
  makeSprite(1, 26, 84),
  makeSprite(2, 64, 52),
  makeSprite(3, 26, 26),
  makeSprite(4, 46, 58),
  makeSprite(5, 40, 44),
  makeSprite(6, 150, 200),
];
// decal / ground layer
const dc = mkC(W, H),
  dg = dc.getContext("2d");
let stampBudget = 0;
function dWrap(x, r, fn) {
  fn(x);
  if (x < r) fn(x + W);
  else if (x > W - r) fn(x - W);
}
function stampText(x, y, txt, col, size) {
  if (stampBudget <= 0) return;
  stampBudget--;
  dg.save();
  dg.globalAlpha = 0.45;
  dg.globalCompositeOperation = "multiply";
  dg.font = size + "px " + FONT;
  dg.textAlign = "center";
  dg.textBaseline = "middle";
  const rot = rr(-0.4, 0.4);
  dWrap(x, size * 2, (xx) => {
    dg.save();
    dg.translate(xx + 2, y + 2);
    dg.rotate(rot);
    dg.fillStyle = TEAL;
    dg.globalAlpha = 0.2;
    dg.fillText(txt, 0, 0);
    dg.translate(-2, -2);
    dg.fillStyle = col;
    dg.globalAlpha = 0.42;
    dg.fillText(txt, 0, 0);
    dg.restore();
  });
  dg.restore();
}
function splat(x, y, col, r) {
  if (stampBudget <= 0) return;
  stampBudget--;
  dg.save();
  dg.globalCompositeOperation = "multiply";
  dg.globalAlpha = 0.3;
  dg.fillStyle = col;
  dWrap(x, r * 3, (xx) => {
    dg.beginPath();
    dg.arc(xx, y, r, 0, TAU);
    for (let i = 0; i < 7; i++) {
      const a = rnd() * TAU,
        d = r * rr(0.8, 2.4);
      dg.moveTo(xx + Math.cos(a) * d, y + Math.sin(a) * d);
      dg.arc(xx + Math.cos(a) * d, y + Math.sin(a) * d, r * rr(0.12, 0.4), 0, TAU);
    }
    dg.fill();
  });
  dg.restore();
}
const VENUES = [
  { n: "SUBWAY PLATFORM", bpm: 90, key: 0 },
  { n: "LAUNDROMAT", bpm: 103, key: 3 },
  { n: "ROOFTOP", bpm: 116, key: 5 },
  { n: "NIGHT MARKET", bpm: 130, key: -2 },
  { n: "FLOODED CATHEDRAL", bpm: 143, key: 2 },
  { n: "STADIUM", bpm: 156, key: 7 },
  { n: "RADIO TOWER", bpm: 170, key: -5 },
];
const BOSSES = [
  "THE SILENT MAESTRO",
  "THE DEAD AIR DJ",
  "THE LAST USHER",
  "THE NOISE GATE",
  "THE VOLUME BARON",
  "THE CENSOR",
  "THE FINAL HUSH",
];
// every venue gets its own paper stock, ink pair and floor, so a new song looks like a new place
const VLOOK = [
  { paper: "#e8e6dc", inks: [TEAL, YEL, TEAL], floor: "tiles" }, // subway: cold tiles, safety yellow
  { paper: "#e3ece9", inks: [TEAL, PINK, TEAL], floor: "checker" }, // laundromat: mint, chequered lino
  { paper: "#f5e1c8", inks: [PINK, YEL, PINK], floor: "gravel" }, // rooftop: dusk orange, gravel
  { paper: "#f1ddd3", inks: [YEL, PINK, YEL], floor: "lights" }, // night market: lantern light
  { paper: "#d9e8e4", inks: [TEAL, TEAL, YEL], floor: "ripples" }, // flooded cathedral: green water
  { paper: "#eef0d8", inks: [PINK, YEL, TEAL], floor: "pitch" }, // stadium: pitch lines
  { paper: "#ece0e8", inks: [PINK, TEAL, PINK], floor: "waves" }, // radio tower: signal waves
];
function venueFloor(g, kind) {
  g.save();
  if (kind === "tiles") {
    g.strokeStyle = TEAL;
    g.globalAlpha = 0.14;
    g.lineWidth = 2;
    for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  } else if (kind === "checker") {
    g.fillStyle = HT.teal;
    g.globalAlpha = 0.16;
    for (let y = 0; y < H; y += 70) for (let x = (y / 70) % 2 ? 70 : 0; x < W; x += 140) g.fillRect(x, y, 70, 70);
  } else if (kind === "gravel") {
    g.fillStyle = INK;
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = 0.05 + rnd() * 0.07;
      g.fillRect(rnd() * W, rnd() * H, rr(2, 5), rr(2, 4));
    }
  } else if (kind === "lights") {
    // lantern strings zig-zagging across the market
    for (let y = 140; y < H; y += 260) {
      g.strokeStyle = INK;
      g.globalAlpha = 0.18;
      g.lineWidth = 2;
      g.beginPath();
      for (let x = 0; x <= W; x += 120) g.lineTo(x, y + (x / 120) % 2 * 40);
      g.stroke();
      for (let x = 60; x < W; x += 120) {
        g.globalAlpha = 0.32;
        g.fillStyle = [YEL, PINK, TEAL][(x / 120 | 0) % 3];
        g.beginPath();
        g.ellipse(x, y + 22, 14, 18, 0, 0, TAU);
        g.fill();
      }
    }
  } else if (kind === "ripples") {
    g.strokeStyle = TEAL;
    g.lineWidth = 3;
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * H;
      for (let k = 1; k <= 3; k++) {
        g.globalAlpha = 0.16 / k;
        g.beginPath();
        g.ellipse(x, y, 30 * k, 10 * k, 0, 0, TAU);
        g.stroke();
      }
    }
  } else if (kind === "pitch") {
    g.fillStyle = HT.teal;
    g.globalAlpha = 0.1;
    for (let x = 0; x < W; x += 240) g.fillRect(x, 0, 120, H);
    g.strokeStyle = "#ffffff";
    g.globalAlpha = 0.55;
    g.lineWidth = 6;
    for (let x = 0; x < W; x += 480) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  } else if (kind === "waves") {
    g.strokeStyle = PINK;
    g.lineWidth = 3;
    for (let y = 30; y < H; y += 46) {
      g.globalAlpha = 0.12;
      g.beginPath();
      for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 10);
      g.stroke();
    }
  }
  g.restore();
}
function buildVenueBg(vi, loop) {
  const g = dg;
  const look = VLOOK[vi] || VLOOK[0];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.fillStyle = look.paper;
  g.fillRect(0, 0, W, H);
  const inks = look.inks;
  g.globalCompositeOperation = "multiply";
  venueFloor(g, look.floor);
  // torn flyer layers
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W,
      y = rnd() * H,
      w = rr(120, 340),
      h = rr(140, 300),
      c = inks[i % 3];
    g.save();
    g.translate(x, y);
    g.rotate(rr(-0.25, 0.25));
    g.globalAlpha = rr(0.08, 0.18);
    g.fillStyle = i % 4 === 0 ? (c === PINK ? HT.pink : c === TEAL ? HT.teal : HT.yel) : c;
    g.beginPath();
    g.moveTo(0, 0);
    for (let k = 0; k <= 10; k++) g.lineTo((w * k) / 10, rr(-6, 6));
    for (let k = 0; k <= 10; k++) g.lineTo(w + rr(-6, 6), (h * k) / 10);
    for (let k = 10; k >= 0; k--) g.lineTo((w * k) / 10, h + rr(-8, 8));
    g.closePath();
    g.fill();
    g.globalAlpha = 0.16;
    g.fillStyle = inks[(i + 1) % 3];
    g.font = (rr(22, 46) | 0) + "px " + FONT;
    g.fillText(
      ["NO SILENCE", "LIVE!", "TONIGHT", "ENCORE", "LOUD", "PLAY ON", "HUSH = DEATH", "DRUMS"][i % 8],
      12,
      h * 0.4,
    );
    g.restore();
  }
  g.globalAlpha = 0.3; // the venue signature shapes read clearly now
  if (vi === 0) {
    for (let x = 0; x < W; x += 40) {
      g.fillStyle = x % 80 ? TEAL : YEL;
      g.fillRect(x, 0, 36, 120);
    }
    g.fillStyle = YEL;
    g.globalAlpha = 0.35;
    g.fillRect(0, H - 90, W, 26);
    g.globalAlpha = 0.2;
    g.fillStyle = HT.grey;
    g.fillRect(0, H - 64, W, 64);
  } else if (vi === 1) {
    for (let x = 80; x < W; x += 260) {
      g.fillStyle = TEAL;
      g.fillRect(x, 40, 180, 190);
      g.fillStyle = PAPER;
      g.globalAlpha = 0.5;
      g.beginPath();
      g.arc(x + 90, 140, 62, 0, TAU);
      g.fill();
      g.globalAlpha = 0.3;
      g.fillStyle = PINK;
      g.beginPath();
      g.arc(x + 90, 140, 46, 0, TAU);
      g.fill();
    }
  } else if (vi === 2) {
    for (let x = 0; x < W; x += rr(60, 140)) {
      const h = rr(80, 260);
      g.fillStyle = x % 3 < 1.5 ? TEAL : PINK;
      g.fillRect(x, H - h, rr(50, 120), h);
    }
    for (let x = 200; x < W; x += 700) {
      g.fillStyle = YEL;
      g.fillRect(x, 60, 90, 110);
      g.fillRect(x + 10, 170, 10, 80);
      g.fillRect(x + 70, 170, 10, 80);
    }
  } else if (vi === 3) {
    for (let x = 0; x < W; x += 60) {
      g.fillStyle = [PINK, YEL, TEAL][((x / 60) % 3) | 0];
      g.beginPath();
      g.ellipse(x + 30, 60 + Math.sin(x * 0.01) * 30, 16, 22, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = PINK;
    g.fillRect(0, H - 160, W, 10);
  } else if (vi === 4) {
    for (let x = 0; x < W; x += 320) {
      g.fillStyle = TEAL;
      g.beginPath();
      g.moveTo(x, 300);
      g.lineTo(x, 120);
      g.arc(x + 120, 120, 120, Math.PI, 0);
      g.lineTo(x + 240, 300);
      g.closePath();
      g.fill();
    }
    g.fillStyle = HT.teal;
    g.globalAlpha = 0.25;
    g.fillRect(0, H * 0.55, W, H * 0.45);
  } else if (vi === 5) {
    for (let y = 0; y < 200; y += 24) {
      g.fillStyle = y % 48 ? PINK : YEL;
      g.fillRect(0, y, W, 14);
    }
    g.fillStyle = TEAL;
    g.globalAlpha = 0.12;
    g.fillRect(0, H * 0.5 - 3, W, 6);
    g.beginPath();
    g.arc(W / 2, H / 2, 140, 0, TAU);
    g.lineWidth = 6;
    g.strokeStyle = TEAL;
    g.stroke();
  } else {
    for (let x = 300; x < W; x += 900) {
      g.strokeStyle = PINK;
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(x - 140, H);
      g.lineTo(x, 40);
      g.lineTo(x + 140, H);
      for (let y = 100; y < H; y += 80) {
        const s = ((y - 40) / (H - 40)) * 140;
        g.moveTo(x - s, y);
        g.lineTo(x + s, y + 80);
        g.moveTo(x + s, y);
        g.lineTo(x - s, y + 80);
      }
      g.stroke();
      g.fillStyle = YEL;
      for (let r = 1; r < 4; r++) {
        g.beginPath();
        g.arc(x, 40, r * 40, -2.4, -0.7);
        g.lineWidth = 10;
        g.strokeStyle = YEL;
        g.stroke();
      }
    }
  }
  // hand-lettered venue posters
  for (let x = 200; x < W; x += 1100) {
    g.save();
    g.translate(x, H * 0.42 + rr(-60, 60));
    g.rotate(rr(-0.08, 0.08));
    g.globalAlpha = 0.13;
    g.fillStyle = inks[vi % 3];
    g.font = "92px " + FONT;
    g.fillText(VENUES[vi].n, 0, 0);
    g.globalAlpha = 0.1;
    g.fillStyle = inks[(vi + 1) % 3];
    g.fillText(VENUES[vi].n, 5, 4);
    g.font = "30px " + FONT;
    g.globalAlpha = 0.16;
    g.fillText(loop ? "INFINITE TOUR - REMIX " + loop : "ONE NIGHT ONLY - " + VENUES[vi].bpm + " BPM", 6, 44);
    g.restore();
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}

