/* ============ screens / record ============ */
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));$(id).classList.add('active');document.body.dataset.screen=id;if(typeof updateWalletChip==='function')updateWalletChip();}
let record={w:0,l:0};
try{const r=JSON.parse(localStorage.getItem('go_record'));if(r&&typeof r.w==='number')record=r;}catch(e){}
function saveRecord(){try{localStorage.setItem('go_record',JSON.stringify(record))}catch(e){}}
function recordLine(){return record.w+record.l>0?`Career record ${record.w}-${record.l}`:''}
/* ---- career stats (v0.16.0), saved in localStorage go_career. Real games only: practice and the tutorial never count. ---- */
const CAREER0={gp:0,gf:0,ga:0,saves:0,kos:0,kod:0,fw:0,fl:0,shutouts:0,streak:0,best:0,cups:0,turfs:0,qp:0,cupG:0,turfG:0};
let career=Object.assign({},CAREER0);
try{const c=JSON.parse(localStorage.getItem('go_career'));if(c&&typeof c.gp==='number')career=Object.assign({},CAREER0,c);}catch(e){}
function saveCareer(){try{localStorage.setItem('go_career',JSON.stringify(career))}catch(e){}}
/* ---- CREDITS (v0.17.0): closed economy, creds never cash out. 200 on first launch. localStorage go_wallet ---- */
let wallet={creds:200,daily:null};
try{const w=JSON.parse(localStorage.getItem('go_wallet'));if(w&&typeof w.creds==='number')wallet=Object.assign(wallet,w);}catch(e){}
function saveWallet(){try{localStorage.setItem('go_wallet',JSON.stringify(wallet))}catch(e){}updateWalletChip();}
function addCreds(n){wallet.creds=Math.max(0,Math.round(wallet.creds+n));saveWallet();}
function canPay(n){return wallet.creds>=n;}
function updateWalletChip(){const el=document.getElementById('walletChip');if(el)el.innerHTML=`<b>${wallet.creds}</b> CREDS`;}
let mKO=0,mFW=0,mGoonG=0; // per match, for the daily challenges
function trackFight(fr){if(practice||tutorialOn||!fr)return;const won=fr.winner==='p';if(inMatch){if(won)mFW++;if(won&&fr.how==='ko')mKO++;}
  if(won)career.fw++;else career.fl++;if(fr.how==='ko'){if(won)career.kos++;else career.kod++;}saveCareer();}
$('record').textContent=recordLine();

/* ============ canvas ============ */
const W=844,H=390;
const cv=$('cv');let ctx=cv.getContext('2d'); // let: the desktop title hero borrows the 3D drawers by pointing ctx at its own canvas for a moment
function resize(){
  const wrap=$('gameWrap');
  const availW=Math.max(60,wrap.clientWidth-6), availH=Math.max(60,wrap.clientHeight-6);
  const s=Math.min(availW/W,availH/H);
  cv.style.width=(W*s)+'px';cv.style.height=(H*s)+'px';
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  checkRotate();
}
function checkRotate(){
  const portrait=window.innerHeight>window.innerWidth*1.1;
  $('rotOv').classList.toggle('show',portrait&&$('screen-match').classList.contains('active'));
}
window.addEventListener('resize',()=>{resize();});
window.addEventListener('orientationchange',()=>{setTimeout(resize,250);});

