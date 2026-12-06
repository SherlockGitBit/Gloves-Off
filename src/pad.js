/* ============ controller (Gamepad API, standard layout: Xbox / PlayStation / most Bluetooth pads) ============ */
/* buttons by position: A/Cross 0, B/Circle 1, X/Square 2, Y/Triangle 3, Back/Share 8, Start/Options 9, d-pad 12-15
   RUSH:  left stick skates, right stick dekes (side to side), FLICK right stick to shoot or body check,
          X/Square poke, B/Circle switch goon/goalie, Start pause, Back/Share exits practice
   FIGHT: left stick moves, A/Cross punch, X/Square dodge, Y/Triangle parry (jersey over the head)
   MENUS: d-pad or left stick moves the gold cursor, A selects, B goes back, Y opens a player's full card,
          X random squad, Start drops the puck. Coin toss: A flips. Pregame: A start, Y rules, B main menu. */
const PB={A:0,B:1,X:2,Y:3,BACK:8,START:9,UP:12,DOWN:13,LEFT:14,RIGHT:15};
let padOn=false,padFocus=null,padNavT=0,padNavDir=null,padWasModal=false,padTrig=0;
/* hit stick on a controller: a push alone never hits. Pull the right stick ALL the way back (it shows LOADED),
   then snap it through to the other side inside a quarter second. The snap direction is the hit direction. */
const padHit={load:null,loadT:0,armed:true,neutralT:0};
const padPrev=[];
const padR={samples:[]};
const padShot={hist:[],armed:true,fired:false,loadT:0}; // controller wrist shot (see padGameplay)
function padGet(){const ps=navigator.getGamepads?navigator.getGamepads():[];for(const p of ps||[])if(p&&p.connected)return p;return null;}
window.addEventListener('gamepadconnected',()=>{padOn=true;});
/* rumble on big hits (Chrome/Edge; Safari ignores it) */
function padRumble(ms,strong){try{const gp=padGet();if(gp&&gp.vibrationActuator)gp.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:strong*.6});}catch(e){}}
function padLabel(txt,btn){return padOn?txt+' ['+btn+']':txt;}

