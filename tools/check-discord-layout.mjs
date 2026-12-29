
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {spawn} from 'node:child_process';import os from 'node:os';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'encore-relaunch-check-')),html=fs.readFileSync(path.join(root,'dist/discord/index.html'),'utf8');
const server=http.createServer((req,res)=>{if(req.url==="/discord.js"){res.setHeader("Content-Type","text/javascript");res.end(fs.readFileSync(path.join(root,"dist/discord/discord.js")));return;}res.setHeader("Content-Type","text/html");res.end(html);}).listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));const base="http://127.0.0.1:"+server.address().port;
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+path.join(dir,'profile'),'--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--mute-audio','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let port,ws,seq=0,pending=new Map(),errors=[];
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}
async function ev(expression){let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value}
async function shot(name){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});let p=path.join(dir,name+'.png');fs.writeFileSync(p,Buffer.from(r.data,'base64'));return p}
function tap(x,y,mobile){return mobile?(async()=>{await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await wait(55);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})})():(async()=>{await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await wait(55);await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})})()}
try {
for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(dir,'profile','DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break;}catch{}await wait(100);}
if(!port)throw Error('Chrome startup failed');const target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
ws.addEventListener('message',e=>{let x=JSON.parse(e.data);if(x.id){let q=pending.get(x.id);if(q){pending.delete(x.id);x.error?q.reject(x.error):q.resolve(x.result)}}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description??x.params.exceptionDetails.text);else if(x.method==='Runtime.consoleAPICalled'&&x.params.type==='error')errors.push(x.params.args.map(a=>a.value??a.description??'').join(' '))});
await call('Page.enable');await call('Runtime.enable');
for(const [width,height] of [[1487,669],[1189,535],[1024,460],[845,248],[390,844],[640,360],[360,640]]){
 await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:base});for(let i=0;i<60;i++){try{if(await ev('typeof PLAT!=="undefined"&&PLAT.ready'))break}catch{}await wait(100)}
 assert.equal(await ev('G.state'),'title');
 const result=await ev(`(()=>{newRun();saveCheckpoint("play");G.state="title";G.help=0;G.dailyT=0;document.documentElement.dataset.discordIdentity="ready";document.documentElement.dataset.discordUser="Synthetic Tester (@tester_123)";const rows=[];const original=ctx.fillText;ctx.fillText=function(text,x,y){const m=ctx.measureText(text);rows.push({text,y,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});return original.apply(this,arguments);};try{UIF.list.length=0;drawTitle();}finally{ctx.fillText=original;}return rows;})()`);
 const sub=result.filter(r=>r.text==="AT THE END OF THE WORLD");
 const tip=result.find(r=>r.text==="MOVE. BUILD YOUR BEAT. SURVIVE.");
 const player=result.find(r=>r.text.startsWith("PLAYER · "));
 assert.ok(sub.length&&tip&&player,"expected title, tagline and current user");
 assert.ok(Math.max(...sub.map(r=>r.bottom))+4<=tip.top,JSON.stringify({width,height,sub,tip}));
 assert.ok(player.top>=0&&player.bottom<=height,JSON.stringify(player));
 await wait(150);console.log(width,height,"title gap",tip.top-Math.max(...sub.map(r=>r.bottom)),"player",player.text,await shot(width+"x"+height));
 await ev('clearTour();G.state="title";G.help=0;true');
}
assert.deepEqual(errors,[]);console.log("PASS Discord title and player display");
}catch(e){console.error(e);console.error(errors);process.exitCode=1}finally{ws?.close();chrome.kill();server.close()}
