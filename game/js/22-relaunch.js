"use strict";
// Encore relaunch: onboarding, compact interfaces, versioned checkpoints and Daily Setlist.
// This module only operates on the existing original game mechanics.
const DAILY_INST=[2,3,4,5,6];
function dailySetlist(day=todayN()){const inst=DAILY_INST[((day%DAILY_INST.length)+DAILY_INST.length)%DAILY_INST.length];return {day,inst,goal:"Clear the 90s encore",reward:25,bpm:90+4*((day%6+6)%6)};}
function journal(){return META.journal && typeof META.journal==="object"?META.journal:(META.journal={instruments:{},synergies:{}});}
function rememberBuild(){const j=journal(),R=G.run;if(!R)return;for(let i=0;i<INST.length;i++)if(owned(i))j.instruments[i]=true;for(const s of SYN)if(R.found[s.id]||R.syn[s.id])j.synergies[s.id]=true;}
function completeDaily(){const R=G.run;rememberBuild();if(R.dailyDate===todayN()&&META.dailyCompleted!==R.dailyDate){META.dailyCompleted=R.dailyDate;META.fame+=dailySetlist(R.dailyDate).reward;R.dailyReward=dailySetlist(R.dailyDate).reward;META.dailyClears=(META.dailyClears||0)+1;}recordBests();addFame();saveMeta();clearTour();G.state="dailyDone";}
function checkpointKey(mode){return mode==="daily"?"encoreDailyTour":"encoreTour";}
function clearTour(){PLAT.remove(checkpointKey(G.run?.mode));_tourCacheT=-1;dailyCacheT=-1;}
function loadTour(mode="tour"){
  try{
    const s=JSON.parse(PLAT.get(checkpointKey(mode))||"null");
    if(!s||![1,2].includes(s.v)||!s.R||!Array.isArray(s.R.grid))return null;
    const r=s.R;
    if(!Number.isInteger(r.vi)||r.vi<0||r.vi>=VENUES.length||!Number.isInteger(r.rows)||r.rows<1||r.rows>256||!Number.isInteger(r.cols)||r.cols<1||r.cols>256||r.grid.length!==r.rows||r.grid.some(row=>!Array.isArray(row)||row.length!==r.cols||row.some(x=>!Number.isInteger(x)||x< -1||x>=INST.length))||!Array.isArray(r.rack)||!r.syn||!r.ped||!r.lv||!Number.isFinite(s.hp)||!Number.isFinite(s.mhp)||s.mhp<=0||s.hp<=0)return null;
    if(r.mode==="daily"&&r.dailyDate!==todayN())return null;
    if(s.v===1){if(!s.map||!Number.isInteger(s.map.to)||s.map.to<0||s.map.to>=VENUES.length)return null;s.phase="shop";r.mode="tour";}
    if(!["play","map","shop"].includes(s.phase))return null;
    if(s.phase!=="play"&&(!s.map||!Number.isInteger(s.map.to)||s.map.to<0||s.map.to>=VENUES.length))return null;
    return s;
  }catch{return null;}
}
function saveCheckpoint(phase,force=false){
  const R=G.run;if(!R||P.hp<=0||!["play","shop","map"].includes(phase))return;
  if(phase==="play"&&(R.bossOn||R.clearT>0||G.state==="dead"||G.state==="victory"||G.state==="dailyDone"))return;
  if(phase!=="play"&&!G.map)return;
  rememberBuild();
  // No transient enemy/projectile references; stolen pieces restored in the saved copy only.
  const snap=JSON.parse(JSON.stringify({...R,boss:null,bossOn:false,orbitN:0,recBuf:[],loopBuf:[],calm:false,lockT:0}));
  for(const e of EN.items)if(e.a&&e.t===5&&e.carry>=0)snap.rack.push(e.carry);
  if(phase==="play")snap.songT=Math.min(R.songT,Math.max(0,R.songLen-30-0.01));
  const data={v:2,phase,R:snap,map:phase==="play"?null:{...G.map},hp:P.hp,mhp:P.mhp,x:P.x,y:P.y};
  PLAT.set(checkpointKey(R.mode),JSON.stringify(data));saveMeta();_tourCacheT=-1;dailyCacheT=-1;
}
function saveTour(){saveCheckpoint("shop");}
function continueTour(mode="tour"){
  const s=loadTour(mode);if(!s)return newRun(mode);
  EN.clear();PR.clear();PT.clear();PK.clear();BU.clear();FQ.clear();
  G.run=s.R;const R=G.run;R.mode=mode;R.syn.quakeCols=[];R.calm=false;R.started=true;
  if(!R.songLen)R.songLen=R.vi===0&&R.loop===0?90:180;
  R.boss=null;R.bossOn=false;R.orbitN=0;R.clearT=0;R.lockT=0;
  P.mhp=s.mhp;P.hp=Math.min(s.hp,s.mhp);P.inv=3;P.stun=0;P.fx=1;P.fy=0;
  P.x=Number.isFinite(s.x)?wx(s.x):W/2;P.y=Number.isFinite(s.y)?clamp(s.y,20,H-20):H/2;
  G.camX=P.x;G.camY=P.y;G.msg.length=0;G.posted=false;G.gridOpen=false;G.gridPick=null;G.shopPage=0;G.gridRow=G.gridCol=G.rackPage=0;
  buildVenueBg(R.vi,R.loop);calcSyn();
  if(s.phase==="play"){G.map=null;R.nextSave=R.songT+12;R.ctl=R.ctl||{};G.state="play";banner("BACK ON STAGE","CHECKPOINT RESTORED");}
  else{G.map={from:s.map.from,to:s.map.to,t:s.phase==="map"?0:1,choice:s.phase==="map"?-1:0};G.shop={};G.state=s.phase;}
}
addEventListener("pagehide",()=>{if(G.state==="play"||G.state==="pause"||G.state==="card")saveCheckpoint("play");else if(G.state==="map"||G.state==="shop")saveCheckpoint(G.state);});
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(["play","pause","card"].includes(G.state))saveCheckpoint("play");else if(["map","shop"].includes(G.state))saveCheckpoint(G.state);}});
const oldCalcSyn=calcSyn;calcSyn=function(){oldCalcSyn();rememberBuild();};
function fitT(str,x,y,size,color,max,align="center"){ctx.font=size+"px "+FONT;while(size>8&&ctx.measureText(String(str)).width>max)ctx.font=(--size)+"px "+FONT;T(String(str),x,y,size,color,align);}
function compactHeader(title,sub){dim2(1);T(title,VW/2,30,Math.min(28,VW/17),PINK,"center",TEAL);if(sub)fitT(sub,VW/2,49,12,INK,VW-28);}
function menuButton(x,y,w,h,label,fn,primary=false){btn(x,y,w,h,label,primary?YEL:WHITE,fn,Math.min(15,w/10));}
function updateTutorial(){const R=G.run;G.tip=null;G.tipA=1;if(R.vi!==0||R.loop>0||R.songT>65)return;
  if(R.kills===0)G.tip=touchMode?"Drag to move · instruments attack automatically":"Move with WASD / arrows · automatic attacks";
  else if(R.level<2)G.tip="Collect the bright notes to unlock an instrument";
  else if(R.songT<24)G.tip="Your new instrument is already in the beat!";
  else if(R.songT<40)G.tip=touchMode?"Tap ACCENT when the yellow ring flashes":"Press SPACE when the yellow ring flashes";
  else if(R.songT<52)G.tip="Tempo + increases power and danger";
  else if(R.songT<60)G.tip="Grid is optional · rearrange your instruments";
  else G.tip="Encore boss incoming · dodge and keep firing";
}
function drawControls(){G.ctlBox=null;}
function drawHUD(){
  const R=G.run;ctx.setTransform(DPR,0,0,DPR,0,0);const short=touchMode&&VW>=540&&VH<330,mobile=touchMode||VW<700,early=R.vi===0&&R.loop===0&&R.songT<26;
  const w=Math.min(VW-24,mobile?Math.min(300,VW-108):440),x=(VW-w)/2;
  ctx.fillStyle="rgba(255,250,240,.93)";ctx.fillRect(x,8,w,58);
  const goal=R.bossDead&&R.clearT>0?"ENCORE CLEARED":R.mode==="daily"?"DAILY SETLIST · ENCORE":R.bossOn&&!R.bossDead?"DEFEAT THE ENCORE":R.vi===0&&R.loop===0?"SURVIVE THE FIRST ENCORE":"SONG "+(R.vi+1)+"/7 · "+VENUES[R.vi].n;
  fitT(goal,VW/2,23,13,INK,w-14);
  bar(x+9,31,w-18,7,R.bossOn&&!R.bossDead&&R.boss?.a?R.boss.hp/R.boss.mhp:R.songT/R.songLen,R.bossOn?PINK:TEAL);
  const timer=R.bossDead&&R.clearT>0?"NEXT VENUE":R.overT>0?"OVERTIME "+mmss(R.overT):mmss(Math.max(0,R.songLen-R.songT))+" LEFT";
  fitT(timer+"   ·   LV "+R.level+"   ·   "+R.kills+" KILLS",VW/2,54,11,INK,w-14);
  const hw=Math.min(164,mobile?105:170),hy=short?8:mobile?74:12,hx=12;
  ctx.fillStyle="rgba(255,250,240,.94)";ctx.fillRect(hx,hy,hw,40);T("HP "+Math.ceil(P.hp)+"/"+P.mhp,hx+7,hy+13,11,INK);
  bar(hx+7,hy+19,hw-14,8,P.hp/P.mhp,PINK);bar(hx+7,hy+31,hw-14,4,R.xp/R.need,YEL);
  if(!early){const tx=short?VW-hw-65:VW-hw-12,ty=short?8:mobile?74:12;ctx.fillStyle="rgba(255,250,240,.94)";ctx.fillRect(tx,ty,hw,47);fitT(Math.round(R.bpm)+" BPM · $"+R.cash,tx+hw/2,ty+15,12,INK,hw-8);fitT("HYPE "+Math.round(R.hype)+"%",tx+hw/2,ty+29,10,INK,hw-8);bar(tx+7,ty+34,hw-14,5,R.heat>0?R.heat/100:R.hype/100,R.heat>70?PINK:YEL);}
  if(R.songT>=40&&!G.gridOpen&&VW>540&&!short)drawTape();
  const tip=G.tip;
  if(tip && !G.msg.length && G.state==="play"&&!G.gridOpen){const tw=Math.min(VW-30,Math.max(200,VW*.74)),ty=short?VH-42:mobile?Math.min(144,VH*.34):VH-108;ctx.fillStyle="rgba(255,250,240,.94)";ctx.fillRect((VW-tw)/2,ty,tw,34);fitT(tip,VW/2,ty+21,13,INK,tw-16);}
  if(G.msg.length&&G.state==="play"){const m=G.msg[G.msg.length-1];if(m.t>0){const y=mobile?Math.min(178,VH*.43):122;fitT(m.a,VW/2,y,Math.min(24,VW/20),PINK,VW-36);fitT(m.b,VW/2,y+19,12,INK,VW-36);}}
  if(P.hp<P.mhp*.3&&P.hp>0){ctx.strokeStyle=PINK;ctx.lineWidth=4;ctx.strokeRect(2,2,VW-4,VH-4);}
  if(touchMode&&!G.gridOpen&&G.state==="play")drawTouch();else TBTN.length=0;
}
function drawTouch(){
  const R=G.run,ac=R.songT>=20,adv=R.songT>=40||R.vi>0||R.loop>0;
  const short=VW>=540&&VH<330,r=short?20:24,bottom=short?VH-29:VH-(adv&&VW>540?90:18)-r,bx=short?VW-29:VW-38;
  TBTN=[{id:"pause",x:VW-28,y:28,r:22,l:"II"}];
  if(ac||adv)TBTN.push({id:"acc",x:bx,y:bottom,r:short?22:29,l:"ACCENT"});
  if(R.songT>=30||adv){TBTN.push({id:"slow",x:bx-(short?52:69),y:bottom-(short?52:62),r,l:"-"},{id:"fast",x:bx,y:bottom-(short?52:62),r,l:"+"});}
  if(adv){TBTN.push({id:"drop",x:bx-(short?52:69),y:bottom,r,l:"DROP"},{id:"grid",x:short?bx-104:VW-28,y:short?bottom:144,r,l:"GRID"});}
  for(const b of TBTN){ctx.globalAlpha=keys["T_"+b.id]?.95:.86;ctx.fillStyle=b.id==="acc"?PINK:b.id==="drop"?YEL:WHITE;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.lineWidth=2;ctx.strokeStyle=INK;ctx.stroke();fitT(b.l,b.x,b.y+4,b.l.length>4?10:14,INK,b.r*1.8);if(b.id==="acc"){const sd=stepDur(),tb=Math.max(0,R.step)*sd+R.stepT,w=accentWindow();if(tb<w||barLen()-tb<w){ctx.strokeStyle=YEL;ctx.lineWidth=4;ctx.beginPath();ctx.arc(b.x,b.y,b.r+4,0,TAU);ctx.stroke();}}}
  if(touches.joy!==null){ctx.globalAlpha=.4;ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.arc(touches.joyX,touches.joyY,43,0,TAU);ctx.stroke();ctx.fillStyle=TEAL;ctx.beginPath();ctx.arc(touches.joyX+touches.jdx*.6,touches.joyY+touches.jdy*.6,15,0,TAU);ctx.fill();ctx.globalAlpha=1;}
}
function drawShop(){
  const R=G.run;compactHeader("MERCH TENT","Royalties $"+R.cash+" · HP "+Math.ceil(P.hp)+"/"+P.mhp+" · Buy upgrades or continue");
  const cols=VW>=730?3:VW>=480||(VW>=360&&VH>=560)?2:1, top=62,bottom=VH-105,rows=Math.max(1,Math.min(3,Math.floor((bottom-top)/70))), per=cols*rows, pages=Math.ceil(PEDALS.length/per);
  G.shopPage=clamp(G.shopPage||0,0,pages-1);const cw=(VW-24-(cols-1)*8)/cols,ch=Math.min(104,(bottom-top-(rows-1)*7)/rows);
  for(let j=0;j<per;j++){const i=G.shopPage*per+j,pd=PEDALS[i];if(!pd)break;const x=12+j%cols*(cw+8),y=top+Math.floor(j/cols)*(ch+7),cost=pedalCost(pd),can=R.cash>=cost;
    const [hover,act]=focusable(x,y,cw,ch);panel(x,y,cw,ch,can?hover?YEL:WHITE:"#e6ddc9");if(UIF.idx===UIF.list.length-1)focusRing(x,y,cw,ch);
    fitT(pd.n,x+cw/2,y+17,13,INK,cw-10);wrapT(pd.d,x+cw/2,y+31,cw-12,10,DGREY,12);T("$"+cost,x+8,y+ch-7,13,can?PINK:GREY);T(can?"BUY"+(R.ped[pd.id]?" · x"+R.ped[pd.id]:""):"LOCKED",x+cw-8,y+ch-7,11,can?TEAL:GREY,"right");
    if(act&&can)buyPedal(i);
  }
  const by=VH-97,pw=Math.min(108,(VW-50)/3);
  menuButton(12,by,pw,44,"< PREV",()=>{G.shopPage=Math.max(0,G.shopPage-1);UIF.idx=-1;});
  T((G.shopPage+1)+" / "+pages,VW/2,by+26,12,INK,"center");
  menuButton(VW-pw-12,by,pw,44,"NEXT >",()=>{G.shopPage=Math.min(pages-1,G.shopPage+1);UIF.idx=-1;});
  menuButton(12,VH-48,VW-24,42,"PLAY "+VENUES[G.map.to].n+" >",leaveShop,true);
}
let dailyCacheT=-1,dailyCache=null,dailyCacheDay=-1;
function cachedDailyTour(){const day=todayN();if(dailyCacheT<0||G.t-dailyCacheT>5||dailyCacheDay!==day){dailyCache=loadTour("daily");dailyCacheT=G.t;dailyCacheDay=day;}return dailyCache;}
// The Discord bridge supplies the current authenticated user, never a saved or guessed identity.
function drawDiscordPlayer(x,y,max){
  const data=document.documentElement.dataset;
  if(!data.discordIdentity)return;
  const name=data.discordUser?("PLAYER · "+data.discordUser):data.discordIdentity==="loading"?"Discord · connecting…":"Discord · guest";
  ctx.font="12px "+FONT;
  let label=name;
  while(label.length>4&&ctx.measureText(label+"…").width>max)label=label.slice(0,-1);
  if(label!==name)label+="…";
  fitT(label,x,y,12,TEAL,max);
}
function drawTitle(){
  G.help=G.help||0;dim2(1);
  if(!PLAT.ready){fitT("ENCORE",VW/2,VH*.42,Math.min(72,VW/7),PINK,VW-30);T("TUNING UP…",VW/2,VH*.52,16,INK,"center");return;}
  if(!G.autoTried){G.autoTried=true;const d=claimDaily();if(d){G.daily=d;G.dailyT=6;}}
  if(G.help===1)return drawHelp();if(G.help===2)return drawJournal();if(G.help===3)return drawPerks();
  const tour=loadTourCached(),daily=cachedDailyTour(),newcomer=META.runs===0&&!tour,def=dailySetlist();
  if(VW>=540&&VH<330){
    const lw=Math.min(VW*.48,360),lx=VW*.25,rx=VW*.75,rw=Math.min(VW*.46,350),x=rx-rw/2,h=Math.min(40,(VH-32)/5-4),step=h+4;
    titleLogo(lx,VH*.30,Math.min(.40,lw/850,VH/470));
    fitT("MOVE. BUILD YOUR BEAT. SURVIVE.",lx,VH*.55,14,INK,lw-10);
    fitT("Your instruments attack automatically.",lx,VH*.66,11,DGREY,lw-10);
    drawDiscordPlayer(lx,VH*.80,lw-10);
    const play=()=>{initAudio();tour?continueTour():newRun();};
    let y=12;menuButton(x,y,rw,h,tour?"CONTINUE · "+(tour.phase==="play"?VENUES[tour.R.vi].n:VENUES[tour.map.to].n):newcomer?"PLAY FIRST ENCORE":"START NEW TOUR",play,true);y+=step;
    if(!newcomer){menuButton(x,y,rw,h,daily?"CONTINUE DAILY SETLIST":META.dailyCompleted===def.day?"DAILY SETLIST ✓":"DAILY SETLIST",()=>{initAudio();daily?continueTour("daily"):newRun("daily");});y+=step;}
    const bw=(rw-8)/2;menuButton(x,y,bw,h,"HELP",()=>G.help=1);menuButton(x+bw+8,y,bw,h,"COLLECTION",()=>G.help=2);y+=step;
    menuButton(x,y,rw,h,"PERKS · "+META.fame,()=>G.help=3);y+=step;
    if(tour&&!newcomer)menuButton(x,y,rw,h,G.newArm?"CONFIRM NEW TOUR":"NEW TOUR",()=>{if(G.newArm){G.newArm=false;newRun();}else G.newArm=true;});
    if(kp("Enter")||kp("Space"))play();return;
  }
  const w=Math.min(430,VW-36),x=(VW-w)/2,y=Math.max(96,VH*.25);
  const discordIdentity=!!document.documentElement.dataset.discordIdentity;
  const logoY=VH<460?47:Math.max(52,VH*.16);
  // Reserve room above the logo for the player and below its subtitle for the instructions.
  const logoS=Math.max(.12,Math.min(VH<460?.40:.75,VW/850,VH/560,(y-logoY-25)/52,(logoY-(discordIdentity?23:6))/108));
  titleLogo(VW/2,logoY,logoS);
  if(discordIdentity)drawDiscordPlayer(VW/2,16,tour&&VH<=440?Math.max(100,VW-240):VW-28);
  fitT("MOVE. BUILD YOUR BEAT. SURVIVE.",VW/2,y,Math.min(17,VW/28),INK,VW-30);
  fitT("Your instruments attack automatically.",VW/2,y+19,12,DGREY,VW-30);
  let yy=y+32,h=46;
  menuButton(x,yy,w,h,tour?"CONTINUE · "+(tour.phase==="play"?VENUES[tour.R.vi].n:VENUES[tour.map.to].n):newcomer?"PLAY FIRST ENCORE":"START NEW TOUR",()=>{initAudio();tour?continueTour():newRun();},true);yy+=h+8;
  if(!newcomer){const completed=META.dailyCompleted===def.day;
    menuButton(x,yy,w,h,daily?"CONTINUE DAILY SETLIST":(completed?"DAILY SETLIST ✓":"DAILY SETLIST · "+INST[def.inst].n+" · "+def.bpm+" BPM"),()=>{initAudio();daily?continueTour("daily"):newRun("daily");});yy+=h+8;
    fitT(completed?"Completed today · a new challenge tomorrow":"Clear the daily encore · +25 Fame on first win",VW/2,yy+10,11,DGREY,w);yy+=20;
  }
  const small=VW<600, bw=Math.min(136,(w-16)/3);const by=Math.min(VH-66,yy+3);
  menuButton(VW/2-bw*1.5-8,by,bw,44,"HELP",()=>{G.help=1;});
  menuButton(VW/2-bw/2,by,bw,44,"COLLECTION",()=>{G.help=2;});
  menuButton(VW/2+bw/2+8,by,bw,44,"PERKS · "+META.fame,()=>{G.help=3;});
  if(tour&&!newcomer&&VH>440)menuButton(x,VH-64,w,40,G.newArm?"CONFIRM NEW TOUR (LOSE CHECKPOINT)":"NEW TOUR",()=>{if(G.newArm){G.newArm=false;newRun();}else G.newArm=true;});
  else if(tour&&!newcomer&&VH<=440)menuButton(VW-112,6,100,42,G.newArm?"CONFIRM":"NEW TOUR",()=>{if(G.newArm){G.newArm=false;newRun();}else G.newArm=true;});
  if(G.dailyT>0&&G.daily){G.dailyT-=G.dt;fitT("Daily bonus +"+G.daily.fame+" Fame",VW/2,discordIdentity?VH-8:16,12,TEAL,VW-20);}
  if(kp("Enter")||kp("Space")){initAudio();tour?continueTour():newRun();}
}
function drawJournal(){
  compactHeader("COLLECTION","Discover instruments and synergies as you play");
  const j=journal(),rows=[...INST.map((a,i)=>[a.n,j.instruments[i],a.d]),...SYN.map(s=>[s.n,j.synergies[s.id],s.h])],cols=VW>620?2:1,per=cols*Math.max(1,Math.floor((VH-116)/55)),pages=Math.ceil(rows.length/per);
  G.jPage=clamp(G.jPage||0,0,pages-1);const cw=(VW-24-(cols-1)*8)/cols;
  for(let i=0;i<per;i++){const a=rows[G.jPage*per+i];if(!a)break;const x=12+i%cols*(cw+8),y=60+Math.floor(i/cols)*55;panel(x,y,cw,48,a[1]?WHITE:"#e5ddcb");fitT((a[1]?"✓ ":"○ ")+a[0],x+cw/2,y+17,12,INK,cw-12);fitT(a[2],x+cw/2,y+35,10,DGREY,cw-12);}
  const pw=(VW-40)/3;menuButton(12,VH-47,pw,42,"PREV",()=>G.jPage=Math.max(0,G.jPage-1));menuButton(20+pw,VH-47,pw,42,"BACK",()=>G.help=0,true);menuButton(28+pw*2,VH-47,pw,42,"NEXT",()=>G.jPage=Math.min(pages-1,G.jPage+1));if(kp("Escape"))G.help=0;
}
function drawPerks(){
  compactHeader("TOUR PERKS",META.fame+" Fame · Earn permanent upgrades through play");
  const w=Math.min(VW-24,500),x=(VW-w)/2,h=Math.min(60,(VH-124)/4),y=60;
  FSHOP.forEach((f,i)=>menuButton(x,y+i*(h+4),w,h,f.n+" · "+f.d()+" · "+(f.c()?f.c()+" Fame":"MAX"),()=>{const c=f.c();if(c&&META.fame>=c){META.fame-=c;f.f();saveMeta();SND.buy();}else SND.flub();}));
  menuButton(x,VH-47,w,42,"BACK",()=>G.help=0,true);if(kp("Escape"))G.help=0;
}
function drawHelp(){
  compactHeader("HOW TO PLAY","Survive the encore · collect notes · choose upgrades");
  const lines=touchMode?[["MOVE","Drag on the left · attacks fire automatically"],["ACCENT","Tap when the yellow beat flashes"],["TEMPO / DROP","Speed up for Hype; hold Drop at full Hype"],["GRID","Tap an instrument, then a cell to place it"]]:[["MOVE","WASD / arrows or gamepad stick · starter aim assist"],["ACCENT","Space / pad A on the yellow beat"],["TEMPO / DROP","Q/E or bumpers · R / pad B at full Hype"],["GRID","Tab/G or pad Y · arrange the instruments"]];
  if(VW>=540&&VH<330){const h=Math.min(58,(VH-112)/2);for(let i=0;i<lines.length;i++){let x=VW*(i%2?.75:.25),y=60+Math.floor(i/2)*(h+3);fitT(lines[i][0],x,y+14,14,PINK,VW/2-20);fitT(lines[i][1],x,y+34,12,INK,VW/2-20);}menuButton(12,VH-47,VW-24,42,"BACK",()=>G.help=0,true);if(kp("Escape"))G.help=0;return;}const h=Math.min(61,(VH-124)/lines.length);for(let i=0;i<lines.length;i++){const y=62+i*(h+3);fitT(lines[i][0],VW/2,y+14,14,PINK,VW-30);fitT(lines[i][1],VW/2,y+34,12,INK,VW-30);}
  menuButton(12,VH-47,VW-24,42,"BACK",()=>G.help=0,true);if(kp("Escape"))G.help=0;
}
function drawPause(){
  if(G.help===1)return drawHelp();compactHeader("PAUSED",VENUES[G.run.vi].n+" · checkpoint saved when safe");
  const w=Math.min(VW-24,550),x=(VW-w)/2, gap=6, bw=(w-gap)/2,by=65;
  if(VH<330&&VW>=540){const h=Math.min(40,(VH-62)/4-4),y=56,dy=h+4;
    menuButton(x,y,bw,h,"RESUME",()=>{G.state="play";G.quitArm=0;},true);
    menuButton(x+bw+gap,y,bw,h,"SAVE & TITLE",()=>{saveCheckpoint("play");G.state="title";});
    menuButton(x,y+dy,bw,h,"HELP",()=>G.help=1);
    menuButton(x+bw+gap,y+dy,bw,h,"SFX "+Math.round(OPTS.sfx*100)+"%",()=>{OPTS.sfx=(OPTS.sfx+.25)%1.25;applyVolume();saveMeta();});
    menuButton(x,y+dy*2,bw,h,"MUSIC "+Math.round(OPTS.music*100)+"%",()=>{OPTS.music=(OPTS.music+.25)%1.25;applyVolume();saveMeta();});
    menuButton(x+bw+gap,y+dy*2,bw,h,"SHAKE "+(OPTS.shake?"ON":"OFF"),()=>{OPTS.shake=1-OPTS.shake;saveMeta();});
    menuButton(x,y+dy*3,bw,h,"FLASH "+(OPTS.flash?"ON":"OFF"),()=>{OPTS.flash=1-OPTS.flash;saveMeta();});
    menuButton(x+bw+gap,y+dy*3,bw,h,G.quitArm?"CONFIRM END RUN":"END RUN",()=>{if(G.quitArm){G.quitArm=0;endRun(false);}else G.quitArm=1;});
    if(kp("Escape")||kp("KeyP")||kp("T_pause")){G.state="play";G.quitArm=0;}return;}
  menuButton(x,by,w,46,"RESUME",()=>{G.state="play";G.quitArm=0;},true);
  menuButton(x,by+53,bw,44,"HELP",()=>G.help=1);
  menuButton(x+bw+gap,by+53,bw,44,"SAVE & TITLE",()=>{saveCheckpoint("play");G.state="title";});
  menuButton(x,by+104,bw,44,"SFX "+Math.round(OPTS.sfx*100)+"%",()=>{OPTS.sfx=(OPTS.sfx+.25)%1.25;applyVolume();saveMeta();});
  menuButton(x+bw+gap,by+104,bw,44,"MUSIC "+Math.round(OPTS.music*100)+"%",()=>{OPTS.music=(OPTS.music+.25)%1.25;applyVolume();saveMeta();});
  menuButton(x,by+155,bw,44,"SHAKE "+(OPTS.shake?"ON":"OFF"),()=>{OPTS.shake=1-OPTS.shake;saveMeta();});
  menuButton(x+bw+gap,by+155,bw,44,"FLASH "+(OPTS.flash?"ON":"OFF"),()=>{OPTS.flash=1-OPTS.flash;saveMeta();});
  menuButton(x,VH-49,w,44,G.quitArm?"CONFIRM END RUN":"END RUN",()=>{if(G.quitArm){G.quitArm=0;endRun(false);}else G.quitArm=1;});
  if(kp("Escape")||kp("KeyP")||kp("T_pause")){G.state="play";G.quitArm=0;}
}
function drawEnd(won){
  const R=G.run,daily=R.mode==="daily",dailyWon=G.state==="dailyDone";
  compactHeader(dailyWon?"DAILY ENCORE COMPLETED":won?"THE CITY SINGS AGAIN":"ENCORE OVER",dailyWon?(R.dailyReward?"+"+R.dailyReward+" Fame · Daily reward":"Today's challenge already completed"):won?"You finished all seven venues":"Try another instrument combination");
  const rows=[["TIME",mmss(R.time)],["KILLS",R.kills],["LEVEL",R.level],["FAME EARNED","+"+(R.fameAdded||0)],["SCORE",runScore(R)],["VENUES",R.cleared]];
  const short=VW>=540&&VH<330,w=Math.min(VW-28,short?700:510),x=(VW-w)/2,cols=short?3:2,cw=(w-(cols-1)*10)/cols,y=short?53:62,h=short?Math.max(26,Math.min(36,(VH-162)/2)):Math.min(54,(VH-176)/3);
  rows.forEach((row,i)=>{const xx=x+(i%cols)*(cw+10),yy=y+Math.floor(i/cols)*(h+4);panel(xx,yy,cw,h,WHITE);T(row[0],xx+8,yy+13,10,TEAL);fitT(row[1],xx+cw/2,yy+h-8,short?15:18,INK,cw-12);});
  fitT("Next: "+(META.unl>=4?"discover new synergies":Math.max(0,[0,30,60,100][META.unl]-META.fame)+" Fame to next starting instrument"),VW/2,VH-106,12,INK,VW-26);
  const bw=(w-8)/2;
  menuButton(x,VH-87,bw,44,"PLAY AGAIN",()=>newRun(daily?"daily":"tour"),true);
  menuButton(x+bw+8,VH-87,bw,44,"TITLE",()=>G.state="title");
  if(won&&!daily)menuButton(x,VH-40,w,38,"INFINITE TOUR",()=>{G.map={from:6,to:0,t:0,choice:-1};G.state="map";saveCheckpoint("map");});
  else fitT("New Daily Setlist every day",VW/2,VH-14,12,TEAL,VW-20);
  if(G.endT>.7&&kp("Enter"))newRun(daily?"daily":"tour");
}


