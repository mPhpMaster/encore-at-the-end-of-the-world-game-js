"use strict";
// ================= GRID EDITOR =================
function drawLegacyGridView() {
  const R = G.run;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = "rgba(242,232,210,0.9)";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = HT.tealS;
  ctx.globalAlpha = 0.15;
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 1;
  T("THE SEQUENCER", VW / 2, 44, Math.min(36, VW / 20), PINK, "center", TEAL);
  T(
    touchMode
      ? "drag instruments between cells · drop on the rack to unplace · the game is paused · tap CLOSE when done"
      : "drag with the mouse, or ARROWS + ENTER to move (DEL: to rack) · game paused · TAB to close",
    VW / 2,
    66,
    Math.min(13, VW / 60),
    INK,
    "center",
  );
  const cs = Math.min(56, (VW * 0.8) / R.cols, (VH * 0.42) / R.rows),
    gw = cs * R.cols,
    gh = cs * R.rows,
    gx = (VW - gw) / 2,
    gy = 86;
  panel(gx - 30, gy - 10, gw + 40, gh + 20, "#f7eed3");
  ctx.fillStyle = YEL;
  ctx.fillRect(gx, gy - 8, cs, 4);
  let hover = null;
  for (let r = 0; r < R.rows; r++) {
    T(r + 1 + "", gx - 16, gy + r * cs + cs * 0.6, Math.min(14, cs * 0.4), INK, "center");
    for (let c = 0; c < R.cols; c++) {
      const x = gx + c * cs,
        y = gy + r * cs,
        v = R.grid[r][c];
      if (inR(x, y, cs, cs)) hover = { r, c };
      const isDrag = G.drag && G.drag.src === "cell" && G.drag.r === r && G.drag.c === c;
      if (v < 0 || isDrag) {
        ctx.strokeStyle = "rgba(58,34,64,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + cs / 2, y + cs / 2, cs * 0.18, 0, TAU);
        ctx.stroke();
      } else {
        ctx.fillStyle = INST[v].c;
        ctx.fillRect(x + 3, y + 3, cs - 6, cs - 6);
        instTile(v, x + 3, y + 3, cs - 6, cs - 6);
      }
      if (silencedRow(r)) {
        ctx.fillStyle = "rgba(119,115,109,0.5)";
        ctx.fillRect(x, y, cs, cs);
      }
    }
  }
  const ph = R.step < 0 ? 0 : R.step + R.stepT / stepDur();
  ctx.fillStyle = PINK;
  ctx.fillRect(gx + ph * cs - 1.5, gy - 6, 3, gh + 12);
  // rack
  const ry = gy + gh + 26,
    rh = Math.max(54, cs + 14);
  panel(20, ry, VW - 40, rh, "#efe2c4", PINK);
  T("RACK", 30, ry + 16, 12, INK);
  const rc = Math.min(46, rh - 14);
  let rackHover = inR(20, ry, VW - 40, rh),
    rackIdx = -1;
  R.rack.forEach((v, i) => {
    const x = 80 + i * (rc + 6),
      y = ry + 7;
    if (x > VW - 60) return;
    if (inR(x, y, rc, rc)) rackIdx = i;
    if (G.drag && G.drag.src === "rack" && G.drag.i === i) return;
    ctx.fillStyle = INST[v].c;
    ctx.fillRect(x, y, rc, rc);
    instTile(v, x, y, rc, rc);
  });
  if (!R.rack.length)
    T("empty - new instruments land here when the grid is full", 80, ry + rh / 2 + 4, 12, GREY);
  // instrument levels
  let ty = ry + rh + 30;
  T("INSTRUMENT           COPIES  VOL  REV  ECHO  DIST  HARM", 30, ty, 12, TEAL);
  ty += 18;
  for (let i = 0; i < 7; i++) {
    if (!owned(i)) continue;
    let n = 0;
    for (const row of R.grid) for (const v of row) if (v === i) n++;
    const l = R.lv[i];
    ctx.fillStyle = INST[i].c;
    ctx.fillRect(30, ty - 11, 12, 12);
    T(INST[i].n, 48, ty, 12, INK);
    T(n + "", 210, ty, 12, INK);
    T(l.join("      "), 268, ty, 12, INK);
    ty += 17;
  }
  let sx = Math.max(VW - 340, 560),
    sy2 = ry + rh + 30;
  if (VW > 900) {
    T("SYNERGIES", sx, sy2, 12, TEAL);
    sy2 += 18;
    for (const sn of SYN) {
      const on = R.syn[sn.id];
      T((on ? "[ON] " : "[  ] ") + sn.n, sx, sy2, 12, on ? PINK : INK);
      sy2 += 14;
      T(sn.h, sx + 10, sy2, 10, GREY);
      sy2 += 18;
    }
  }
  btn(VW - 120, 20, 100, 34, "CLOSE", PAPER, () => {
    G.gridOpen = false;
    G.drag = null;
    G.kpick = null;
  });
  // ---- keyboard / gamepad editing: arrows (D-pad) move a cursor, ENTER (pad A) picks up and places,
  // DELETE / X sends the instrument under the cursor to the rack. The bottom row of the cursor is the rack.
  if (!G.gcur) G.gcur = { r: 0, c: 0 };
  const gc = G.gcur;
  if (kp("ArrowLeft")) gc.c--;
  if (kp("ArrowRight")) gc.c++;
  if (kp("ArrowUp")) gc.r--;
  if (kp("ArrowDown")) gc.r++;
  const rackFit = Math.max(1, Math.floor((VW - 140) / (rc + 6)) + 1);
  gc.r = clamp(gc.r, 0, R.rack.length ? R.rows : R.rows - 1);
  gc.c = clamp(gc.c, 0, gc.r === R.rows ? Math.min(R.rack.length, rackFit) - 1 : R.cols - 1);
  const onRack = gc.r === R.rows;
  const kx = onRack ? 80 + gc.c * (rc + 6) : gx + gc.c * cs,
    ky = onRack ? ry + 7 : gy + gc.r * cs,
    ks = onRack ? rc : cs;
  if (!usingPointer || G.kpick) focusRing(kx, ky, ks, ks);
  if (G.kpick) {
    // the instrument being carried rides on the cursor
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = INST[G.kpick.inst].c;
    ctx.fillRect(kx + ks * 0.55, ky - ks * 0.35, ks * 0.6, ks * 0.6);
    instTile(G.kpick.inst, kx + ks * 0.55, ky - ks * 0.35, ks * 0.6, ks * 0.6);
    ctx.globalAlpha = 1;
  }
  if (kp("Enter")) {
    const k = G.kpick;
    if (!k) {
      if (!onRack && R.grid[gc.r][gc.c] >= 0) G.kpick = { src: "cell", r: gc.r, c: gc.c, inst: R.grid[gc.r][gc.c] };
      else if (onRack && R.rack[gc.c] !== undefined) G.kpick = { src: "rack", i: gc.c, inst: R.rack[gc.c] };
      else SND.flub();
    } else {
      G.kpick = null;
      if (!onRack) {
        const old = R.grid[gc.r][gc.c];
        if (k.src === "cell") {
          R.grid[k.r][k.c] = old;
          R.grid[gc.r][gc.c] = k.inst;
        } else {
          R.grid[gc.r][gc.c] = k.inst;
          R.rack.splice(k.i, 1);
          if (old >= 0) R.rack.push(old);
        }
      } else if (k.src === "cell") {
        R.grid[k.r][k.c] = -1;
        R.rack.push(k.inst);
      }
      calcSyn();
      SND.buy();
    }
  }
  if ((kp("Delete") || kp("Backspace") || kp("KeyX")) && !onRack && R.grid[gc.r][gc.c] >= 0) {
    R.rack.push(R.grid[gc.r][gc.c]);
    R.grid[gc.r][gc.c] = -1;
    G.kpick = null;
    calcSyn();
  }
  // drag & drop
  if (mouse.clicked && !G.drag) {
    if (hover && R.grid[hover.r][hover.c] >= 0) {
      G.drag = { src: "cell", r: hover.r, c: hover.c, inst: R.grid[hover.r][hover.c] };
      mouse.clicked = false;
    } else if (rackIdx >= 0) {
      G.drag = { src: "rack", i: rackIdx, inst: R.rack[rackIdx] };
      mouse.clicked = false;
    }
  }
  if (G.drag) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = INST[G.drag.inst].c;
    ctx.fillRect(mouse.x - cs / 2, mouse.y - cs / 2, cs - 6, cs - 6);
    instTile(G.drag.inst, mouse.x - cs / 2, mouse.y - cs / 2, cs - 6, cs - 6);
    ctx.globalAlpha = 1;
    if (!mouse.down || mouse.released) {
      const d = G.drag;
      G.drag = null;
      if (hover) {
        const old = R.grid[hover.r][hover.c];
        if (d.src === "cell") {
          R.grid[d.r][d.c] = old;
          R.grid[hover.r][hover.c] = d.inst;
        } else {
          R.grid[hover.r][hover.c] = d.inst;
          R.rack.splice(d.i, 1);
          if (old >= 0) R.rack.push(old);
        }
      } else if (rackHover && d.src === "cell") {
        R.grid[d.r][d.c] = -1;
        R.rack.push(d.inst);
      }
      calcSyn();
    }
  }
}

