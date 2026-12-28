"use strict";
// ================= MAP / SHOP =================
function pedalCost(pd) {
  // prices rise with each copy, each venue (+25%) and each remix loop
  return Math.round(pd.c * Math.pow(pd.m, G.run.ped[pd.id] || 0) * (1 + G.run.vi * 0.25) * (1 + G.run.loop * 0.5));
}
function buyPedal(k) {
  const R = G.run,
    pd = PEDALS[k];
  const c = pedalCost(pd);
  if (R.cash < c) {
    SND.flub();
    return;
  }
  R.cash -= c;
  R.ped[pd.id] = (R.ped[pd.id] || 0) + 1;
  SND.buy();
  if (pd.id === "col") {
    for (const row of R.grid) row.push(-1);
    R.cols++;
    if (R.rack.length) placeInst(R.rack.shift());
  }
  if (pd.id === "row") {
    R.grid.push(new Array(R.cols).fill(-1));
    R.rows++;
    R.silenced.push(-1);
    while (R.rack.length && emptyCells() > 0) placeInst(R.rack.shift());
  }
  if (pd.id === "regen" || pd.id === "mag") givePerk(pd.id);
  if (pd.id === "hire") {
    // prefer an instrument the band doesn't have yet
    const fresh = [0, 1, 2, 3, 4, 5, 6].filter((i) => !owned(i));
    placeInst(fresh.length ? fresh[(rnd() * fresh.length) | 0] : (rnd() * 7) | 0);
  }
  if (pd.id === "comp") {
    P.mhp += 20;
    P.hp = P.mhp;
  }
  if (pd.id === "water") P.hp = Math.min(P.mhp, P.hp + P.mhp * 0.5);
  calcSyn();
  saveCheckpoint("shop");
}
function venueCleared() {
  const R = G.run;
  R.cleared++;
  R.rerolls++;
  if (R.vi===0 && R.loop===0) { P.hp=Math.min(P.mhp,P.hp+35); gainCash(60); }
  if (R.mode==="daily") { completeDaily(); return; }
  recordBests();
  saveMeta();
  if (R.vi === 6 && R.loop === 0 && !R.won) {
    R.won = true;
    META.wins++;
    addFame();
    clearTour();
    G.state = "victory";
    PLAT.happytime();
    return;
  }
  G.map = { from: R.vi, to: (R.vi + 1) % 7, t: 0, choice: -1 };
  // natural break between songs: offer a midgame ad (SDK enforces its own cooldown)
  PLAT.midgame(() => {
    G.state = "map";
  });
  G.state = "map";
  saveCheckpoint("map");
}
function leaveShop() {
  const R = G.run;
  if (G.map.to === 0 && G.map.from === 6) R.loop++;
  startVenue(G.map.to);
  saveCheckpoint("play");
}
function recordBests() {
  const R = G.run;
  if (!R) return;
  META.bestVenues = Math.max(META.bestVenues, R.cleared);
  META.bestKills = Math.max(META.bestKills, R.kills);
  META.bestBpm = Math.max(META.bestBpm, Math.round(R.maxBpm));
  const sc = runScore(R);
  R.newBest = sc > META.bestScore;
  if (R.newBest) META.bestScore = sc;
}
function addFame() {
  const R = G.run;
  const f = Math.floor(R.kills / 60 + R.cleared * 12 + R.level * 1.5);
  META.fame += Math.max(0, f - (R.fameAdded || 0));
  R.fameAdded = Math.max(f, R.fameAdded || 0);
  saveMeta();
}
// rewarded-ad payoffs (death screen)
function reviveRun() {
  const R = G.run;
  if (!R || R.revived || G.state !== "dead") return;
  R.revived = true;
  P.hp = P.mhp;
  P.inv = 3;
  // clear breathing room around the drummer (bosses are only pushed back by the invulnerability window)
  const it = EN.items;
  for (let i = 0; i < it.length; i++) {
    const e = it[i];
    if (!e.a || e.boss) continue;
    const dx = wdx(e.x - P.x), dy = e.y - P.y;
    if (dx * dx + dy * dy < 320 * 320) {
      // removed outright: no kills, damage, XP or score credited
      inkBurst(e.x, e.y, 3, GREY, 120);
      EN.rel(e);
    }
  }
  BU.clear();
  G.flash = 0.3;
  banner("ENCORE!", "BACK ON STAGE");
  G.state = "play";
}
function doubleFame() {
  const R = G.run;
  if (!R || R.fameDoubled || !(R.fameAdded > 0)) return;
  R.fameDoubled = true;
  META.fame += R.fameAdded;
  saveMeta();
  SND.buy();
}
function endRun(won) {
  const R = G.run;
  if (G.state === "dead") return;
  G.state = "dead";
  G.gridOpen = false;
  G.drag = null;
  recordBests();
  addFame();
  clearTour();
}
