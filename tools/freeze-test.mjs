// Checks that pause, level-up cards and the grid editor freeze the game completely.
//   node tools/freeze-test.mjs
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const game = path.join(root, "game");
const html = fs.readFileSync(path.join(game, "index.html"), "utf8");
const test = `
<script>
setTimeout(function(){
  const out=[]; const e=window.__encore;
  try {
  META.ctl=1; META.tut=1; PLAT.ready=true;
  e.start(); G.run.calm=false;
  for(let i=0;i<40;i++){ e.step(30); if(G.state==="card"){ G.run.pend=0; G.card=null; G.state="play"; } }
  const snap=()=>({songT:G.run.songT, step:G.run.step, stepT:G.run.stepT, en:EN.n, pos:EN.items.filter(x=>x.a).slice(0,20).map(x=>x.x.toFixed(2)+","+x.y.toFixed(2)).join("|"), pr:PR.n, wt:G.wt, hp:P.hp});
  const same=(a,b)=>a.songT===b.songT&&a.step===b.step&&a.stepT===b.stepT&&a.pos===b.pos&&a.wt===b.wt&&a.hp===b.hp;
  function check(name, enter, leave){
    enter(); e.step(2); const a=snap(); e.step(180); const b=snap();
    out.push(name+": "+(same(a,b)?"FROZEN":"MOVING")+" · musicFrozen="+musicFrozen+" · songT "+a.songT.toFixed(2)+"->"+b.songT.toFixed(2));
    leave(); e.step(30); const c=snap(); out.push("  after resume: "+(c.songT>b.songT?"running again":"STILL STOPPED")+" · musicFrozen="+musicFrozen);
  }
  check("PAUSE", ()=>{ pressed.KeyP=true; }, ()=>{ G.state="play"; });
  check("LEVEL-UP CARDS", ()=>{ G.run.pend=1; }, ()=>{ applyCard(G.card[0]); });
  check("GRID (TAB)", ()=>{ pressed.Tab=true; }, ()=>{ pressed.Tab=true; });
  // amp heat: holding max tempo must blow the amp, lock the tempo, cost Hype and HP
  G.run.hype=80; P.hp=P.mhp; keys.KeyE=true; let t=0, blownAt=-1;
  while (t<30){ e.step(6); t+=0.1; if (G.state==="card"){G.run.pend=0;G.card=null;G.state="play";} if (G.run.ampT>0 && blownAt<0) blownAt=t; }
  out.push("AMP: blew after "+blownAt.toFixed(1)+"s at max tempo · heat "+Math.round(G.run.heat)+" · bpmOff now "+G.run.bpmOff.toFixed(0)+" (locked "+Math.max(0,G.run.ampT).toFixed(1)+"s left)");
  keys.KeyE=false;
  // perks
  const before={mag:(130+G.run.level*3)}; givePerk("regen"); givePerk("mag"); EN.clear(); BU.clear(); G.run.calm=true; G.state="play"; G.run.pend=0; P.hp=50; e.step(60);
  out.push("PERKS: regen -> HP 50 to "+P.hp.toFixed(1)+" in 1s · magLv "+G.run.magLv+" · state "+G.state+" regen "+G.run.regen+" ampT "+G.run.ampT+" grid "+G.gridOpen);
  } catch(err){ out.push("ERROR "+err.message+" "+err.stack); }
  const pre=document.createElement("pre"); pre.id="out"; pre.textContent=out.join("\\n"); document.body.appendChild(pre);
}, 300);
</script>`;
const page = html.replace(/<script src="https:\/\/sdk\.crazygames[^>]+><\/script>/, "").replace("</body>", test + "</body>");
const tmp = path.join(game, "__freeze.html");
fs.writeFileSync(tmp, page);
const prof = path.join(root, ".chrome-test");
try {
  const dom = execFileSync("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--user-data-dir=" + prof, "--virtual-time-budget=120000", "--window-size=1280,720", "--dump-dom", "file:///" + tmp.replace(/\\/g, "/")], { encoding: "utf8", maxBuffer: 50e6, timeout: 300000, stdio: ["ignore", "pipe", "ignore"] });
  const m = /<pre id="out">([\s\S]*?)<\/pre>/.exec(dom);
  console.log(m ? m[1] : "no output");
} finally {
  fs.rmSync(tmp, { force: true });
  fs.rmSync(prof, { recursive: true, force: true });
}
