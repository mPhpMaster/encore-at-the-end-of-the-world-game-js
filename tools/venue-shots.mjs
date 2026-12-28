// Screenshots of every venue's background (and the shop), for visual checks.
//   node tools/venue-shots.mjs  -> .shots/venue-1.png ... venue-7.png, shop.png
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const game = path.join(root, "game");
const outDir = path.join(root, ".shots");
fs.mkdirSync(outDir, { recursive: true });
const html = fs.readFileSync(path.join(game, "index.html"), "utf8").replace(/<script src="https:\/\/sdk\.crazygames[^>]+><\/script>/, "");
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
function shot(name, js) {
  const page = html.replace("</body>", `<script>setTimeout(function(){ try { META.ctl=1; META.tut=1; PLAT.ready=true; ${js} } catch(e){ document.title="ERR "+e.message; } }, 200);</script></body>`);
  const tmp = path.join(game, "__shot.html");
  fs.writeFileSync(tmp, page);
  const prof = path.join(root, ".chrome-shot");
  try {
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--allow-file-access-from-files", "--user-data-dir=" + prof, "--virtual-time-budget=4000", "--window-size=960,540", "--screenshot=" + path.join(outDir, name + ".png"), "file:///" + tmp.replace(/\\/g, "/")], { stdio: "ignore", timeout: 120000 });
  } finally {
    fs.rmSync(tmp, { force: true });
    fs.rmSync(prof, { recursive: true, force: true });
  }
}
for (let vi = 0; vi < 7; vi++)
  shot("venue-" + (vi + 1), `const e=__encore; e.start(); G.run.calm=false; ${vi ? `startVenue(${vi});` : ""} e.step(240); if(G.state==="card"){G.run.pend=0;G.card=null;G.state="play";} e.step(2);`);
shot("shop", `const e=__encore; e.start(); G.run.cash=400; G.map={from:0,to:1,t:1,choice:0}; G.state="shop"; e.step(2);`);
shot("card-perk", `const e=__encore; e.start(); e.step(3); G.state="card"; G.run.pend=1; G.cardT=1; G.card=[{t:"perk",p:"regen"},{t:"perk",p:"mag"},{t:"perk",p:"speed"}]; e.step(1);`);
shot("amp", `const e=__encore; e.start(); G.run.calm=false; e.step(30); G.run.bpmOff=45; G.run.heat=82; e.step(2);`);
console.log("saved to", outDir);
