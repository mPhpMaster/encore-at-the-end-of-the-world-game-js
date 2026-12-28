"use strict";
// ================= ICONS =================
// Pictograms in the game's riso / photocopy look: solid ink cut-outs with paper knock-outs,
// a misregistered second colour layer underneath, and speckled grain + scan lines on the ink.
// Each (id, pixel size, background) is drawn once into an offscreen canvas and reused.
//   instruments: 0 kick, 1 snare, 2 hi-hat, 3 bass, 4 brass, 5 choir, 6 cymbal
//   stats: "s0" volume, "s1" reverb, "s2" echo, "s3" distortion, "s4" harmony
//   grid: "col" (add a step), "row" (add a track)
const ICON_PAPER = "#fbf3df";
function iconPaths(g, id) {
  const K = INK, W = ICON_PAPER;
  const fillE = (x, y, rx, ry, rot, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    g.fill();
  };
  const strokeE = (x, y, rx, ry, rot, col, lw, a0 = 0, a1 = TAU) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (a0 !== 0 || a1 !== TAU) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, rot || 0, a0, a1);
    }
    g.stroke();
  };
  const line = (pts, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  };
  const poly = (pts, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fill();
  };
  const rect = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const stand = (top) => {
    line([0, top, 0, 0.42], K, 0.1);
    line([-0.26, 0.48, 0, 0.3, 0.26, 0.48], K, 0.09);
  };
  switch (id) {
    case 0: // kick drum: big shell, paper head, lugs, beater
      fillE(0, 0.02, 0.46, 0.46, 0, K);
      fillE(0, 0.02, 0.33, 0.33, 0, W);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        fillE(Math.cos(a) * 0.4, 0.02 + Math.sin(a) * 0.4, 0.04, 0.04, 0, W);
      }
      fillE(0, 0.02, 0.14, 0.14, 0, K);
      fillE(-0.04, -0.02, 0.04, 0.04, 0, W);
      break;
    case 1: // snare: dark shell with paper lugs, paper head, two sticks
      rect(-0.42, -0.04, 0.84, 0.34, K);
      fillE(0, 0.3, 0.42, 0.12, 0, K);
      line([-0.42, 0.06, -0.28, 0.22, -0.14, 0.06, 0, 0.22, 0.14, 0.06, 0.28, 0.22, 0.42, 0.06], W, 0.05);
      fillE(0, -0.04, 0.42, 0.13, 0, K);
      fillE(0, -0.05, 0.35, 0.08, 0, W);
      line([-0.4, -0.5, 0.06, -0.16], K, 0.09);
      line([0.4, -0.5, -0.06, -0.16], K, 0.09);
      fillE(-0.4, -0.5, 0.06, 0.06, 0, K);
      fillE(0.4, -0.5, 0.06, 0.06, 0, K);
      break;
    case 2: // hi-hat: two thick cymbals on a stand
      stand(-0.34);
      fillE(0, -0.12, 0.46, 0.1, 0, K);
      strokeE(0, -0.13, 0.3, 0.05, 0, W, 0.035);
      fillE(0, -0.32, 0.46, 0.1, 0, K);
      strokeE(0, -0.33, 0.3, 0.05, 0, W, 0.035);
      fillE(0, -0.4, 0.09, 0.06, 0, K);
      break;
    case 3: // bass guitar: dark body, paper pickguard + pickups, pegs
      g.save();
      g.rotate(-0.72);
      rect(-0.055, -0.52, 0.11, 0.48, K);
      rect(-0.1, -0.6, 0.2, 0.14, K);
      fillE(-0.13, -0.56, 0.035, 0.035, 0, W);
      fillE(0.13, -0.56, 0.035, 0.035, 0, W);
      fillE(0, 0.2, 0.26, 0.3, 0, K);
      fillE(0.0, 0.26, 0.17, 0.18, 0, W);
      rect(-0.1, 0.12, 0.2, 0.05, K);
      rect(-0.1, 0.27, 0.2, 0.05, K);
      line([0, -0.5, 0, 0.36], W, 0.025);
      g.restore();
      break;
    case 4: // trumpet: big flared bell, tubing loop, valves
      g.lineCap = "round";
      line([-0.48, 0.02, 0.1, 0.02], K, 0.11);
      g.strokeStyle = K;
      g.lineWidth = 0.09;
      g.beginPath();
      g.moveTo(-0.3, 0.02);
      g.lineTo(-0.3, 0.22);
      g.lineTo(0.06, 0.22);
      g.lineTo(0.06, 0.02);
      g.stroke();
      for (const vx of [-0.2, -0.07, 0.06]) {
        rect(vx - 0.04, -0.26, 0.08, 0.26, K);
        rect(vx - 0.065, -0.32, 0.13, 0.07, K);
      }
      g.fillStyle = K;
      g.beginPath();
      g.moveTo(0.06, -0.06);
      g.quadraticCurveTo(0.3, -0.08, 0.48, -0.32);
      g.lineTo(0.48, 0.36);
      g.quadraticCurveTo(0.3, 0.12, 0.06, 0.1);
      g.closePath();
      g.fill();
      fillE(0.48, 0.02, 0.06, 0.33, 0, W);
      fillE(0.49, 0.02, 0.025, 0.24, 0, K);
      break;
    case 5: // choir: a singer's head, mouth wide open, a note flying out
      fillE(-0.1, 0.1, 0.36, 0.36, 0, K);
      strokeE(-0.23, 0.0, 0.07, 0.05, 0, W, 0.05, Math.PI, TAU);
      strokeE(0.03, 0.0, 0.07, 0.05, 0, W, 0.05, Math.PI, TAU);
      fillE(-0.1, 0.22, 0.1, 0.13, 0, W);
      fillE(-0.1, 0.26, 0.06, 0.06, 0, K);
      fillE(0.3, -0.2, 0.1, 0.075, -0.4, K);
      line([0.39, -0.2, 0.39, -0.52], K, 0.07);
      line([0.39, -0.52, 0.5, -0.4], K, 0.07);
      break;
    case 6: // crash cymbal: tilted, grooved, with impact strokes
      stand(-0.1);
      fillE(0, -0.12, 0.47, 0.15, -0.22, K);
      strokeE(0, -0.12, 0.33, 0.1, -0.22, W, 0.03);
      strokeE(0, -0.12, 0.2, 0.06, -0.22, W, 0.03);
      fillE(0, -0.14, 0.08, 0.05, -0.22, W);
      line([-0.5, -0.46, -0.36, -0.35], K, 0.07);
      line([0.0, -0.52, 0.0, -0.38], K, 0.07);
      line([0.5, -0.48, 0.36, -0.37], K, 0.07);
      break;
    case "s0": // volume: speaker + loud waves
      poly([-0.46, -0.14, -0.26, -0.14, -0.04, -0.36, -0.04, 0.36, -0.26, 0.14, -0.46, 0.14], K);
      for (const r of [0.17, 0.31, 0.45]) strokeE(-0.02, 0, r, r, 0, K, 0.08, -0.75, 0.75);
      break;
    case "s1": // reverb: a source with spreading rings
      fillE(-0.36, 0, 0.1, 0.1, 0, K);
      [0.24, 0.45, 0.66].forEach((r, k) => {
        g.globalAlpha = 1 - k * 0.25;
        strokeE(-0.36, 0, r, r, 0, K, 0.08, -0.62, 0.62);
      });
      g.globalAlpha = 1;
      break;
    case "s2": // echo: repeats that fade out
      [[-0.26, 0.2, 1], [0.08, 0.14, 0.6], [0.34, 0.09, 0.32]].forEach(([x, r, a]) => {
        g.globalAlpha = a;
        fillE(x, 0, r, r, 0, K);
      });
      g.globalAlpha = 1;
      break;
    case "s3": // distortion: lightning
      poly([0.12, -0.52, -0.3, 0.08, -0.04, 0.08, -0.14, 0.52, 0.3, -0.1, 0.04, -0.1], K);
      break;
    case "s4": // harmony: a three-note chord
      for (const [x, y] of [[-0.16, 0.34], [0.0, 0.16], [-0.16, -0.02]]) fillE(x, y, 0.13, 0.095, -0.4, K);
      line([0.1, 0.14, 0.1, -0.5], K, 0.07);
      line([0.1, -0.5, 0.28, -0.32], K, 0.07);
      break;
    case "p_maxhp": // a big heart
    case "p_regen": {
      // heart: two lobes + a point
      fillE(-0.18, -0.12, 0.24, 0.24, 0, K);
      fillE(0.18, -0.12, 0.24, 0.24, 0, K);
      poly([-0.42, -0.04, 0.42, -0.04, 0, 0.46], K);
      if (id === "p_regen") {
        // paper "+" cut out of the heart: health coming back
        rect(-0.05, -0.2, 0.1, 0.36, W);
        rect(-0.18, -0.07, 0.36, 0.1, W);
      } else fillE(-0.2, -0.18, 0.07, 0.05, -0.6, W);
      break;
    }
    case "p_mag": // horseshoe magnet pulling a coin
      g.lineCap = "butt";
      strokeE(-0.08, -0.02, 0.28, 0.28, 0, K, 0.16, Math.PI * 0.5, Math.PI * 1.5);
      rect(-0.1, -0.38, 0.3, 0.16, K);
      rect(-0.1, 0.18, 0.3, 0.16, K);
      rect(0.06, -0.38, 0.14, 0.16, W);
      rect(0.06, 0.18, 0.14, 0.16, W);
      fillE(0.38, -0.02, 0.1, 0.1, 0, K);
      line([0.22, -0.18, 0.3, -0.12], K, 0.04);
      line([0.22, 0.14, 0.3, 0.08], K, 0.04);
      break;
    case "p_speed": // a sneaker with speed lines
      poly([-0.3, 0.22, -0.3, -0.12, -0.08, -0.2, 0.02, 0.0, 0.42, 0.1, 0.46, 0.22], K);
      rect(-0.32, 0.22, 0.8, 0.08, K);
      line([-0.1, -0.08, 0.04, -0.08], W, 0.035);
      line([-0.06, 0.02, 0.1, 0.02], W, 0.035);
      line([-0.5, -0.12, -0.36, -0.12], K, 0.05);
      line([-0.54, 0.02, -0.36, 0.02], K, 0.05);
      line([-0.5, 0.16, -0.36, 0.16], K, 0.05);
      break;
    case "col":
    case "row": {
      const add = id === "col";
      const nc = add ? 4 : 3, nr = add ? 2 : 3, cs = 0.22;
      const x0 = -(nc * cs) / 2, y0 = -(nr * cs) / 2;
      rect(x0 - 0.04, y0 - 0.04, nc * cs + 0.08, nr * cs + 0.08, K);
      for (let r = 0; r < nr; r++)
        for (let c = 0; c < nc; c++) {
          const isNew = add ? c === nc - 1 : r === nr - 1;
          if (!isNew) rect(x0 + c * cs + 0.025, y0 + r * cs + 0.025, cs - 0.05, cs - 0.05, W);
        }
      const px = add ? x0 + (nc - 0.5) * cs : 0, py = add ? 0 : y0 + (nr - 0.5) * cs;
      line([px - 0.08, py, px + 0.08, py], W, 0.06);
      line([px, py - 0.08, px, py + 0.08], W, 0.06);
      break;
    }
  }
}
// misregistration colour: whatever reads best against the tile it sits on
function iconShadow(bg) {
  return bg === TEAL ? PINK : bg === PINK ? TEAL : bg === YEL ? PINK : TEAL;
}
const ICON_CACHE = new Map();
function iconImg(id, px, bg) {
  px = Math.max(8, Math.round(px));
  const key = id + ":" + px + ":" + DPR + ":" + (bg || "");
  let out = ICON_CACHE.get(key);
  if (out) return out;
  if (ICON_CACHE.size > 500) ICON_CACHE.clear();
  const S = Math.ceil(px * DPR), pad = Math.ceil(S * 0.08);
  // 1) the ink layer
  const a = mkC(S + pad * 2, S + pad * 2), ga = a.getContext("2d");
  ga.setTransform(S * 0.92, 0, 0, S * 0.92, pad + S / 2, pad + S / 2);
  ga.lineCap = ga.lineJoin = "round";
  iconPaths(ga, id);
  // photocopy texture on the ink only: speckles + faint scan lines (seeded, so icons never flicker)
  ga.setTransform(1, 0, 0, 1, 0, 0);
  ga.globalCompositeOperation = "source-atop";
  let seed = (String(id).charCodeAt(0) * 9301 + px * 49297) % 233280;
  const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const n = Math.floor((S * S) / 14);
  for (let i = 0; i < n; i++) {
    ga.fillStyle = rand() < 0.55 ? "rgba(255,245,225,0.22)" : "rgba(0,0,0,0.25)";
    ga.fillRect(rand() * a.width, rand() * a.height, 1 + rand() * 1.5 * DPR, 1 + rand() * DPR);
  }
  for (let y = 0; y < a.height; y += 3 + Math.floor(rand() * 5) * DPR) {
    ga.fillStyle = "rgba(251,243,223," + (0.06 + rand() * 0.12) + ")";
    ga.fillRect(0, y, a.width, DPR);
  }
  // 2) the misregistered colour layer = the same silhouette, recoloured, nudged down-right
  const b = mkC(a.width, a.height), gb = b.getContext("2d");
  gb.drawImage(a, 0, 0);
  gb.globalCompositeOperation = "source-in";
  gb.fillStyle = iconShadow(bg);
  gb.fillRect(0, 0, b.width, b.height);
  out = mkC(a.width, a.height);
  const go = out.getContext("2d"), off = Math.max(1, Math.round(S * 0.055));
  go.globalAlpha = 0.85;
  go.drawImage(b, off, off);
  go.globalAlpha = 1;
  go.drawImage(a, 0, 0);
  out._pad = pad / DPR;
  ICON_CACHE.set(key, out);
  return out;
}
// draw an icon centered at (cx, cy), px wide; bg = colour it sits on (picks the offset colour)
function icon(id, cx, cy, px, bg) {
  if (px < 6) return;
  const im = iconImg(id, px, bg), p = im._pad;
  ctx.drawImage(im, cx - px / 2 - p, cy - px / 2 - p, px + p * 2, px + p * 2);
}
// an instrument tile's content: icon + letter, laid out to fit the box
function instTile(v, x, y, w, h) {
  const ins = INST[v];
  if (w >= h * 1.4) {
    // wide (tape cells): icon left, letter right
    const s = Math.min(h * 0.86, w * 0.5);
    icon(v, x + w * 0.32, y + h / 2, s, ins.c);
    T(ins.g, x + w * 0.74, y + h * 0.72, Math.min(13, h * 0.62), INK, "center");
  } else {
    // square (grid, rack): icon on top, letter underneath
    const s = Math.min(w, h) * 0.62;
    icon(v, x + w / 2, y + h * 0.4, s, ins.c);
    T(ins.g, x + w / 2, y + h * 0.92, Math.max(8, Math.min(w, h) * 0.22), INK, "center");
  }
}
