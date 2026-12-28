/* ============ drawing: big-head hockey players ============ */
/* ============ kits (v0.18.0): crew jerseys, helmets, visors ============
   Every player always wears his crew helmet (and visor if he has one), so in blue v red modes the helmet and number tell you who is who.
   Turf War: crews in real jerseys (you home, CPU away). Code of the Cup: your guys in their crews' away whites, the ladder in black, #1 in gold.
   Win the Cup and you can wear the Golds, home or away, in any mode. Crew logos never change. */
const CREW_KIT={
 'Great Lakes Freighters':{main:'#1d3c78',trim:'#ff8a3d',num:'#ffffff'},
 'Eastern Bloc':         {main:'#a3202f',trim:'#f2c03a',num:'#f2c03a'},
 'Plains Stallions':     {main:'#9a6b22',trim:'#2b2012',num:'#f6deaa'},
 'North Atlantic Gales': {main:'#0f7d86',trim:'#e8fbff',num:'#ffffff'},
 'St. Lawrence Tide':    {main:'#2a5fd0',trim:'#ffffff',num:'#ffffff'},
 'Left Coast Lackeys':   {main:'#2e7d4f',trim:'#d7e6dd',num:'#ffffff'},
 'Low Country Swamprats':{main:'#5f6b2a',trim:'#d9e08a',num:'#d9e08a'},
 'Via Ferrata':          {main:'#5b616d',trim:'#ff9a3c',num:'#ff9a3c'}};
