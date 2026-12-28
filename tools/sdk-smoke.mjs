
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import http from 'node:http';import {spawn,execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'encore-sdk-smoke-')),html=fs.readFileSync(path.join(root,'dist/crazygames/index.html'),'utf8');
let recording;const server=http.createServer((req,res)=>{if(req.method==='POST'&&req.url==='/capture'){const f=fs.createWriteStream(recording);req.pipe(f);f.on('finish',()=>res.end('ok'));return;}res.setHeader('Content-Type','text/html');res.end(html);}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://localhost:'+server.address().port;
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+path.join(dir,'profile'),'--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--mute-audio','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let port,ws,seq=0,pending=new Map();
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));})}
async function ev(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value}
try{
for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(dir,'profile','DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break;}catch{}await wait(100)}
if(!port)throw Error('Chrome startup failed');const target=(await(await fetch('http://localhost:'+port+'/json/list')).json()).find(x=>x.type==='page');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});ws.addEventListener('message',e=>{let x=JSON.parse(e.data);if(!x.id)return;let q=pending.get(x.id);if(q){pending.delete(x.id);x.error?q.reject(x.error):q.resolve(x.result)}});
await call('Page.enable');await call('Runtime.enable');
for(const mode of ["real-sdk-local","network-blocked"]){
  await call("Page.navigate",{url:"about:blank"});await wait(120);await call("Storage.clearDataForOrigin",{origin:base,storageTypes:"all"});await call("Network.enable");
  await call("Network.setBlockedURLs",{urls:mode==="network-blocked"?["*sdk.crazygames.com*"]:[]});const t=Date.now();await call("Page.navigate",{url:base+"/"+mode});
  for(let i=0;i<120;i++){try{if(await ev('typeof PLAT!=="undefined"&&PLAT.ready'))break}catch{}await wait(100);}
  const initial=await ev('({ready:PLAT.ready,env:PLAT.env,hasSdk:!!PLAT.sdk,useData:PLAT.useData,state:G.state,runs:META.runs})');
  if(!initial.ready||initial.state!=="title"||initial.runs!==0)throw Error("Unplayable title");
  await ev("newRun();true");await wait(300);console.log(mode,JSON.stringify({loadMs:Date.now()-t,initial,after:await ev('({state:G.state,playing:PLAT.playing,saved:!!loadTour()})')}))
}
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();server.close()}