function padReleaseSticks(){
  if(sticks.L.id==='pad'){sticks.L.active=false;sticks.L.id=null;sticks.L.dx=0;sticks.L.dy=0;}
  if(sticks.R.id==='padR'){sticks.R.active=false;sticks.R.id=null;sticks.R.dx=0;sticks.R.dy=0;}
}
function padGameplay(gp,down,lx,ly,rx,ry){
  const s=scene;
  if(down(PB.START)&&menuEnabled()){padReleaseSticks();openPause();return;}
  if(down(PB.BACK)&&practice){practiceExit=true;}
  padTrig=Math.max(gp.buttons[6]?gp.buttons[6].value:0,gp.buttons[7]?gp.buttons[7].value:0);
  // left stick (or d-pad) = left thumb
  let mx=lx,my=ly;
  if(!mx&&!my){const b=i=>gp.buttons[i]&&gp.buttons[i].pressed;mx=(b(PB.RIGHT)?1:0)-(b(PB.LEFT)?1:0);my=(b(PB.DOWN)?1:0)-(b(PB.UP)?1:0);}
  const L=sticks.L;
  if(mx||my){if(!L.active){L.active=true;L.id='pad';}if(L.id==='pad'){L.dx=clamp(mx*60,-60,60);L.dy=clamp(my*60,-60,60);}}
  else if(L.id==='pad'){L.active=false;L.id=null;L.dx=0;L.dy=0;}
  // right stick = right thumb: holding wiggles dekes, a quick flick shoots / body checks
  const R=sticks.R, B=(s&&s.rBase&&s.rBase())||STICK_R, m=Math.hypot(rx,ry);
  if(s&&s.onPoke&&s.hitStickMode&&s.hitStickMode()){
    // defense: pull back, snap through
    const now=Date.now(),ang=Math.atan2(ry,rx);
    if(R.id==='padR'||!R.active){R.active=m>.3;R.id=m>.3?'padR':null;R.dx=rx*70;R.dy=ry*70;}
    if(m<.25){if(!padHit.neutralT)padHit.neutralT=now;if(now-padHit.neutralT>300)padHit.load=null;padHit.armed=true;}
    else padHit.neutralT=0;
    if(m>=.85&&padHit.armed){
      if(padHit.load==null){padHit.load=ang;padHit.loadT=now;}
      else if(Math.abs(angDiff(ang,padHit.load))>2.1){
        if(now-padHit.loadT<260){s.onFlick(Math.cos(ang)*900,Math.sin(ang)*900,900);padHit.armed=false;}
        padHit.load=null;
      }else{padHit.load=ang;padHit.loadT=now;}
    }
    return padButtons(gp,down,s);
  }
  // offense wrist shot: snap the right stick UP from wherever it is (center or held out on a deke).
  // Fires the moment it reaches the top, no need to let go. Aim = how far left/right you push it at the top.
  if(s&&s.rBase&&s.rBase()===STICK_R){
    const now=Date.now();
    padShot.hist.push({rx,ry,t:now});
    while(padShot.hist.length&&now-padShot.hist[0].t>240)padShot.hist.shift();
    const slap=s.slapMode&&s.slapMode();
    // goon rounds: pull the stick all the way DOWN to wind up (LOADED), then snap UP inside 380ms for a slapper
    if(slap&&ry>.85)padShot.loadT=now;
    if(ry>-.3)padShot.armed=true;
    if(padShot.armed&&ry<-.72){
      const loaded=slap&&padShot.loadT&&now-padShot.loadT<380;
      const from=loaded?{t:padShot.loadT}:padShot.hist.find(q=>q.ry>-.25);
      if(from){
        const dtm=Math.max(30,now-from.t);
        const sp=clamp(900*160/dtm,760,1125);
        padShot.armed=false;padShot.fired=true;padShot.loadT=0;
        if(s.onFlick)s.onFlick(rx*900,Math.min(ry,-.72)*900,sp,slap?(loaded?'slap':'weak'):undefined);
      }
    }
  }
  if(m>.3&&(!R.active||R.id==='padR')){
    const x=B.x+rx*70,y=B.y+ry*70;
    if(!R.active){R.active=true;R.id='padR';R.dx=rx*70;R.dy=ry*70;R.samples=[{x:B.x,y:B.y,t:Date.now()-16}];R.lastSign=0;padR.samples=[{x:B.x,y:B.y,t:Date.now()-16}];}
    stickMove('padR',x,y);
    padR.samples.push({x,y,t:Date.now()});
    while(padR.samples.length>2&&Date.now()-padR.samples[0].t>220)padR.samples.shift();
  }else if(m<.22&&R.id==='padR'){
    // velocity from the first sample to the farthest point of the push (ignores the spring back to center)
    const S=padR.samples;let pk=S.length-1,best=-1;
    S.forEach((q,i)=>{const d=Math.hypot(q.x-B.x,q.y-B.y);if(d>=best-1){best=d;pk=i;}});
    const a=S[0],b=S[pk];
    if(padShot.fired){padShot.fired=false;}
    else if(a&&b&&best>42){
      const dtm=Math.max(16,b.t-a.t),vx=(b.x-a.x)/dtm*1000,vy=(b.y-a.y)/dtm*1000,sp=Math.hypot(vx,vy);
      if(sp>520&&s&&s.onFlick)s.onFlick(vx,vy,sp,s.slapMode&&s.slapMode()?'weak':undefined);
    }
    R.active=false;R.id=null;R.dx=0;R.dy=0;padR.samples=[];
  }
  padButtons(gp,down,s);
}
function padButtons(gp,down,s){
  if(!s)return;
  // face buttons
  if(s.onParry){ // fight: go through the panel buttons so they flash
    const list=s.buttons&&s.buttons();
    if(list){if(down(PB.X))list[0].cb();if(down(PB.Y))list[1].cb();if(down(PB.A))list[2].cb();}
    return;
  }
  if(s.onPoke||s.onSwitch){if(down(PB.X)&&s.onPoke)s.onPoke();if(down(PB.B)&&s.onSwitch)s.onSwitch();if((down(PB.Y)||down(5))&&s.onGlove)s.onGlove();return;}
  if(down(PB.A)){if(s.onA)s.onA();else if(s.onTouch)s.onTouch('M',W/2,H/2);}
  if(down(PB.B)&&s.onB)s.onB();
  if(down(PB.Y)&&s.onY)s.onY();
}

