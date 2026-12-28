
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import http from 'node:http';import {spawn,execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'encore-preview-')),html=fs.readFileSync(path.join(root,'dist/itch/index.html'),'utf8');
let recording;const server=http.createServer((req,res)=>{if(req.method==='POST'&&req.url==='/capture'){const f=fs.createWriteStream(recording);req.pipe(f);f.on('finish',()=>res.end('ok'));return;}res.setHeader('Content-Type','text/html');res.end(html);}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+path.join(dir,'profile'),'--no-first-run','--no-default-browser-check','--disable-background-timer-throttling','--disable-renderer-backgrounding','--mute-audio','about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let port,ws,seq=0,pending=new Map();
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));})}
async function ev(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value}
try{
for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(dir,'profile','DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break;}catch{}await wait(100)}
if(!port)throw Error('Chrome startup failed');const target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});ws.addEventListener('message',e=>{let x=JSON.parse(e.data);if(!x.id)return;let q=pending.get(x.id);if(q){pending.delete(x.id);x.error?q.reject(x.error):q.resolve(x.result)}});
await call('Page.enable');await call('Runtime.enable');
for(const [name,w,h,cover] of [['landscape',1920,1080,'cover-1920x1080.png'],['portrait',1080,1620,'cover-800x1200.png']]){
  if(process.env.ENCORE_PREVIEW && process.env.ENCORE_PREVIEW!==name)continue;
  await call('Page.navigate',{url:'about:blank'});await wait(150);await call('Storage.clearDataForOrigin',{origin:base,storageTypes:'all'});
  await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:name==='portrait'});await call('Page.navigate',{url:base+'/'+name});
  for(let i=0;i<40;i++){try{if(await ev('typeof PLAT!=="undefined"&&PLAT.ready'))break}catch{}await wait(100)}
  recording=path.join(dir,name+'.webm');
  const state=await ev('(()=>{touchMode='+ (name==='portrait'?'true':'false') +';newRun();G.run.songT=0;for(let i=0;i<60*52;i++){if(G.state==="card")applyCard(G.card.find(c=>c.t==="inst"&&!owned(c.i))||G.card[0]);if(G.state!=="play")break;G.dt=1/60;G.t+=1/60;G.wt+=1/60;G.frame++;G.SC=Math.max(VH/780,Math.min(.72,VW/1100));keys.KeyD=i%300<75;keys.KeyS=i%300>=75&&i%300<150;keys.KeyA=i%300>=150&&i%300<225;keys.KeyW=i%300>=225;updatePlay(1/60);}for(const k of ["KeyW","KeyA","KeyS","KeyD"])keys[k]=false;return {state:G.state,t:G.run.songT,level:G.run.level,kills:G.run.kills}})()');
  console.log(name,'starting at real gameplay state',state); await wait(500); if(name==='landscape'){const sh=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(root,'publish','1.1.1','itch.io','01-gameplay.png'),Buffer.from(sh.data,'base64'));}
  if(!['play','card'].includes(state.state))throw Error('Preview run ended too early');
  const result=await ev('new Promise((resolve,reject)=>{const stream=cv.captureStream(30),opts={mimeType:"video/webm;codecs=vp8",videoBitsPerSecond:8500000},rec=new MediaRecorder(stream,opts),chunks=[];let i=0,cardSince=0;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};let timer=setInterval(()=>{i++;if(G.state==="card"){if(!cardSince)cardSince=performance.now();if(performance.now()-cardSince>700&&G.card){applyCard(G.card.find(c=>c.t==="inst"&&!owned(c.i))||G.card[0]);cardSince=0;}}else if(G.state==="map"){pickRoute(0);}else if(G.state==="shop"){leaveShop();}const n=i%120;keys.KeyD=n<30;keys.KeyS=n>=30&&n<60;keys.KeyA=n>=60&&n<90;keys.KeyW=n>=90;},40);rec.onerror=e=>{clearInterval(timer);reject(e.error)};rec.onstop=async()=>{try{clearInterval(timer);for(const k of ["KeyW","KeyA","KeyS","KeyD"])keys[k]=false;stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:rec.mimeType});await fetch("/capture",{method:"POST",body:blob});resolve({bytes:blob.size,state:G.state})}catch(e){reject(e)}};rec.start(1000);setTimeout(()=>rec.stop(),16000)})');
  console.log(name,result);
  const out=path.join(root,'publish','1.1.1','CrazyGames','video-relaunch-'+name+'-'+w+'x'+h+'-upload.mp4');
  if(fs.existsSync(out))throw Error('Output already exists: '+out);
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-threads','2','-filter_complex_threads','1','-loop','1','-framerate','30','-t','0.45','-i',path.join(root,'store',cover),'-i',recording,'-filter_complex','[0:v]scale='+w+':'+h+',setsar=1,format=yuv420p,fps=30[v0];[1:v]scale='+w+':'+h+',setsar=1,format=yuv420p,fps=30[v1];[v0][v1]concat=n=2:v=1:a=0[v]','-map','[v]','-an','-c:v','libx264','-threads','2','-preset','ultrafast','-crf','24','-movflags','+faststart',out],{windowsHide:true,stdio:'inherit',timeout:180000});
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,size:stream=codec_type,width,height','-of','json',out],{encoding:'utf8',windowsHide:true}));
  console.log(out,JSON.stringify(probe));if(+probe.format.duration<15||+probe.format.duration>20||+probe.format.size>50000000||probe.streams.some(s=>s.codec_type==='audio'))throw Error('Invalid preview');
}
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();server.close()}