function drawCards(){
  const R=G.run;if(!G.card){G.state="play";return;}dim2(.95);G.cardT=(G.cardT||0)+G.dt;
  const locked=G.cardT<.35,vertical=VW<520,items=G.card.slice(),w=vertical?Math.min(540,VW-28):Math.min(960,VW-24),x=(VW-w)/2;
  const cols=vertical?1:items.length,gap=10,cw=(w-gap*(cols-1))/cols,ch=vertical?Math.min(155,(VH-122-2*gap)/3):Math.min(310,VH-122),cardsH=vertical?3*ch+2*gap:ch,top=Math.max(62,(VH-cardsH-60)/2+10);
  T(R.firstCardChosen||R.vi!==0?"RIFF CARD":"CHOOSE YOUR FIRST UPGRADE",VW/2,top-35,Math.min(25,VW/19),PINK,"center",TEAL);fitT("Level "+R.level+" · Pick one · Automatically added to your beat",VW/2,top-14,12,INK,VW-24);
  for(let i=0;i<items.length;i++){if(!G.card)break;const c=items[i],[g,title,desc,color]=cardText(c),xx=x+(vertical?0:i*(cw+gap)),yy=top+(vertical?i*(ch+gap):0);
    const [hover,act]=focusable(xx,yy,cw,ch);panel(xx,yy,cw,ch,hover?YEL:WHITE,color);if(UIF.idx===i)focusRing(xx,yy,cw,ch);
    const code=c.t==="col"||c.t==="row"?c.t:c.t==="perk"?"p_"+c.p:c.i;
    if(vertical){const s=Math.min(58,ch*.65);icon(code,xx+s/2+10,yy+ch/2,s,color);fitT(title,xx+s+16,yy+ch*.42,15,INK,cw-s-24,"left");wrapT(desc,xx+s+(cw-s)/2,yy+ch*.60,cw-s-24,12,DGREY,14);}
    else{const s=Math.min(cw*.52,ch*.35,80);ctx.fillStyle=color;ctx.fillRect(xx,yy,cw,s+22);icon(code,xx+cw/2,yy+11+s/2,s,color);fitT(title,xx+cw/2,yy+s+42,15,INK,cw-12);wrapT(desc,xx+cw/2,yy+s+66,cw-16,12,DGREY,15);}
    if(!locked&&(act||kp("Digit"+(i+1))||kp("Numpad"+(i+1)))){applyCard(c);G.cardT=0;UIF.idx=-1;}
  }
  if(G.card&&R.rerolls>0){menuButton(VW/2-95,Math.min(VH-48,top+cardsH+12),190,42,"REROLL · "+R.rerolls,doReroll);if(kp("KeyX"))doReroll();}
}
const legacyGrid=drawLegacyGridView;
function closeCompactGrid(){G.gridOpen=false;G.gridPick=null;G.drag=null;G.kpick=null;saveCheckpoint("play");}
function chooseGridCell(row,col){
  const R=G.run,p=G.gridPick;
  if(!p){if(R.grid[row][col]>=0)G.gridPick={kind:"cell",r:row,c:col,inst:R.grid[row][col]};return;}
  if(p.kind==="cell"&&p.r===row&&p.c===col){G.gridPick=null;return;}
  const old=R.grid[row][col];
  if(p.kind==="cell")R.grid[p.r][p.c]=old;else{R.rack.splice(p.i,1);if(old>=0)R.rack.push(old);}
  R.grid[row][col]=p.inst;G.gridPick=null;calcSyn();SND.buy();saveCheckpoint("play");
}
function chooseRack(i){const R=G.run,p=G.gridPick;
  if(p&&p.kind==="cell"){R.grid[p.r][p.c]=-1;R.rack.push(p.inst);G.gridPick=null;calcSyn();saveCheckpoint("play");}
  else if(i>=0&&i<R.rack.length)G.gridPick=p&&p.kind==="rack"&&p.i===i?null:{kind:"rack",i,inst:R.rack[i]};
}
function drawGridView(){
  const R=G.run;if(!touchMode&&VW>=1000&&VH>=620&&R.cols<=10&&R.rows<=6&&R.rack.length<=10){legacyGrid();return;}
  compactHeader("SEQUENCER",G.gridPick?"Selected: "+INST[G.gridPick.inst].n:"Select an instrument, then a cell · game paused");
  const cell=48,cols=Math.min(R.cols,Math.max(1,Math.floor((VW-112)/cell))),rows=Math.min(R.rows,Math.max(1,Math.floor((VH-195)/cell))),pageCols=Math.ceil(R.cols/cols),pageRows=Math.ceil(R.rows/rows);
  const cPage=G.gridCol=clamp(G.gridCol||0,0,pageCols-1),rPage=G.gridRow=clamp(G.gridRow||0,0,pageRows-1),c0=cPage*cols,r0=rPage*rows;
  const gx=(VW-cols*cell)/2,gy=55,gridH=rows*cell;
  if(!G.gcur)G.gcur={r:0,c:0};const cur=G.gcur;
  if(kp("ArrowLeft"))cur.c--;if(kp("ArrowRight"))cur.c++;if(kp("ArrowUp"))cur.r--;if(kp("ArrowDown"))cur.r++;cur.r=clamp(cur.r,0,R.rows-1);cur.c=clamp(cur.c,0,R.cols-1);
  if(!usingPointer){G.gridCol=Math.floor(cur.c/cols);G.gridRow=Math.floor(cur.r/rows);}
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const rr=r0+r,cc=c0+c;if(rr>=R.rows||cc>=R.cols)continue;const xx=gx+c*cell,yy=gy+r*cell,v=R.grid[rr][cc];const [hover,act]=focusable(xx,yy,cell-2,cell-2);
    const selected=G.gridPick?.kind==="cell"&&G.gridPick.r===rr&&G.gridPick.c===cc;panel(xx,yy,cell-3,cell-3,v>=0?INST[v].c:WHITE,selected?PINK:TEAL);if(v>=0)instTile(v,xx+3,yy+3,cell-9,cell-9);else T("+",xx+cell/2,yy+cell/2+5,16,GREY,"center");
    if(selected||(!usingPointer&&cur.r===rr&&cur.c===cc))focusRing(xx,yy,cell-3,cell-3);if(act){cur.r=rr;cur.c=cc;chooseGridCell(rr,cc);}
  }
  if(kp("Enter"))chooseGridCell(cur.r,cur.c);
  if((kp("Delete")||kp("KeyX"))&&R.grid[cur.r][cur.c]>=0){G.gridPick={kind:"cell",r:cur.r,c:cur.c,inst:R.grid[cur.r][cur.c]};chooseRack(-1);}
  const by=gy+gridH+4,q=(VW-40)/4;
  menuButton(12,by,q,44,"< COL",()=>G.gridCol=Math.max(0,G.gridCol-1));menuButton(16+q,by,q,44,"COL >",()=>G.gridCol=Math.min(pageCols-1,G.gridCol+1));menuButton(20+2*q,by,q,44,"< ROW",()=>G.gridRow=Math.max(0,G.gridRow-1));menuButton(24+3*q,by,q,44,"ROW >",()=>G.gridRow=Math.min(pageRows-1,G.gridRow+1));
  const ry=by+48, rackN=Math.max(1,Math.floor((VW-130)/44)),rp=G.rackPage=clamp(G.rackPage||0,0,Math.max(0,Math.ceil(R.rack.length/rackN)-1));
  menuButton(12,ry,44,44,"<",()=>G.rackPage=Math.max(0,rp-1));
  for(let i=0;i<rackN;i++){const idx=rp*rackN+i,v=R.rack[idx];if(v===undefined)break;const xx=60+i*44;const [hv,act]=focusable(xx,ry,42,44);panel(xx,ry,42,44,INST[v].c);instTile(v,xx+3,ry+3,36,38);if(G.gridPick?.kind==="rack"&&G.gridPick.i===idx)focusRing(xx,ry,42,44);if(act)chooseRack(idx);}
  if(!R.rack.length)fitT("RACK EMPTY",VW/2,ry+24,12,GREY,VW-126);
  menuButton(VW-56,ry,44,44,">",()=>G.rackPage=Math.min(Math.max(0,Math.ceil(R.rack.length/rackN)-1),rp+1));
  const fw=(VW-32)/2;
  menuButton(12,VH-48,fw,42,G.gridPick?.kind==="cell"?"MOVE TO RACK":"CLEAR SELECTION",()=>{if(G.gridPick?.kind==="cell")chooseRack(-1);else G.gridPick=null;});
  menuButton(20+fw,VH-48,fw,42,"CLOSE",closeCompactGrid,true);

}
const legacyMap=drawLegacyMap;
function drawMap(dt){
  if(VW>=950&&VH>=600){legacyMap(dt);return;}
  const M=G.map,R=G.run;compactHeader("NEXT VENUE",VENUES[M.to].n+" · "+R.cleared+" venues cleared");
  const w=Math.min(VW-24,520),x=(VW-w)/2;
  if(M.choice<0){fitT("Choose your route",VW/2,86,17,INK,VW-20);menuButton(x,106,w,54,"MAIN STREET · Normal",()=>{pickRoute(0);},true);menuButton(x,170,w,54,"BACK ALLEY · More enemies, x1.75 pay",()=>{pickRoute(1);});}
  else{G.shop={};G.shopPage=0;G.state="shop";saveCheckpoint("shop");}
  if(kp("Digit1"))pickRoute(0);if(kp("Digit2"))pickRoute(1);
}



function starterAim(){const boss=G.run?.boss;if(boss?.a){const dx=wdx(boss.x-P.x),dy=boss.y-P.y;if(dx*dx+dy*dy<600*600)return Math.atan2(dy,dx);}let aim=Math.atan2(P.fy,P.fx),best=450*450;for(const e of EN.items){if(!e.a)continue;const dx=wdx(e.x-P.x),dy=e.y-P.y,d=dx*dx+dy*dy;if(d<best){best=d;aim=Math.atan2(dy,dx);}}return aim;}