/* ============ loop (crash-proof) ============ */
let scene=null,lastT=0,errShown=false,paused=false;
function reportErr(err){ if(errShown)return; errShown=true; try{hint('⚠ '+((err&&err.message)||err||'error'));}catch(e){} }
window.addEventListener('error',e=>reportErr(e&&e.error||e&&e.message));
window.addEventListener('unhandledrejection',e=>reportErr(e&&e.reason));
function loop(ts){
  const dt=Math.min(40,ts-lastT);lastT=ts;
  try{
    pollPad();
    ctx.clearRect(0,0,W,H);
    const s=scene;
    if(s){ if(!paused)s.update(dt); if(scene===s&&s.draw)s.draw(ctx); }
    drawMenuBtn();
  }catch(err){reportErr(err);}
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ============ geometry ============ */
const C={you:'#2dd4ff',youDark:'#0e6e8f',riv:'#ff4457',rivDark:'#8e1824',gold:'#ffd34d'};
const RX={l:16,r:828,cx:422};
const ZL=372,ZR=472;
const RB={t:14,b:376};
const MOUTH_HALF=54;
const STICK_L={x:100,y:294,r:52};
const STICK_R={x:744,y:294,r:52};
const BTN_SWITCH={x:688,y:44,w:140,h:48};
const BTN_CHECK={x:622,y:188,w:184,h:96};
const STICK_D={x:744,y:294,r:46};
const BTN_MENU={x:4,y:0,w:44,h:30};
const BTN_POKE={x:688,y:148,w:140,h:54};
const BTN_GLOVE={x:688,y:97,w:140,h:46}; // sits in the gap between SWITCH and POKE, only while you're in net

/* ============ twin-stick input ============ */
const sticks={
  L:{active:false,id:null,dx:0,dy:0},
  R:{active:false,id:null,dx:0,dy:0,samples:[],lastSign:0,dekes:[]},
};
function evXYc(clientX,clientY){const r=cv.getBoundingClientRect();return[(clientX-r.left)*W/r.width,(clientY-r.top)*H/r.height];}
function inRect(x,y,b){return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;}
function stickDown(id,x,y){
  ensureAC();
  if(menuEnabled()&&inRect(x,y,BTN_MENU)){openPause();return;}
  if(x>ZR){
    if(scene&&scene.buttons){
      const list=scene.buttons();
      if(list){
        for(const it of list){if(inRect(x,y,it.b)){it.cb();return;}}
        if(scene.buttonsOnly&&scene.buttonsOnly())return;
      }
    }
    const s=sticks.R;if(s.active)return;
    const B=(scene&&scene.rBase&&scene.rBase())||STICK_R;
    s.active=true;s.id=id;s.dx=clamp(x-B.x,-70,70);s.dy=clamp(y-B.y,-70,70);
    s.samples=[{x,y,t:Date.now()}];s.lastSign=0;
    if(scene&&scene.onTouch)scene.onTouch('R',x,y);
    return;
  }
  if(x<ZL){
    const s=sticks.L;if(s.active)return;
    s.active=true;s.id=id;s.dx=clamp(x-STICK_L.x,-60,60);s.dy=clamp(y-STICK_L.y,-60,60);
    if(scene&&scene.onTouch)scene.onTouch('L',x,y);
    return;
  }
  if(scene&&scene.onTouch)scene.onTouch('M',x,y);
}
function stickMove(id,x,y){
  if(sticks.L.active&&sticks.L.id===id){
    sticks.L.dx=clamp(x-STICK_L.x,-60,60);sticks.L.dy=clamp(y-STICK_L.y,-60,60);
  }
  if(sticks.R.active&&sticks.R.id===id){
    const s=sticks.R;
    const B=(scene&&scene.rBase&&scene.rBase())||STICK_R;
    s.dx=clamp(x-B.x,-70,70);s.dy=clamp(y-B.y,-70,70);
    const now=Date.now();
    s.samples.push({x,y,t:now});
    while(s.samples.length>2&&now-s.samples[0].t>150)s.samples.shift();
    const sign=s.dx>14?1:s.dx<-14?-1:0;
    if(sign!==0&&s.lastSign!==0&&sign!==s.lastSign){s.dekes.push(now);if(s.dekes.length>4)s.dekes.shift();if(scene&&scene.onDeke)scene.onDeke();}
    if(sign!==0)s.lastSign=sign;
  }
}
function stickUp(id){
  for(const k of['L','R']){const s=sticks[k];if(s.active&&s.id===id){
    if(k==='R'&&s.samples&&s.samples.length>1){
      const a=s.samples[0],b=s.samples[s.samples.length-1],dtm=Math.max(16,b.t-a.t);
      const vx=(b.x-a.x)/dtm*1000,vy=(b.y-a.y)/dtm*1000,sp=Math.sqrt(vx*vx+vy*vy);
      if(sp>520&&scene&&scene.onFlick)scene.onFlick(vx,vy,sp);
    }
    s.active=false;s.id=null;s.dx=0;s.dy=0;
  }}
}
function recentDekes(){const now=Date.now();return sticks.R.dekes.filter(t=>now-t<900).length;}
function lastDekeAt(){return sticks.R.dekes.length?sticks.R.dekes[sticks.R.dekes.length-1]:0;}
if('ontouchstart' in window){
  cv.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){const[x,y]=evXYc(t.clientX,t.clientY);stickDown(t.identifier,x,y);}},{passive:false});
  cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const[x,y]=evXYc(t.clientX,t.clientY);stickMove(t.identifier,x,y);}},{passive:false});
  cv.addEventListener('touchend',e=>{e.preventDefault();for(const t of e.changedTouches)stickUp(t.identifier);},{passive:false});
  cv.addEventListener('touchcancel',e=>{for(const t of e.changedTouches)stickUp(t.identifier);});
}else{
  cv.addEventListener('mousedown',e=>{e.preventDefault();const[x,y]=evXYc(e.clientX,e.clientY);stickDown('m',x,y);});
  window.addEventListener('mousemove',e=>{if(e.buttons){const[x,y]=evXYc(e.clientX,e.clientY);stickMove('m',x,y);}});
  window.addEventListener('mouseup',()=>stickUp('m'));
}
function bindBtn(id,fn){$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ensureAC();fn();},{passive:false});
  $(id).addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();ensureAC();fn();},{passive:false});}
