"use strict";
// ================= CORE SETUP =================
const cv = document.getElementById("c"),
  ctx = cv.getContext("2d");
let VW = 800,
  VH = 600,
  DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, innerWidth < 1000 ? 1.25 : 1.5);
  // Mobile browser chrome can make 100vh larger than the visible screen.
  const viewport = window.visualViewport;
  VW = Math.max(1, Math.floor(Math.min(innerWidth, viewport?.width || innerWidth)));
  VH = Math.max(1, Math.floor(Math.min(innerHeight, viewport?.height || innerHeight)));
  cv.style.width = VW + "px";
  cv.style.height = VH + "px";
  cv.width = (VW * DPR) | 0;
  cv.height = (VH * DPR) | 0;
}
addEventListener("resize", resize);
window.visualViewport?.addEventListener("resize", resize);
resize();
const PAPER = "#f2e8d2",
  PAPER2 = "#e9dcc0",
  WHITE = "#fffaf0",
  PINK = "#ff4fa3",
  TEAL = "#0aa3a3",
  YEL = "#ffc62e",
  INK = "#3a2240",
  GREY = "#77736d",
  DGREY = "#4c4946";
const FONT = '"Arial Black","Impact","Helvetica Neue",Arial,sans-serif';
const TAU = Math.PI * 2;
const W = 3200,
  H = 900; // world (wraps in x)
const rnd = Math.random;
// Player options (persisted with the save). Volumes 0..1.
const OPTS = { sfx: 1, music: 0.7, shake: 1, flash: 1 };
function rr(a, b) {
  return a + (b - a) * rnd();
}
function ri(a, b) {
  return (a + rnd() * (b - a + 1)) | 0;
}
function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
function wdx(d) {
  if (d > W * 0.5) d -= W;
  else if (d < -W * 0.5) d += W;
  return d;
}
function wx(x) {
  x %= W;
  return x < 0 ? x + W : x;
}
function dim(L) {
  return Math.pow(L, 0.85);
} // uncapped, shrinking gains
function lerp(a, b, t) {
  return a + (b - a) * t;
}

