"use strict";
// ================= INPUT =================
// keys[code] = held, pressed[code] = went down this frame (consumed by kp()).
const keys = {},
  pressed = {};
const BLOCK_KEYS = ["Tab", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"];
addEventListener("keydown", (e) => {
  if (BLOCK_KEYS.includes(e.code)) e.preventDefault();
  if (e.repeat && keys[e.code]) return;
  if (!keys[e.code]) pressed[e.code] = true;
  keys[e.code] = true;
  usingPointer = false;
  initAudio();
});
addEventListener("keyup", (e) => {
  keys[e.code] = false;
});
// stop the host page from scrolling with the wheel / pinch
addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
function releaseAll() {
  for (const k in keys) keys[k] = false;
  touches.joy = null;
  touches.jdx = touches.jdy = 0;
  touches.btn = {};
  mouse.down = false;
}
function autoPause() {
  if (G.state === "play") {
    G.state = "pause";
    G.drag = null;
  }
}
addEventListener("blur", () => {
  releaseAll();
  autoPause();
});
document.addEventListener("visibilitychange", () => {
  setMute("hidden", document.hidden);
  if (document.hidden) {
    releaseAll();
    autoPause();
  }
});
function kp(c) {
  if (pressed[c]) {
    pressed[c] = false;
    return true;
  }
  return false;
}
const mouse = { x: -9999, y: -9999, down: false, clicked: false, released: false, touchUp: false };
let touchMode = false,
  usingPointer = true;
const touches = { joy: null, joyX: 0, joyY: 0, jdx: 0, jdy: 0, btn: {} };
cv.addEventListener("mousedown", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.down = true;
  mouse.clicked = true;
  usingPointer = true;
  cv.focus();
  initAudio();
});
addEventListener("mousemove", (e) => {
  if (Math.abs(e.clientX - mouse.x) + Math.abs(e.clientY - mouse.y) > 2) {
    usingPointer = true;
    UIF.idx = -1;
  }
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
addEventListener("mouseup", () => {
  mouse.down = false;
  mouse.released = true;
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());
function touchBtnAt(x, y) {
  for (const b of TBTN) {
    if (Math.hypot(x - b.x, y - b.y) < b.r * 1.15) return b.id;
  }
  return null;
}
let TBTN = [];
cv.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    touchMode = true;
    usingPointer = true;
    UIF.idx = -1;
    initAudio();
    for (const t of e.changedTouches) {
      const x = t.clientX,
        y = t.clientY;
      if (G.state === "play" && !G.gridOpen) {
        const b = touchBtnAt(x, y);
        if (b) {
          touches.btn[t.identifier] = b;
          keys["T_" + b] = true;
          pressed["T_" + b] = true;
          continue;
        }
        // left 60% of the screen is a floating joystick
        if (x < VW * 0.6 && touches.joy === null) {
          touches.joy = t.identifier;
          touches.joyX = x;
          touches.joyY = y;
          touches.jdx = 0;
          touches.jdy = 0;
          continue;
        }
      }
      mouse.x = x;
      mouse.y = y;
      mouse.down = true;
      mouse.clicked = true;
      touches.btn[t.identifier] = "M";
    }
  },
  { passive: false },
);
cv.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === touches.joy) {
        touches.jdx = t.clientX - touches.joyX;
        touches.jdy = t.clientY - touches.joyY;
        // joystick base follows the thumb when dragged far, so it never "runs out"
        const l = Math.hypot(touches.jdx, touches.jdy);
        if (l > 70) {
          touches.joyX += (touches.jdx * (l - 70)) / l;
          touches.joyY += (touches.jdy * (l - 70)) / l;
          touches.jdx = t.clientX - touches.joyX;
          touches.jdy = t.clientY - touches.joyY;
        }
      } else if (touches.btn[t.identifier] === "M") {
        mouse.x = t.clientX;
        mouse.y = t.clientY;
      }
    }
  },
  { passive: false },
);
function touchEnd(e) {
  e.preventDefault();
  initAudio(); // iOS: AudioContext may only resume inside a touchend/click gesture
  for (const t of e.changedTouches) {
    if (t.identifier === touches.joy) {
      touches.joy = null;
      touches.jdx = touches.jdy = 0;
    }
    const b = touches.btn[t.identifier];
    if (b === "M") {
      mouse.down = false;
      mouse.released = true;
      mouse.touchUp = true; // clear hover after this frame so buttons don't stay "highlighted"
    } else if (b) {
      keys["T_" + b] = false;
    }
    delete touches.btn[t.identifier];
  }
}
cv.addEventListener("touchend", touchEnd, { passive: false });
cv.addEventListener("touchcancel", touchEnd, { passive: false });

