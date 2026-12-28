"use strict";
// ================= MAIN LOOP =================
let last = performance.now();
G.dt = 0.016;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  tick(dt);
}
function tick(dt) {
  G.dt = dt;
  G.t += dt;
  // world time only runs while actually playing: pause, level-up cards, the grid editor and ads freeze
  // everything on the field (animations included) and cut the backing music
  const live = G.state === "play" && !G.gridOpen && !PLAT.adActive;
  if (live) G.wt = (G.wt || 0) + dt;
  freezeMusic(!live && (G.state === "pause" || G.state === "card" || G.state === "play"));
  G.frame++;
  stampBudget = 6;
  G.SC = Math.max(VH / 780, Math.min(0.72, VW / 1100));
  pollPad(dt);
  uiNavBegin();
  if (kp("KeyM")) toggleMute();
  const prevState = G.state;
  try {
    if (PLAT.adActive) {
      // a video ad is being requested/shown: freeze everything, draw a calm card
      drawAdWait();
    } else if (G.state === "play") {
      updatePlay(dt);
      if (G.state === "play" || G.state === "card" || G.state === "pause") {
        drawWorld();
        drawHUD();
        if (G.gridOpen) drawGridView();
      } else if (G.state === "dead") {
        drawWorld();
      }
    } else if (G.state === "card") {
      drawWorld();
      drawHUD();
      drawCards();
    } else if (G.state === "pause") {
      drawWorld();
      drawHUD();
      drawPause();
    } else if (G.state === "map") drawMap(dt);
    else if (G.state === "shop") drawShop();
    else if (G.state === "title") drawTitle();
    else if (G.state === "dead" || G.state === "victory" || G.state === "dailyDone") {
      G.endT = (G.endT || 0) + dt;
      drawWorld();
      drawEnd(G.state === "victory" || G.state === "dailyDone");
    }
  } catch (err) {
    console.error(err);
  }
  if (G.state !== prevState) {
    UIF.idx = -1;
    G.endT = 0;
    G.help = 0;
    _tourCacheT = -1;
  }
  PLAT.sync(dt);
  mouse.clicked = false;
  mouse.released = false;
  if (mouse.touchUp) {
    mouse.touchUp = false;
    mouse.x = mouse.y = -9999;
  }
  for (const k in pressed) pressed[k] = false;
}
function drawAdWait() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, VW, VH);
  T("INTERMISSION", VW / 2, VH / 2, Math.min(40, VW / 16), PINK, "center", TEAL);
}
// Boot: draw the title immediately, initialise the SDK in the background.
if (typeof drawCover === "function" && /[?&]cover/.test(location.search)) {
  // dev-only cover export mode: ?cover=1920x1080 renders at that exact size; __exportCover() returns a PNG data URL
  const m = /cover=([0-9]+)x([0-9]+)/.exec(location.search);
  if (m) {
    removeEventListener("resize", resize);
    DPR = 1;
    VW = +m[1];
    VH = +m[2];
    cv.width = VW;
    cv.height = VH;
  }
  window.__exportCover = () => {
    drawCover();
    return cv.toDataURL("image/png");
  };
  const draw = () => { drawCover(); requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
} else {
  requestAnimationFrame(frame);
  PLAT.init();
}

// Debug/test hook (used by tools/smoke-test). Harmless in production.
window.__encore = {
  get state() {
    return G.state;
  },
  get player() {
    return { x: P.x, y: P.y, hp: P.hp, mhp: P.mhp };
  },
  get enemies() {
    return EN.n;
  },
  get run() {
    return G.run;
  },
  start() {
    newRun();
    return true;
  },
  // advance the simulation deterministically (tests): n frames of dt seconds
  step(n, dt) {
    for (let i = 0; i < n; i++) tick(dt || 1 / 60);
    return G.state;
  },
  key(code, down) {
    if (down && !keys[code]) pressed[code] = true;
    keys[code] = !!down;
  },
  get meta() {
    return META;
  },
};