/* ---- menu cursor: spatial navigation over whatever is on screen ---- */
function padFocusables(){
  let root;
  if($('modal').classList.contains('show'))root=$('mBtns');
  else root=document.querySelector('.screen.active');
  if(!root||root.id==='screen-match')return [];
  return [...root.querySelectorAll('button,.card')].filter(el=>!el.disabled&&el.offsetParent!==null);
}
function padSetFocus(el){
  if(padFocus)padFocus.classList.remove('padfocus');
  padFocus=el;
  if(el){el.classList.add('padfocus');try{el.scrollIntoView({block:'nearest',inline:'nearest'});}catch(e){}}
}
function padMove(dir){
  const list=padFocusables();if(!list.length)return;
  if(!padFocus||!list.includes(padFocus)){padSetFocus(list[0]);return;}
  const r0=padFocus.getBoundingClientRect(),cx=r0.left+r0.width/2,cy=r0.top+r0.height/2;
  let best=null,bs=1e9;
  list.forEach(el=>{
    if(el===padFocus)return;
    const r=el.getBoundingClientRect(),dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy;
    const main=dir==='right'?dx:dir==='left'?-dx:dir==='down'?dy:-dy, side=(dir==='left'||dir==='right')?Math.abs(dy):Math.abs(dx);
    if(main<=4)return;
    const sc=main+side*2.2;if(sc<bs){bs=sc;best=el;}
  });
  if(best)padSetFocus(best);
}
function padCardPlayer(el){let found=null;cardEls.forEach((d,p)=>{if(d===el)found=p;});return found;}
function padMenus(gp,down,lx,ly){
  const modal=$('modal').classList.contains('show');
  if(modal!==padWasModal){padWasModal=modal;padSetFocus(null);}
  const list=padFocusables();
  if(list.length&&(!padFocus||!list.includes(padFocus)))padSetFocus(modal?list[0]:list.find(el=>el.classList.contains('btn')&&!el.classList.contains('ghost'))||list[0]);
  // direction with key repeat
  const b=i=>gp.buttons[i]&&gp.buttons[i].pressed;
  const dir=b(PB.UP)||ly<-.55?'up':b(PB.DOWN)||ly>.55?'down':b(PB.LEFT)||lx<-.55?'left':b(PB.RIGHT)||lx>.55?'right':null;
  const now=Date.now();
  if(dir&&(dir!==padNavDir||now>padNavT)){padMove(dir);padNavT=now+(dir!==padNavDir?320:140);}
  padNavDir=dir;
  if(down(PB.A)&&padFocus){ensureAC();padFocus.click();return;}
  const screen=document.querySelector('.screen.active');
  if(modal){if(down(PB.B)){const bs=$('mBtns').querySelectorAll('button');if($('modal').onclick)$('modal').click();else if(bs.length>1)bs[bs.length-1].click();}return;}
  if(!screen)return;
  if(screen.id==='screen-roster'){
    if(down(PB.Y)&&padFocus&&padFocus.classList.contains('card')){const p=padCardPlayer(padFocus);if(p)openCard(p);}
    if(down(PB.X))$('randBtn').click();
    if(down(PB.START)&&!$('startBtn').disabled)$('startBtn').click();
    if(down(PB.B)){show('screen-title');checkRotate();}
  }else if(screen.id==='screen-result'){
    if(down(PB.B))$('newBtn').click();
  }
}
function pollPad(){
  const gp=padGet();
  if(!gp){if(padOn){padOn=false;padReleaseSticks();padSetFocus(null);}return;}
  padOn=true;
  const pressed=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
  const down=i=>pressed(i)&&!padPrev[i];
  const dz=v=>Math.abs(v||0)<.18?0:v;
  const lx=dz(gp.axes[0]),ly=dz(gp.axes[1]),rx=dz(gp.axes[2]),ry=dz(gp.axes[3]);
  try{
    const modal=$('modal').classList.contains('show');
    if(!modal&&$('screen-match').classList.contains('active')){if(padFocus)padSetFocus(null);padWasModal=false;if(!paused)padGameplay(gp,down,lx,ly,rx,ry);}
    else{padReleaseSticks();if(gp.buttons.some((x,i)=>x.pressed&&!padPrev[i]))ensureAC();padMenus(gp,down,lx,ly);}
  }finally{for(let i=0;i<gp.buttons.length;i++)padPrev[i]=pressed(i);}
}