const KIT_WHITE='#eef2f7';
function crewKit(p){return CREW_KIT[p&&p.club]||{main:'#4a5468',trim:'#cfd8e6',num:'#fff'};}
function helmOf(p){const c=crewKit(p);return {helm:c.main,helm2:c.trim,visor:p&&p.visor||null};}
function homeKit(c){return {col:c.main,dark:c.trim,stripe:c.trim,numCol:c.num,pants:c.main};}
function awayKit(c){return {col:KIT_WHITE,dark:c.main,stripe:c.main,numCol:c.main,pants:c.main};}
const KIT_BLACK={col:'#1c1f27',dark:'#4a505e',stripe:'#c9d1dd',numCol:'#ffffff',pants:'#1c1f27',helm:'#1c1f27',helm2:'#c9d1dd'};
const KIT_GOLD_HOME={col:'#f2c03a',dark:'#1a1408',stripe:'#1a1408',numCol:'#1a1408',pants:'#1a1408',helm:'#f2c03a',helm2:'#1a1408'};
const KIT_GOLD_AWAY={col:'#f6f1e2',dark:'#d9a520',stripe:'#d9a520',numCol:'#b8860b',pants:'#d9a520',helm:'#f2c03a',helm2:'#fff6d8'};
function goldsUnlocked(){try{return (career&&career.cups>0)||localStorage.getItem('go_golds')==='1';}catch(e){return false;}}
function goldPick(){try{const v=localStorage.getItem('go_gold')||'';return goldsUnlocked()?v:'';}catch(e){return '';}}
/* the kit a player wears on the ice right now. side: 'you' or 'cpu' */
function sideKit(p,side){
  const h=helmOf(p),g=side==='you'?goldPick():'',classic=typeof practice!=='undefined'&&practice||typeof tutorialOn!=='undefined'&&tutorialOn;
  if(g)return Object.assign({},g==='away'?KIT_GOLD_AWAY:KIT_GOLD_HOME,{visor:h.visor});
  if(!classic&&typeof cupMode!=='undefined'&&cupMode){
    if(side==='you')return Object.assign(awayKit(crewKit(p)),h);
    const top=teams&&teams.cpu&&teams.cpu.rank===1&&goldPick()==='';
    return Object.assign({},top?KIT_GOLD_HOME:KIT_BLACK,{visor:h.visor});
  }
  if(!classic&&typeof crewMode!=='undefined'&&crewMode)return Object.assign(side==='you'?homeKit(crewKit(p)):awayKit(crewKit(p)),h);
  return Object.assign(side==='you'?{col:C.you,dark:C.youDark}:{col:C.riv,dark:C.rivDark},h);
}
/* visor band over the eyes, drawn in head space: cx,cy centre, w,h size */
function drawVisor(c,type,cx,cy,w,h){
  if(!type)return;
  c.save();c.fillStyle=type==='dark'?'rgba(18,22,34,.88)':'rgba(185,228,255,.30)';
  c.beginPath();c.moveTo(cx-w/2,cy-h/2);c.lineTo(cx+w/2,cy-h/2);c.quadraticCurveTo(cx+w/2+1,cy+h/2,cx+w/2-2,cy+h/2);c.lineTo(cx-w/2+2,cy+h/2);c.quadraticCurveTo(cx-w/2-1,cy+h/2,cx-w/2,cy-h/2);c.closePath();c.fill();
  c.strokeStyle=type==='dark'?'rgba(120,140,170,.7)':'rgba(230,245,255,.75)';c.lineWidth=Math.max(.8,h*.12);c.stroke();
  c.fillStyle='rgba(255,255,255,'+(type==='dark'?.35:.55)+')';c.fillRect(cx-w*.32,cy-h*.28,w*.22,h*.18);
  c.restore();
}
function drawChibiSkater(x,y,o){
  if(o.p&&typeof SPR!=='undefined'){ // v0.19.0: the detailed sprite players
    ctx.save();ctx.translate(x,y);
    if(o.ring){ctx.save();ctx.globalAlpha=.85;ctx.strokeStyle=o.ring;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,2,27,10,0,0,7);ctx.stroke();ctx.globalAlpha=.18;ctx.fillStyle=o.ring;ctx.fill();ctx.restore();}
    if(o.spin)ctx.rotate(o.spin);else ctx.rotate(clamp((o.vx||0)*.0006+(o.lean||0)*.24,-.32,.32));
    SPR.drawOnIce(ctx,o.p,o,false);
    if(o.flash){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.globalAlpha=.5+.5*Math.sin(Date.now()/50);ctx.beginPath();ctx.arc(0,-34,30,0,7);ctx.stroke();ctx.globalAlpha=1;}
    if(o.fire){ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('🔥',0,-86);}
    ctx.restore();return;
  }
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(20,40,70,.2)';ctx.beginPath();ctx.ellipse(0,2,17,7,0,0,7);ctx.fill();
  // the guy you control: a ring on the ice at his skates (v0.18.2, was a dashed circle around his chest)
  if(o.ring){ctx.save();ctx.globalAlpha=.85;ctx.strokeStyle=o.ring;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,2,27,10,0,0,7);ctx.stroke();ctx.globalAlpha=.18;ctx.fillStyle=o.ring;ctx.fill();ctx.restore();}
  if(o.spin)ctx.rotate(o.spin);
  else ctx.rotate(clamp((o.vx||0)*.0006+(o.lean||0)*.24,-.32,.32)); // skate tilt plus deke lean
  const flip=o.flip||1, skin=SKINS[o.skin||0];
  const stride=Math.sin((o.ph||0)*.25)*5;
  const l1=stride,l2=-stride;
  ctx.fillStyle='#1a1a22';rr2(-11+l1*.4,-6,9,7,2);rr2(2+l2*.4,-6,9,7,2);
  ctx.strokeStyle='#cfd9e6';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(-11+l1*.4,2);ctx.lineTo(-2+l1*.4,2);ctx.moveTo(2+l2*.4,2);ctx.lineTo(11+l2*.4,2);ctx.stroke();
  ctx.fillStyle=o.pants||o.col;rr2(-9+l1*.5,-17,7,12,2);rr2(2+l2*.5,-17,7,12,2);
  ctx.fillStyle='#fff';ctx.fillRect(-9+l1*.5,-13,7,2.5);ctx.fillRect(2+l2*.5,-13,7,2.5);
  ctx.fillStyle='#141a2e';rr2(-12,-28,24,13,5);
  ctx.fillStyle=o.col;
  ctx.beginPath();ctx.moveTo(-17,-46);ctx.lineTo(17,-46);ctx.lineTo(13,-26);ctx.lineTo(-13,-26);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.arc(-15,-44,5,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(15,-44,5,0,7);ctx.fill();
  ctx.fillStyle=o.dark;ctx.fillRect(-17,-46,34,5);
  ctx.fillStyle=o.stripe||'rgba(255,255,255,.9)';ctx.fillRect(-13.5,-30,27,3);
  if(o.stick!==false){
    ctx.strokeStyle='#7a5a2b';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-14*flip,-30);ctx.lineTo(26*flip,-10);ctx.lineTo(38*flip,-2);ctx.stroke();
  }
  ctx.strokeStyle=o.col;ctx.lineWidth=5.5;
  ctx.beginPath();ctx.moveTo(-13*flip,-42);ctx.lineTo(-18*flip,-35);ctx.lineTo(-14*flip,-30);ctx.stroke();
  ctx.beginPath();ctx.moveTo(13*flip,-42);ctx.lineTo(21*flip,-30);ctx.lineTo(16*flip,-17);ctx.stroke();
  ctx.fillStyle='#7a4e22';
  ctx.beginPath();ctx.arc(-14*flip,-29,4.5,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(17*flip,-15,4.5,0,7);ctx.fill();
  const hy=-57;
  ctx.fillStyle=skin;ctx.fillRect(-3,-49,6,5);
  ctx.beginPath();ctx.arc(0,hy,12.5,0,7);ctx.fill();
  rr2(-6,hy+8,12,6,3);
  const hm=o.helm||o.dark,hm2=o.helm2||o.col;
  ctx.fillStyle=hm;ctx.beginPath();ctx.arc(0,hy-2,13,Math.PI,0);ctx.fill();
  ctx.fillRect(-13,hy-3,26,3);
  ctx.fillStyle=hm2;ctx.fillRect(-13,hy-5,26,2.5);
  if(o.view==='back'){
    ctx.fillStyle=hm;ctx.beginPath();ctx.arc(0,hy+1,12,0,Math.PI);ctx.fill();
    ctx.fillStyle=o.numCol||'#fff';ctx.font="bold 11px 'Russo One'";ctx.textAlign='center';
    ctx.fillText(o.num!=null?o.num:'',0,-32);
  }else{
    ctx.fillStyle='#17202e';
    ctx.beginPath();ctx.arc(-4.5+flip,hy,1.8,0,7);ctx.fill();
    ctx.beginPath();ctx.arc(4.5+flip,hy,1.8,0,7);ctx.fill();
    ctx.strokeStyle='#17202e';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(-7+flip,hy-4);ctx.lineTo(-2+flip,hy-5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(7+flip,hy-4);ctx.lineTo(2+flip,hy-5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-3+flip,hy+10);ctx.lineTo(3+flip,hy+10);ctx.stroke();
    if(o.fh===1){ctx.fillStyle='#3d2a16';rr2(-5+flip,hy+5.5,10,2.6,1.3);}
    if(o.fh===2){ctx.fillStyle='#3d2a16';ctx.beginPath();ctx.arc(flip,hy+8,7,0,Math.PI);ctx.fill();}
    drawVisor(ctx,o.visor,flip,hy-1,22,6.5);
  }
  if(o.flash){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.globalAlpha=.5+.5*Math.sin(Date.now()/50);ctx.beginPath();ctx.arc(0,-30,26,0,7);ctx.stroke();ctx.globalAlpha=1;
    ctx.fillStyle='#ffd34d';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText('!',0,-78);}
  if(o.fire){ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('🔥',0,-80);}
  ctx.restore();
}
function drawChibiGoalie(x,y,o){
  if(o.p&&typeof SPR!=='undefined'){ctx.save();ctx.translate(x,y);SPR.drawOnIce(ctx,o.p,o,true);ctx.restore();return;}
  // o:{col,dark,skin,num,view,flip} drawn smaller (s=.84)
  ctx.save();ctx.translate(x,y);ctx.scale(.84,.84);
  ctx.fillStyle='rgba(20,40,70,.2)';ctx.beginPath();ctx.ellipse(0,2,22,7,0,0,7);ctx.fill();
  // skates
  ctx.fillStyle='#1a1a22';rr2(-16,-6,11,7,2);rr2(5,-6,11,7,2);
  // leg pads
  ctx.fillStyle='#d9c79a';rr2(-17,-32,13,28,5);rr2(4,-32,13,28,5);
  ctx.strokeStyle='#b49b6b';ctx.lineWidth=1.5;
  ctx.strokeRect(-14,-28,7,20);ctx.strokeRect(7,-28,7,20);
  // chest
  ctx.fillStyle=o.col;rr2(-16,-50,32,20,8);
  ctx.fillStyle=o.dark;ctx.fillRect(-16,-50,32,5);
  ctx.fillStyle=o.stripe||'rgba(255,255,255,.9)';ctx.fillRect(-16,-33,32,3);
  // trapper + blocker
  ctx.fillStyle='#8a5a2b';ctx.beginPath();ctx.arc(-22,-38,7.5,0,7);ctx.fill();
  ctx.fillStyle='#cfd4de';rr2(16,-44,10,12,3);
  // goal stick
  ctx.strokeStyle='#7a5a2b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(21,-34);ctx.lineTo(24,-4);ctx.stroke();
  // big head + mask
  const hy=-62;
  if(o.braid){ctx.strokeStyle=o.braid;ctx.lineWidth=5;ctx.lineCap='round';
    [-1,1].forEach(sd=>{ctx.beginPath();ctx.moveTo(sd*9,hy+2);ctx.quadraticCurveTo(sd*15,hy+14,sd*12,hy+26);ctx.stroke();
      ctx.fillStyle='#7fb8ff';ctx.beginPath();ctx.arc(sd*12,hy+27,2.4,0,7);ctx.fill();});ctx.lineCap='butt';}
  ctx.fillStyle=SKINS[o.skin||0];ctx.beginPath();ctx.arc(0,hy,13,0,7);ctx.fill();
  if(o.view==='back'){
    ctx.fillStyle=o.helm||'#e9edf4';ctx.beginPath();ctx.arc(0,hy,13,0,7);ctx.fill();
    ctx.fillStyle=o.helm2||o.col;ctx.fillRect(-13,hy-3,26,4);
    ctx.fillStyle=o.numCol||'#fff';ctx.font="bold 11px 'Russo One'";ctx.textAlign='center';ctx.fillText(o.num!=null?o.num:'',0,-37);
  }else{
    ctx.fillStyle=o.helm||'#e9edf4';ctx.beginPath();ctx.arc(0,hy-1,13.2,Math.PI*.95,Math.PI*2.05);ctx.fill();
    ctx.fillStyle=o.helm2||o.col;ctx.fillRect(-13,hy-6,26,3);
    if(o.visor){
      // helmet and visor with a half cage under it (Frida, Johnny)
      ctx.fillStyle='#17202e';ctx.beginPath();ctx.arc(-4.5,hy,1.8,0,7);ctx.arc(4.5,hy,1.8,0,7);ctx.fill();
      drawVisor(ctx,o.visor,0,hy-.5,22,6.5);
      ctx.strokeStyle='#9aa7ba';ctx.lineWidth=1.2;
      for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*5,hy+3);ctx.lineTo(i*5,hy+9);ctx.stroke();}
      ctx.beginPath();ctx.moveTo(-8,hy+5.5);ctx.lineTo(8,hy+5.5);ctx.stroke();
    }else{
    ctx.strokeStyle='#9aa7ba';ctx.lineWidth=1.2;
    for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*5,hy-1);ctx.lineTo(i*5,hy+8);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(-8,hy+3);ctx.lineTo(8,hy+3);ctx.stroke();}
  }
  ctx.restore();
}
function spray(parts,x,y,col,n){for(let i=0;i<(n||14);i++)parts.push({x,y,vx:(rnd()*2-1)*3.4,vy:(rnd()*2-1)*3.4,life:420+rnd()*280,c:col||'#fff',r:2+rnd()*3});}
function stepParts(parts,dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt/16;p.y+=p.vy*dt/16;p.life-=dt;if(p.life<=0)parts.splice(i,1);}}
function drawParts(parts){parts.forEach(p=>{ctx.globalAlpha=clamp(p.life/400,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();});ctx.globalAlpha=1;}
function floatAdd(st,x,y,txt,col){st.floats.push({x,y,txt,col:col||'#fff',life:950});}
function drawFloats(st,dt){
  for(let i=st.floats.length-1;i>=0;i--){const f=st.floats[i];f.life-=dt;f.y-=dt*.03;
    if(f.life<=0){st.floats.splice(i,1);continue;}
    ctx.globalAlpha=clamp(f.life/500,0,1);ctx.fillStyle=f.col;ctx.font="bold 15px 'Russo One',system-ui";ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.strokeText(f.txt,f.x,f.y);ctx.fillText(f.txt,f.x,f.y);}
  ctx.globalAlpha=1;
}
function bigAdd(st,txt,col,ms){st.big={txt,col:col||'#ffd34d',life:ms||1100,max:ms||1100};}
function drawBig(st,dt){
  if(!st.big)return;
  st.big.life-=dt;
  if(st.big.life<=0){st.big=null;return;}
  const k=clamp(1-(st.big.life/(st.big.max||1100)),0,1);
  const sc=k<.15?(.6+k/.15*.5):1.1;
  ctx.save();ctx.translate(W/2,H/2-40);ctx.scale(sc,sc);ctx.transform(1,0,-.12,1,0,0);
  ctx.globalAlpha=clamp(st.big.life/400,0,1);
  ctx.font="38px 'Russo One'";ctx.textAlign='center';
  ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=6;ctx.strokeText(st.big.txt,0,0);
  ctx.fillStyle=st.big.col;ctx.fillText(st.big.txt,0,0);
  ctx.restore();ctx.globalAlpha=1;
}
function drawWell(base,s,label,col){
  ctx.strokeStyle='rgba(141,163,199,.4)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(base.x,base.y,base.r,0,7);ctx.stroke();
  ctx.fillStyle='rgba(19,28,49,.32)';ctx.beginPath();ctx.arc(base.x,base.y,base.r,0,7);ctx.fill();
  ctx.fillStyle=s.active?col:'rgba(141,163,199,.5)';
  ctx.beginPath();ctx.arc(base.x+(s.dx||0),base.y+(s.dy||0),17,0,7);ctx.fill();
  ctx.fillStyle='rgba(141,163,199,.8)';ctx.font="11px 'Russo One'";ctx.textAlign='center';
  ctx.fillText(label,base.x,base.y+base.r+18);
}
function drawPanelBtn(b,label,col,flash){
  ctx.fillStyle=flash>0?col:'rgba(19,28,49,.55)';
  rr2(b.x,b.y,b.w,b.h,14);
  ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.beginPath();
  ctx.moveTo(b.x+14,b.y);ctx.arcTo(b.x+b.w,b.y,b.x+b.w,b.y+b.h,14);ctx.arcTo(b.x+b.w,b.y+b.h,b.x,b.y+b.h,14);ctx.arcTo(b.x,b.y+b.h,b.x,b.y,14);ctx.arcTo(b.x,b.y,b.x+b.w,b.y,14);ctx.closePath();ctx.stroke();
  ctx.fillStyle=flash>0?'#04121c':col;ctx.font=(arguments.length>4&&arguments[4]?arguments[4]:18)+"px 'Russo One'";ctx.textAlign='center';
  ctx.fillText(label,b.x+b.w/2,b.y+b.h/2+6);
}

/* ============ game state / HUD ============ */
let teams={you:{},cpu:{}};
let score={you:0,cpu:0},challenges={you:1,cpu:1},onFire={you:0,cpu:0},roundNum=1;
let matchNote='',otMode=false,thirdMan={you:1,cpu:1};
function drawHUD(){
  ctx.save();if(inMatch)ctx.translate(40,0);drawHUDInner();ctx.restore();
}
function drawHUDInner(){
  ctx.fillStyle='rgba(10,15,28,.8)';rr2(12,2,370,24,8);
  if(practice){ctx.fillStyle=C.gold;ctx.font="13px 'Russo One'";ctx.textAlign='left';ctx.fillText(tutorialOn?'TUTORIAL':'PRACTICE RINK',22,19);return;}
  ctx.font="13px 'Russo One'";
  ctx.textAlign='left';ctx.fillStyle=C.you;
  ctx.fillText('YOU'+(challenges.you>0?' '+'🥊'.repeat(challenges.you):'')+(onFire.you?'🔥':''),20,19);
  ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(score.you+' : '+score.cpu,172,19);
  ctx.textAlign='right';ctx.fillStyle=C.riv;
  ctx.fillText((onFire.cpu?'🔥':'')+(challenges.cpu>0?'🥊'.repeat(challenges.cpu)+' ':'')+'RIV',300,19);
  ctx.fillStyle='#8da3c7';ctx.font="9px 'Russo One'";
  ctx.fillText(otMode?'OVERTIME':('R'+roundNum+' · 5 BY 2'),374,18);
}
function drawClock(msLeft){
  const f=clamp(msLeft/12000,0,1),ox=inMatch?40:0;
  ctx.fillStyle='#223457';rr2(20+ox,32,150,6,3);
  ctx.fillStyle=f>.3?'#ffd34d':'#ff4457';rr2(20+ox,32,150*f,6,3);
}


/* ============ portraits: detailed headshots for the squad thumbnails ============ */
/* head center (cx,cy), head radius 22*k. Skaters wear a helmet; goalies have the mask pushed up so you see the face. */
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;
  r=clamp(Math.round(r*f),0,255);g=clamp(Math.round(g*f),0,255);b=clamp(Math.round(b*f),0,255);return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);}