bindBtn('dodgeBtn',()=>{if(scene&&scene.onDodge)scene.onDodge();});
bindBtn('punchBtn',()=>{if(scene&&scene.onPunch)scene.onPunch();});
let practice=false,practiceExit=false,practiceSwap=false;
bindBtn('exitBtn',()=>{practiceExit=true;});
function hint(t){$('hint').textContent=t||'';}
function showBtns(list){['dodgeBtn','punchBtn'].forEach(id=>$(id).classList.toggle('show',list.includes(id)));}

/* ============ banner & modal ============ */
/* matchGen bumps when you quit a match; any banner from the old match throws ABORT so its flow stops */
let matchGen=0,inMatch=false;
function guard(g){if(g!==matchGen)throw 'ABORT';}
async function banner(main,sub,ms){
  const g=matchGen;
  $('bMain').textContent=main;$('bSub').textContent=sub||'';
  $('bannerEl').classList.add('show');
  await sleep(ms||1300);
  $('bannerEl').classList.remove('show');
  guard(g);
  await sleep(200);
  guard(g);
}
function ignoreAbort(e){if(e!=='ABORT')reportErr(e);}
/* opts.dismiss: a tap anywhere that isn't a button closes it (resolves null). Used by the player card popup. */
function ask(title,bodyHTML,buttons,opts){
  return new Promise(res=>{
    let done=false;const close=v=>{if(done)return;done=true;$('modal').classList.remove('show');$('modal').onclick=null;res(v);};
    $('mTitle').textContent=title;$('mBody').innerHTML=bodyHTML;
    $('mBox').classList.toggle('wide',!!(opts&&opts.wide));
    const bb=$('mBtns');bb.innerHTML='';
    buttons.forEach(b=>{
      const el=document.createElement('button');el.className='btn '+(b.cls||'');el.textContent=b.label;
      el.onclick=e=>{e.stopPropagation();close(b.value);};bb.appendChild(el);
    });
    $('modal').onclick=(opts&&opts.dismiss)?(e=>{if(!e.target.closest('button'))close(null);}):null;
    $('modal').classList.add('show');
  });
}