// ---------- Gamepad (standard mapping) ----------
// A: accent / confirm · B: drop (hold) · X: reroll · Y / Back: grid · LB/LT: slower · RB/RT: faster · Start: pause
const PADMAP = { 0: ["Space", "Enter"], 1: ["KeyR"], 2: ["KeyX"], 3: ["Tab"], 8: ["Tab"], 4: ["KeyQ"], 6: ["KeyQ"], 5: ["KeyE"], 7: ["KeyE"], 9: ["KeyP"], 12: ["ArrowUp"], 13: ["ArrowDown"], 14: ["ArrowLeft"], 15: ["ArrowRight"] };
const padPrev = {};
const pad = { x: 0, y: 0, active: false, navT: 0 };
function pollPad(dt) {
  pad.x = pad.y = 0;
  if (!navigator.getGamepads) return;
  let gp = null;
  for (const g of navigator.getGamepads()) if (g && g.connected) { gp = g; break; }
  if (!gp) return;
  const held = {};
  for (const bi in PADMAP) {
    const b = gp.buttons[bi];
    if (b && (b.pressed || b.value > 0.5)) for (const code of PADMAP[bi]) held["P_" + code] = code;
  }
  for (const id in PADMAP) for (const code of PADMAP[id]) {
    const k = "P_" + code, on = !!held[k];
    if (on && !padPrev[k]) { pressed[code] = true; pad.active = true; usingPointer = false; initAudio(); }
    if (on !== !!padPrev[k]) keys[code] = on || false;
    padPrev[k] = on;
  }
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  if (Math.hypot(ax, ay) > 0.2) {
    pad.x = ax;
    pad.y = ay;
    pad.active = true;
    usingPointer = false;
  }
  // stick also navigates menus
  pad.navT -= dt;
  if (G.state !== "play" && Math.hypot(ax, ay) > 0.6 && pad.navT <= 0) {
    pad.navT = 0.22;
    if (Math.abs(ax) > Math.abs(ay)) pressed[ax > 0 ? "ArrowRight" : "ArrowLeft"] = true;
    else pressed[ay > 0 ? "ArrowDown" : "ArrowUp"] = true;
  } else if (Math.hypot(ax, ay) < 0.3) pad.navT = 0;
}

// ---------- Keyboard / gamepad menu focus ----------
// Every focusable widget registers itself while drawing; arrows move the focus, Enter activates.
const UIF = { list: [], prev: 0, idx: -1, act: -1 };
function uiNavBegin() {
  UIF.prev = UIF.list.length;
  UIF.list.length = 0;
  UIF.act = -1;
  if (G.state === "play" && !G.gridOpen) {
    UIF.idx = -1;
    return;
  }
  if (G.state === "play") return;
  const n = UIF.prev;
  if (!n) return;
  let mv = 0;
  if (kp("ArrowRight") || kp("ArrowDown") || kp("KeyD") || kp("KeyS")) mv = 1;
  if (kp("ArrowLeft") || kp("ArrowUp") || kp("KeyA") || kp("KeyW")) mv = -1;
  if (mv) {
    UIF.idx = UIF.idx < 0 ? (mv > 0 ? 0 : n - 1) : (UIF.idx + mv + n) % n;
    SND.click(false);
  }
  if (UIF.idx >= n) UIF.idx = n - 1;
  if (UIF.idx >= 0 && (kp("Enter") || kp("Space"))) UIF.act = UIF.idx;
}
// returns [hovered/focused, activated]
function focusable(x, y, w, h) {
  const i = UIF.list.length;
  UIF.list.push(i);
  const hv = (!touchMode || mouse.down || mouse.released) && inR(x, y, w, h);
  const foc = UIF.idx === i;
  const act = (mouse.clicked && inR(x, y, w, h)) || UIF.act === i;
  if (act) {
    mouse.clicked = false;
    UIF.act = -2;
  }
  return [hv || foc, act];
}