function drawPortrait(cx,cy,p,col,dark,k,c){return drawPortraitOn(c||ctx,cx,cy,p,col,dark,k);}
/* col can be a kit object (sideKit / homeKit): then dark is ignored and helmet, stripe and number come from the kit */
/* draws on any 2D context (the roster cards render their headshots on their own small canvases) */
function drawPortraitOn(ctx,cx,cy,p,col,dark,k){
  if(typeof SPR!=='undefined'){const kit=Object.assign(helmOf(p),typeof col==='object'&&col?col:{col,dark:dark||shade(col,.7)});
    try{SPR.portrait(ctx,cx,cy,p,k,kit,!!drawPortraitOn.noNum);return;}catch(e){console.warn(e);}}
  const KT=Object.assign(helmOf(p),typeof col==='object'&&col?col:{col,dark});col=KT.col;dark=KT.dark;
  const rr2=(x,y,w,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fill();};
  const F=p.face||{eyes:'wide',brow:'flat',mouth:'flat',hair:'#2a1a10',extra:[]}, X=F.extra||[], has=e=>X.includes(e);
  let skin=SKINS[p.skin||0];if(has('pale'))skin=shade(skin,1.08);
  const R=22;
  ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);
  // shoulders + jersey
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-40,48);ctx.quadraticCurveTo(-38,22,-14,18);ctx.lineTo(14,18);ctx.quadraticCurveTo(38,22,40,48);ctx.closePath();ctx.fill();
  ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(-14,18);ctx.lineTo(0,30);ctx.lineTo(14,18);ctx.closePath();ctx.fill();
  ctx.fillStyle=KT.stripe||'rgba(255,255,255,.85)';ctx.fillRect(-36,38,72,3);
  if(!drawPortraitOn.noNum){ctx.fillStyle=KT.numCol||'#fff';ctx.font="bold 10px 'Russo One'";ctx.textAlign='center';ctx.fillText(p.num,-25,28);}
  // braids behind
  if(has('braids')){ctx.strokeStyle=F.hair;ctx.lineWidth=7;ctx.lineCap='round';
    [-1,1].forEach(sd=>{ctx.beginPath();ctx.moveTo(sd*16,-2);ctx.quadraticCurveTo(sd*25,16,sd*20,36);ctx.stroke();
      ctx.strokeStyle='rgba(120,150,200,.5)';ctx.lineWidth=1.2;for(let i=0;i<4;i++){const y=6+i*7;ctx.beginPath();ctx.moveTo(sd*(19+i*.8)-3,y);ctx.lineTo(sd*(19+i*.8)+3,y+3);ctx.stroke();}
      ctx.strokeStyle=F.hair;ctx.lineWidth=7;ctx.fillStyle='#7fb8ff';ctx.beginPath();ctx.arc(sd*20,38,3,0,7);ctx.fill();});ctx.lineCap='butt';}
  // neck
  ctx.fillStyle=shade(skin,.86);ctx.fillRect(-7,12,14,10);
  // ears
  ctx.fillStyle=shade(skin,.92);ctx.beginPath();ctx.arc(-R,2,5,0,7);ctx.arc(R,2,5,0,7);ctx.fill();
  // head + jaw shadow
  ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(0,0,R,R*1.05,0,0,7);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.08)';ctx.beginPath();ctx.ellipse(0,8,R*.9,R*.6,0,0,Math.PI);ctx.fill();
  if(has('pale')){ctx.fillStyle='rgba(180,200,220,.18)';ctx.beginPath();ctx.ellipse(0,0,R,R*1.05,0,0,7);ctx.fill();}
  // hair at the temples (under the helmet)
  if(!has('bald')&&!has('braids')){ctx.fillStyle=F.hair;[-1,1].forEach(sd=>{ctx.beginPath();ctx.moveTo(sd*R*.98,-8);ctx.lineTo(sd*R*1.05,4);ctx.lineTo(sd*R*.8,-2);ctx.closePath();ctx.fill();});}
  // facial hair under features
  if(p.fh===2){ctx.fillStyle=F.hair;ctx.beginPath();ctx.moveTo(-R*.95,0);ctx.quadraticCurveTo(-R*.9,R*1.15,0,R*1.18);ctx.quadraticCurveTo(R*.9,R*1.15,R*.95,0);ctx.lineTo(R*.7,4);ctx.quadraticCurveTo(0,R*.5,-R*.7,4);ctx.closePath();ctx.fill();}
  if(has('stubble')){ctx.fillStyle='rgba(120,60,30,.45)';for(let i=0;i<26;i++){const a=Math.PI*(.12+.76*h1(i*3.1+p.num)),r=R*(.62+.32*h1(i*7.7));ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r+2,1.4,1.4);}}
  if(has('freckles')){ctx.fillStyle='rgba(150,80,40,.55)';[[-11,5],[-8,8],[-13,9],[10,5],[13,8],[8,8],[-5,6],[5,6]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,1.1,0,7);ctx.fill();});}
  if(has('warpaint')){ctx.fillStyle='rgba(90,170,255,.8)';ctx.fillRect(-R*.9,1,R*.55,3);ctx.fillRect(R*.35,1,R*.55,3);}
  if(has('eyeblack')){ctx.fillStyle='#111';rr2(-14,4,9,3.5,1.5);rr2(5,4,9,3.5,1.5);}
  if(has('darkcircles')){ctx.fillStyle='rgba(80,60,110,.35)';ctx.beginPath();ctx.ellipse(-8,3,6,3,0,0,7);ctx.ellipse(8,3,6,3,0,0,7);ctx.fill();}
  if(has('blackeye')){ctx.fillStyle='rgba(90,40,120,.55)';ctx.beginPath();ctx.ellipse(8,-1,8,6.5,0,0,7);ctx.fill();}
  // eyes
  const ink='#17202e',iris=has('warpaint')?'#6ec8ff':(p.skin===0?'#4f7fb5':'#4a3020');
  const eye=(x,style)=>{
    if(style==='closed'){ctx.strokeStyle=ink;ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x,-1,4,Math.PI*.15,Math.PI*.85);ctx.stroke();return;}
    if(style==='winkL'){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-4,-1);ctx.quadraticCurveTo(x,2,x+4,-1);ctx.stroke();return;}
    const h=style==='narrow'?2.4:style==='lidded'?2.8:style==='small'?2.6:style==='intense'?4.4:4;
    const w=style==='small'?3.2:5;
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,-1,w,h,0,0,7);ctx.fill();
    const pr=style==='intense'?1.4:Math.min(2.4,h*.75);
    ctx.fillStyle=iris;ctx.beginPath();ctx.arc(x+.6,-1,Math.min(h,3),0,7);ctx.fill();
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x+.6,-1,pr*.7,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+1.6,-2.2,.8,0,7);ctx.fill();
    if(style==='lidded'){ctx.fillStyle=skin;ctx.fillRect(x-w-1,-1-h-1,w*2+2,h+.6);ctx.strokeStyle=ink;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x-w,-1.4);ctx.lineTo(x+w,-1.4);ctx.stroke();}
    if(has('lashes')){ctx.strokeStyle=ink;ctx.lineWidth=1.1;[-1,0,1].forEach(i=>{ctx.beginPath();ctx.moveTo(x+i*2.6+(x<0?-1.5:1.5),-1-h+.3);ctx.lineTo(x+i*3.2+(x<0?-2.6:2.6),-1-h-2.2);ctx.stroke();});}
  };
  const es=F.eyes==='icy'?'narrow':F.eyes;
  eye(-8,es==='wink'?'winkL':es);eye(8,es==='wink'?'wide':es);
  // brows
  ctx.strokeStyle=has('braids')?shade(F.hair,.75):F.hair;ctx.lineCap='round';
  const bw=F.brow==='uni'?3.6:3;ctx.lineWidth=bw;
  const brow=(sd)=>{const x=sd*8;ctx.beginPath();
    if(F.brow==='angry'){ctx.beginPath();ctx.moveTo(sd*13,-10.5);ctx.lineTo(sd*3,-7);}
    else if(F.brow==='raised'){ctx.moveTo(x-5,-10);ctx.quadraticCurveTo(x,-14,x+5,-10);}
    else if(F.brow==='one'){if(sd>0){ctx.moveTo(x-5,-11);ctx.quadraticCurveTo(x,-15,x+5,-11);}else{ctx.moveTo(x-5,-8.5);ctx.lineTo(x+5,-8.5);}}
    else if(F.brow==='wing'){ctx.moveTo(sd*3,-8);ctx.quadraticCurveTo(sd*10,-9,sd*15,-15);}
    else{ctx.moveTo(x-5,-8.5);ctx.lineTo(x+5,-8.5);}
    ctx.stroke();};
  brow(-1);brow(1);
  if(F.brow==='uni'){ctx.beginPath();ctx.moveTo(-3,-8.5);ctx.lineTo(3,-8.5);ctx.stroke();}
  ctx.lineCap='butt';
  // nose
  ctx.strokeStyle=shade(skin,.7);ctx.lineWidth=1.6;
  if(F.nose==='beak'){ctx.fillStyle=shade(skin,.9);ctx.beginPath();ctx.moveTo(-2,1);ctx.quadraticCurveTo(9,5,1,10);ctx.closePath();ctx.fill();ctx.stroke();}
  else{ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(-3.5,6,-1,7.5);ctx.lineTo(2,7.5);ctx.stroke();}
  if(has('bandage')){ctx.fillStyle='#f3e6c8';ctx.save();ctx.rotate(.5);ctx.fillRect(-6,2,12,3.5);ctx.restore();ctx.save();ctx.rotate(-.5);ctx.fillRect(-6,2,12,3.5);ctx.restore();}
  // stache (over lip)
  if(p.fh===1){ctx.fillStyle=F.hair;ctx.beginPath();ctx.moveTo(-9,11.5);ctx.quadraticCurveTo(0,7,9,11.5);ctx.quadraticCurveTo(5,10,0,11);ctx.quadraticCurveTo(-5,10,-9,11.5);ctx.fill();ctx.fillRect(-6,9.5,12,2.4);}
  // mouth
  const my=14;ctx.strokeStyle='#3a1a1a';ctx.lineWidth=1.8;
  if(F.mouth==='grin'||F.mouth==='gap'){ctx.fillStyle='#3a1a1a';ctx.beginPath();ctx.moveTo(-8,my-1);ctx.quadraticCurveTo(0,my+8,8,my-1);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';ctx.fillRect(-6,my-.5,12,2.6);if(F.mouth==='gap'){ctx.fillStyle='#3a1a1a';ctx.fillRect(-1,my-.5,2,2.8);}}
  else if(F.mouth==='snarl'){ctx.fillStyle='#3a1a1a';rr2(-8,my-2,16,6,2);ctx.fillStyle='#fff';ctx.fillRect(-7,my-1.5,14,2);ctx.fillRect(-7,my+1.6,14,1.6);
    ctx.strokeStyle='#17202e';ctx.lineWidth=.8;for(let i=-5;i<=5;i+=2.5){ctx.beginPath();ctx.moveTo(i,my-1.5);ctx.lineTo(i,my+3.2);ctx.stroke();}}
  else if(F.mouth==='smirk'){ctx.beginPath();ctx.moveTo(-6,my+1);ctx.quadraticCurveTo(2,my+2.5,8,my-2);ctx.stroke();}
  else if(F.mouth==='serene'){ctx.beginPath();ctx.moveTo(-6,my);ctx.quadraticCurveTo(0,my+4,6,my);ctx.stroke();}
  else{ctx.beginPath();ctx.moveTo(-6,my+1);ctx.lineTo(6,my+1);ctx.stroke();}
  if(has('toothpick')){ctx.strokeStyle='#d7b77a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(5,my+1);ctx.lineTo(15,my-3);ctx.stroke();}
  if(has('gum')){ctx.fillStyle='rgba(255,140,190,.9)';ctx.beginPath();ctx.arc(9,my+1,4,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.arc(10,my,1.2,0,7);ctx.fill();}
  if(has('scar')){ctx.strokeStyle='#b0574e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-14,-13);ctx.lineTo(-9,-3);ctx.stroke();
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-14+i*1.8,-10+i*3);ctx.lineTo(-10.5+i*1.8,-11+i*3);ctx.stroke();}}
  // headgear
  if(p.role==='gol'&&!KT.visor){
    // mask pushed up on the forehead
    ctx.fillStyle=KT.helm||'#eef2f8';ctx.beginPath();ctx.ellipse(0,-17,R*1.02,11,0,Math.PI,0);ctx.lineTo(R*1.02,-15);ctx.quadraticCurveTo(0,-9,-R*1.02,-15);ctx.closePath();ctx.fill();
    ctx.fillStyle=KT.helm2||col;ctx.fillRect(-R*.95,-22,R*1.9,3);
    ctx.strokeStyle='#9aa7ba';ctx.lineWidth=1.5;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*5,-14);ctx.lineTo(i*5.4,-25);ctx.stroke();}
    if(has('braids')){ctx.fillStyle=F.hair;[-1,1].forEach(sd=>{ctx.beginPath();ctx.moveTo(sd*R*.98,-14);ctx.quadraticCurveTo(sd*R*1.1,-4,sd*R*.85,0);ctx.lineTo(sd*R*.7,-12);ctx.closePath();ctx.fill();});}
  }else{
    if(has('bald')){ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.ellipse(-6,-16,6,3,-.4,0,7);ctx.fill();}
    ctx.fillStyle=KT.helm||dark;ctx.beginPath();ctx.arc(0,-6,R*1.06,Math.PI*1.02,Math.PI*1.98);ctx.closePath();ctx.fill();
    ctx.fillRect(-R*1.06,-9,R*2.12,4);
    ctx.fillStyle=KT.helm2||col;ctx.fillRect(-R*1.04,-12,R*2.08,3);
    ctx.fillStyle='rgba(255,255,255,.2)';ctx.beginPath();ctx.ellipse(-8,-21,7,3,-.3,0,7);ctx.fill();
    if(p.role==='gol'&&has('braids')){ctx.fillStyle=F.hair;[-1,1].forEach(sd=>{ctx.beginPath();ctx.moveTo(sd*R*.98,-8);ctx.quadraticCurveTo(sd*R*1.1,0,sd*R*.85,4);ctx.lineTo(sd*R*.7,-6);ctx.closePath();ctx.fill();});}
    drawVisor(ctx,KT.visor,0,-1,R*1.75,9);
  }
  ctx.restore();
}
