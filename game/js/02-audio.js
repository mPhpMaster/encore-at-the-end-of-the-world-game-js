"use strict";
// ================= AUDIO =================
let AC = null,
  master = null,
  musicBus = null,
  noiseBuf = null;
const sLast = {};
// Mute reasons: user (M key), sdk (CrazyGames muteAudio setting), ad (video ad playing), hidden (tab hidden)
const MUTE = { user: false, sdk: false, ad: false, hidden: false };
function audioMuted() {
  return MUTE.user || MUTE.sdk || MUTE.ad || MUTE.hidden;
}
function applyVolume() {
  if (!AC || !master) return;
  const m = audioMuted();
  master.gain.setTargetAtTime(m ? 0 : 0.55 * OPTS.sfx, AC.currentTime, 0.03);
  if (musicBus) musicBus.gain.setTargetAtTime(m || musicFrozen ? 0 : 0.5 * OPTS.music, AC.currentTime, musicFrozen ? 0.02 : 0.05);
}
// pause / level-up cards / grid editor: the backing music cuts out with the game, comes back on resume
let musicFrozen = false;
function freezeMusic(on) {
  if (musicFrozen === !!on) return;
  musicFrozen = !!on;
  applyVolume();
}
function setMute(reason, on) {
  MUTE[reason] = !!on;
  applyVolume();
}
function initAudio() {
  if (AC) {
    if (AC.state === "suspended" || AC.state === "interrupted") AC.resume().catch(() => {});
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    AC = null;
    return;
  }
  const comp = AC.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.ratio.value = 5;
  comp.attack.value = 0.003;
  comp.release.value = 0.15;
  master = AC.createGain();
  master.gain.value = 0.55;
  master.connect(comp);
  comp.connect(AC.destination);
  musicBus = AC.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(master);
  applyVolume();
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function canPlay(id, gap) {
  if (!AC || !master || audioMuted()) return false;
  const t = AC.currentTime;
  if (sLast[id] && t - sLast[id] < gap) return false;
  sLast[id] = t;
  return true;
}
function osc(type, f0, f1, dur, vol, dest, delay) {
  const t = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest || master);
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}
function noise(dur, vol, ftype, freq, q, delay, f1) {
  const t = AC.currentTime + (delay || 0);
  const s = AC.createBufferSource();
  s.buffer = noiseBuf;
  const f = AC.createBiquadFilter();
  f.type = ftype;
  f.frequency.setValueAtTime(freq, t);
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  f.Q.value = q || 1;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17];
function nf(semi) {
  return 110 * Math.pow(2, (semi + (G.run ? G.run.key : 0)) / 12);
}
const SND = {
  kick(v) {
    if (!canPlay("k", 0.04)) return;
    osc("sine", 160, 38, 0.32, 0.9 * v);
    osc("triangle", 90, 40, 0.08, 0.3 * v);
  },
  snare(v) {
    if (!canPlay("s", 0.04)) return;
    noise(0.16, 0.5 * v, "bandpass", 1800, 0.8);
    osc("triangle", 220, 150, 0.08, 0.3 * v);
  },
  hat(v) {
    if (!canPlay("h", 0.025)) return;
    noise(0.045, 0.25 * v, "highpass", 8000, 1);
  },
  bass(v, st) {
    if (!canPlay("b", 0.04)) return;
    const f = nf(SCALE[st % 5] - 12);
    osc("sawtooth", f, f, 0.28, 0.22 * v);
    osc("sine", f / 2, f / 2, 0.3, 0.35 * v);
  },
  brass(v, st) {
    if (!canPlay("r", 0.05)) return;
    const f = nf(SCALE[(st * 2) % 6]);
    osc("sawtooth", f, f * 1.01, 0.3, 0.12 * v);
    osc("sawtooth", f * 1.5, f * 1.5, 0.3, 0.08 * v);
    osc("square", f * 2, f * 2, 0.12, 0.05 * v);
  },
  choir(v, st) {
    if (!canPlay("c", 0.06)) return;
    const f = nf(SCALE[(st + 2) % 7] + 12);
    osc("sine", f, f, 0.5, 0.12 * v);
    osc("triangle", f * 1.25, f * 1.25, 0.5, 0.06 * v);
    osc("sine", f * 0.5, f * 0.5, 0.5, 0.08 * v);
  },
  cym(v) {
    if (!canPlay("y", 0.06)) return;
    noise(0.7, 0.25 * v, "highpass", 5000, 0.7);
    noise(0.25, 0.2 * v, "bandpass", 9000, 2);
  },
  click(down) {
    if (!canPlay("m", 0.03)) return;
    osc("square", down ? 1600 : 1100, down ? 1600 : 1100, 0.025, down ? 0.08 : 0.04);
  },
  flub() {
    if (!canPlay("f", 0.1)) return;
    noise(0.35, 0.5, "bandpass", 3000, 4, 0, 300);
    osc("sawtooth", 400, 60, 0.3, 0.15);
  },
  accent() {
    if (!canPlay("a", 0.1)) return;
    osc("square", 880, 880, 0.08, 0.1);
    osc("square", 1320, 1320, 0.12, 0.08, null, 0.05);
  },
  hit() {
    if (!canPlay("x", 0.03)) return;
    noise(0.05, 0.12, "bandpass", 600, 2);
  },
  kill() {
    if (!canPlay("z", 0.035)) return;
    osc("triangle", rr(500, 900), 80, 0.08, 0.08);
  },
  pick() {
    if (!canPlay("p", 0.04)) return;
    osc("sine", 1200 + rnd() * 600, 2400, 0.05, 0.04);
  },
  hurt() {
    if (!canPlay("u", 0.15)) return;
    noise(0.25, 0.5, "lowpass", 800, 1, 0, 100);
    osc("square", 120, 50, 0.2, 0.2);
  },
  level() {
    if (!AC || audioMuted()) return;
    [0, 4, 7, 12].forEach((s, i) =>
      osc("triangle", 440 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), 0.3, 0.15, null, i * 0.07),
    );
  },
  shush() {
    if (!canPlay("sh", 0.3)) return;
    noise(0.9, 0.35, "highpass", 3500, 0.5);
  },
  steal() {
    if (!canPlay("st", 0.2)) return;
    osc("square", 600, 150, 0.25, 0.12);
  },
  boss() {
    if (!AC || audioMuted()) return;
    osc("sawtooth", 55, 40, 1.4, 0.3);
    osc("sawtooth", 58, 42, 1.4, 0.25);
    noise(1.2, 0.3, "lowpass", 400, 1);
  },
  crowd() {
    if (!AC || audioMuted()) return;
    for (let i = 0; i < 4; i++) noise(0.6, 0.25, "bandpass", 500 + i * 300, 3, i * 0.35);
  },
  bossShot() {
    if (!canPlay("bs", 0.08)) return;
    osc("sine", 300, 150, 0.15, 0.08);
  },
  full() {
    if (!AC || audioMuted()) return;
    osc("sawtooth", 110, 55, 0.8, 0.3);
    osc("square", 220, 110, 0.6, 0.15);
    noise(0.8, 0.4, "lowpass", 2000, 1, 0, 200);
  },
  buy() {
    if (!AC || audioMuted()) return;
    osc("square", 660, 660, 0.06, 0.08);
    osc("square", 990, 990, 0.1, 0.08, null, 0.06);
  },
  drop() {
    if (!AC || audioMuted()) return;
    noise(1.0, 0.4, "lowpass", 200, 1, 0, 8000);
    osc("sawtooth", 40, 400, 1.0, 0.12);
  },
};

// ---- Backing track: a soft chord pad + sub pulse on every bar, in the venue's key ----
// Progression cycles every 4 bars (i - VI - III - VII in a minor key), so each venue has a song.
const PROG = [0, 8, 3, 10];
function musicBar(bar, bpm) {
  if (!AC || !musicBus || audioMuted() || OPTS.music <= 0) return;
  const root = PROG[((bar % 4) + 4) % 4];
  const bl = 240 / bpm, t = AC.currentTime;
  const chord = [0, 3, 7, 12];
  for (let i = 0; i < chord.length; i++) {
    const f = nf(root + chord[i]);
    const o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
    o.type = i === 3 ? "sine" : "triangle";
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 6;
    lp.type = "lowpass";
    lp.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + Math.min(0.4, bl * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + bl * 0.98);
    o.connect(lp); lp.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + bl);
  }
  // sub pulse on beats 1 and 3
  for (let b = 0; b < 2; b++) {
    const f = nf(root - 24), tt = t + b * bl * 0.5;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.exponentialRampToValueAtTime(0.16, tt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, tt + bl * 0.45);
    o.connect(g); g.connect(musicBus); o.start(tt); o.stop(tt + bl * 0.5);
  }
}
