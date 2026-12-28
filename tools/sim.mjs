// Difficulty probe: plays venues 1..N with a simple bot in headless Chrome (no rendering) and prints,
// per 30 s window: Hush alive on average, spawns per second, damage the bot would take per minute, level, HP multiplier.
//   node tools/sim.mjs [venues=5]
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const game = path.join(root, "game");
const venues = +(process.argv[2] || 5);
const html = fs.readFileSync(path.join(game, "index.html"), "utf8");
const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => !s.includes("18-main"));
const sim = `
<script>
(function(){
  // minimal main loop without drawing
  window.__simTick = function(dt){ G.dt=dt; G.t+=dt; G.frame++; G.SC=VH/780; if (G.state==="play") updatePlay(dt); };
  window.__dbg=1; META.ctl=1; META.tut=1; PLAT.ready=true;
  newRun(); G.run.calm=false;
  let dmgTaken=0, spawned=0;
  const _hurt=hurtP, _spawn=spawnE;
  PLAT.midgame=(d)=>d&&d();
  hurtP=function(d){const b=P.hp;_hurt(d);dmgTaken+=Math.max(0,b-P.hp);if(G.state==="dead")G.state="play";P.hp=P.mhp;};
  spawnE=function(...a){const r=_spawn(...a);if(r)spawned++;return r;};
  const out=[]; let ang=0;
  for (let vi=0; vi<${venues}; vi++){
    if (vi>0){ startVenue(vi); G.run.calm=false; }
    let w={t0:0,alive:0,n:0,sp:spawned,dmg:dmgTaken}, guard=0;
    while (G.run.vi===vi && guard++<60*260){
      ang+=0.02;
      keys.KeyW=Math.sin(ang)<-0.3; keys.KeyS=Math.sin(ang)>0.3; keys.KeyA=Math.cos(ang)<-0.3; keys.KeyD=Math.cos(ang)>0.3;
      if (G.state==="card" && G.card) applyCard(G.card[0]);
      if (G.state!=="play" && G.state!=="card") break;
      __simTick(1/60);
      w.alive+=EN.n; w.n++;
      const st=G.run.songT, end=(G.state!=="play"&&G.state!=="card");
      if (st-w.t0>=30 || end){
        out.push(["venue "+(vi+1), (Math.round(w.t0)+"-"+Math.round(st)+"s").padEnd(9), "alive "+String(Math.round(w.alive/w.n)).padStart(3), "spawn/s "+((spawned-w.sp)/(st-w.t0||1)).toFixed(1).padStart(5), "dmg/min "+String(Math.round((dmgTaken-w.dmg)/(st-w.t0||1)*60)).padStart(4), "lv "+String(G.run.level).padStart(2), "enemyHP x"+hpScale().toFixed(2), "cash $"+G.run.cash].join(" | "));
        if (window.__dbg && EN.n>600 && !window.__dd){ window.__dd=1; out.push("DBG "+JSON.stringify({grid:G.run.grid, sil:G.run.silenced, rack:G.run.rack, step:G.run.step, stepT:+G.run.stepT.toFixed(3), bpm:G.run.bpm, PR:PR.n, clearT:G.run.clearT, state:G.state, grid_open:G.gridOpen, lockT:G.run.lockT, stun:P.stun, kn:Array.from(KN)})); }
        w={t0:st,alive:0,n:0,sp:spawned,dmg:dmgTaken};
      }
    }
  }
  const pre=document.createElement("pre"); pre.id="simout"; pre.textContent=out.join("\\n"); document.body.appendChild(pre);
})();
</script>`;
const page = html
  .replace(/<script src="https:\/\/sdk\.crazygames[^>]+><\/script>/, "")
  .replace(/<!-- BUILD:SCRIPTS -->[\s\S]*<!-- \/BUILD:SCRIPTS -->/, scripts.map((s) => `<script src="${s}"></script>`).join("\n") + sim);
const tmp = path.join(game, "__sim.html");
fs.writeFileSync(tmp, page);
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const prof = path.join(root, ".chrome-sim");
try {
  const dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--user-data-dir=" + prof, "--virtual-time-budget=600000", "--window-size=1280,720", "--dump-dom", "file:///" + tmp.replace(/\\/g, "/")], { encoding: "utf8", maxBuffer: 50e6, timeout: 600000, stdio: ["ignore", "pipe", "ignore"] });
  const m = /<pre id="simout">([\s\S]*?)<\/pre>/.exec(dom);
  console.log(m ? m[1].replace(/&amp;/g, "&") : "no output (script error?)");
} finally {
  fs.rmSync(tmp, { force: true });
  fs.rmSync(prof, { recursive: true, force: true });
}