/* ============ drawing: rink & UI ============ */
function rr2(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fill();}
function drawRinkStrip(netY,dirDown,noBg){
  if(!noBg){ctx.fillStyle='#0b1320';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#0e1730';ctx.fillRect(0,0,RX.l-6,H);ctx.fillRect(RX.r+6,0,W-RX.r-6,H);}
  ctx.fillStyle='#dfeefb';ctx.beginPath();
  ctx.moveTo(RX.l+30,RB.t);ctx.arcTo(RX.r,RB.t,RX.r,RB.b,30);ctx.arcTo(RX.r,RB.b,RX.l,RB.b,30);ctx.arcTo(RX.l,RB.b,RX.l,RB.t,30);ctx.arcTo(RX.l,RB.t,RX.r,RB.t,30);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#b9d4ea';ctx.lineWidth=3;ctx.stroke();
  const blueY=dirDown?RB.b-150:RB.t+150;
  ctx.fillStyle='rgba(60,120,220,.5)';ctx.fillRect(RX.l+2,blueY-3,RX.r-RX.l-4,6);
  const midY=dirDown?RB.t+56:RB.b-56;
  ctx.fillStyle='rgba(230,60,70,.45)';ctx.fillRect(RX.l+2,midY-2,RX.r-RX.l-4,4);
  [[RX.cx-150,(netY+blueY)/2],[RX.cx+150,(netY+blueY)/2]].forEach(p=>{
    ctx.fillStyle='rgba(230,60,70,.5)';ctx.beginPath();ctx.arc(p[0],p[1],4.5,0,7);ctx.fill();
    ctx.strokeStyle='rgba(230,60,70,.3)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p[0],p[1],22,0,7);ctx.stroke();});
  ctx.fillStyle='rgba(230,60,70,.5)';ctx.fillRect(RX.l+4,netY-1.5,RX.r-RX.l-8,3);
  ctx.fillStyle='rgba(90,160,240,.3)';ctx.beginPath();ctx.arc(RX.cx,netY,40,dirDown?Math.PI:0,dirDown?0:Math.PI);ctx.fill();
  const ny=dirDown?netY:netY-16;
  ctx.strokeStyle='#d33';ctx.lineWidth=4;ctx.strokeRect(RX.cx-MOUTH_HALF,ny,MOUTH_HALF*2,16);
  ctx.strokeStyle='rgba(200,40,50,.45)';ctx.lineWidth=1;
  for(let i=1;i<9;i++){const xx=RX.cx-MOUTH_HALF+i*(MOUTH_HALF*2/9);ctx.beginPath();ctx.moveTo(xx,ny);ctx.lineTo(xx,ny+16);ctx.stroke();}
}

/* ============ pause menu (match only; practice keeps EXIT) ============ */
function menuEnabled(){return inMatch&&!paused&&!$('modal').classList.contains('show');}
function drawMenuBtn(){
  if(!inMatch)return;
  ctx.fillStyle='rgba(10,15,28,.8)';rr2(BTN_MENU.x+4,2,36,24,8);
  ctx.fillStyle='#cfe4ff';ctx.fillRect(BTN_MENU.x+15,8,4,12);ctx.fillRect(BTN_MENU.x+25,8,4,12);
}
async function openPause(){
  if(paused)return;
  paused=true;
  const v=await ask('PAUSED','Score stays as it is if you resume. Quitting forfeits nothing; the match just is not counted.',
    [{label:'RESUME',value:'resume'},{label:'RESTART',value:'restart',cls:'ghost'},{label:'MAIN MENU',value:'menu',cls:'red'}]);
  paused=false;
  if(v==='resume')return;
  quitMatch();
  if(v==='restart'){runMatch().catch(ignoreAbort);}
  else{show('screen-title');$('record').textContent=recordLine();checkRotate();}
}
function quitMatch(){
  matchGen++;inMatch=false;scene=null;startMusic('menu');hint('');showBtns([]);
  $('bannerEl').classList.remove('show');
  sticks.L.active=false;sticks.R.active=false;
}

/* ============ arena: arcade crowd ============ */
let crowdHype=0;
const CROWD_COLS=['#2dd4ff','#ff4457','#ffd34d','#f4f7ff','#7c5cff','#3ee08a','#ff8a3d','#2a3b61'];
function h1(i){const v=Math.sin(i*12.9898+78.233)*43758.5453;return v-Math.floor(v);}
function drawCrowd(x0,y0,w,h,rowH,seed){
  const t=Date.now(),rows=Math.max(1,Math.floor(h/rowH)),step=rowH*1.15;
  for(let r=0;r<rows;r++){
    const y=y0+r*rowH+rowH*.85;
    ctx.fillStyle=r%2?'#151d33':'#111829';ctx.fillRect(x0,y0+r*rowH,w,rowH);
    for(let k=0,x=x0+(r%2)*step*.5;x<x0+w;k++,x+=step){
      const i=seed+r*997+k, hv=h1(i);
      if(hv<.1)continue;
      // v0.18.3: calmer crowd. Slow bob, and each fan throws his arms up now and then (some one arm, some both), not all at once
      const bob=Math.max(0,Math.sin(t*.0024*(1+crowdHype*.7)+i))*rowH*(.04+.16*crowdHype);
      const yy=y-bob, hr=rowH*.3;
      ctx.fillStyle=CROWD_COLS[(hv*97|0)%CROWD_COLS.length];
      ctx.fillRect(x-hr*1.1,yy-hr*.6,hr*2.2,hr*1.6);
      ctx.fillStyle=SKINS[(hv*13|0)%3];ctx.beginPath();ctx.arc(x,yy-hr*1.2,hr*.85,0,7);ctx.fill();
      const cheer=Math.sin(t*.0013*(1+(hv*7%1)*.6)+i*2.3);
      if(crowdHype>.2&&cheer>1.05-crowdHype*.75){const up=clamp((cheer-(1.05-crowdHype*.75))*6,0,1),h2=h1(i*3.17);
        ctx.strokeStyle=SKINS[(hv*13|0)%3];ctx.lineWidth=Math.max(1,hr*.45);ctx.beginPath();
        const arm=sd=>{ctx.moveTo(x+sd*hr,yy-hr*.4);ctx.lineTo(x+sd*hr*(1+.3*up),yy-hr*(.4+2.2*up));};
        if(h2<.45)arm(h2<.22?-1:1);else{arm(-1);arm(1);}
        ctx.stroke();}
      if(h1(i*1.618+Math.floor(t/140)*7.31)>.997){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,yy-hr*1.2,hr*1.3,0,7);ctx.fill();}
    }
  }
}
