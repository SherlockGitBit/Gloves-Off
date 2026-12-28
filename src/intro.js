/* ============ MATCH INTRO: jumbotron coin toss ============ */
/* camera starts on the hanging scoreboard, follows the coin down to center ice behind your Finisher.
   Tap the coin. COMET (flying flaming puck) = you shoot first. MASK (goalie mask over crossed sticks) = you defend first.
   Internally the faces are still called 'fire' and 'skull'. */
const IN_ICE=500, IN_CAM_END=380, IN_DOT=650, COIN_R=30, IN_HOVER=IN_DOT-COIN_R-2;
function drawComet(r,t){
  // puck flying up and to the right, fire tail streaming back down-left
  ctx.save();ctx.rotate(-.62);
  const flick=Math.sin(t*.03)*r*.03;
  [['#ff4d1f',1,.3],['#ffb020',.72,.22],['#fff1a0',.42,.14]].forEach(([c,k,w])=>{
    ctx.fillStyle=c;ctx.beginPath();
    ctx.moveTo(r*.12,-r*w);
    ctx.quadraticCurveTo(-r*.5*k,-r*w*.9+flick,-r*1.05*k,flick*2);
    ctx.quadraticCurveTo(-r*.5*k,r*w*.9-flick,r*.12,r*w);
    ctx.closePath();ctx.fill();
  });
  // speed streaks
  ctx.strokeStyle='rgba(255,240,200,.7)';ctx.lineWidth=1.6;
  [[-.42,-.36],[-.62,.02],[-.48,.38]].forEach(([x,y],i)=>{const o=((t*.004+i*.33)%1)*r*.2;ctx.beginPath();ctx.moveTo(r*x-o,r*y);ctx.lineTo(r*(x-.3)-o,r*y);ctx.stroke();});
  // the puck, seen a little from the side
  ctx.fillStyle='#0a0a0a';rr2(r*.06,-r*.2,r*.3,r*.4,4);
  ctx.fillStyle='#1d1d22';ctx.beginPath();ctx.ellipse(r*.36,0,r*.09,r*.2,0,0,7);ctx.fill();
  ctx.fillStyle='#ff8a3d';ctx.fillRect(r*.06,-r*.2,r*.3,2);
  ctx.restore();
}
function drawMask(r){
  // two goalie sticks crossed behind
  [-1,1].forEach(sd=>{
    ctx.save();ctx.rotate(sd*.72);
    ctx.fillStyle='#d9b27a';ctx.fillRect(-r*.045,-r*.72,r*.09,r*1.05);     // shaft
    ctx.fillStyle='#e9e4d6';ctx.fillRect(-r*.08,-r*.02,r*.16,r*.34);       // wide paddle
    ctx.fillStyle='#1b2a4d';ctx.fillRect(-r*.08,r*.1,r*.16,r*.05);
    ctx.fillStyle='#e9e4d6';rr2(sd>0?-r*.34:-r*.02,r*.26,r*.36,r*.09,3);                // blade, pointing out
    ctx.fillStyle='#111';ctx.fillRect(-r*.045,-r*.72,r*.09,r*.12);           // knob tape
    ctx.restore();
  });
  // mask shell
  ctx.fillStyle='#f4f6fb';
  ctx.beginPath();ctx.moveTo(-r*.34,-r*.18);
  ctx.quadraticCurveTo(-r*.36,-r*.52,0,-r*.54);ctx.quadraticCurveTo(r*.36,-r*.52,r*.34,-r*.18);
  ctx.quadraticCurveTo(r*.34,r*.3,0,r*.46);ctx.quadraticCurveTo(-r*.34,r*.3,-r*.34,-r*.18);ctx.fill();
  // painted stripe
  ctx.fillStyle='#d8262e';ctx.beginPath();ctx.moveTo(-r*.06,-r*.53);ctx.lineTo(r*.06,-r*.53);ctx.lineTo(r*.05,-r*.24);ctx.lineTo(-r*.05,-r*.24);ctx.closePath();ctx.fill();
  // eye openings and the cage
  ctx.fillStyle='#0f1a33';
  rr2(-r*.25,-r*.2,r*.5,r*.5,8);
  ctx.strokeStyle='#c7d2e2';ctx.lineWidth=2.2;
  [-r*.12,0,r*.12].forEach(bx=>{ctx.beginPath();ctx.moveTo(bx,-r*.2);ctx.lineTo(bx,r*.3);ctx.stroke();});
  [-r*.06,r*.1].forEach(by=>{ctx.beginPath();ctx.moveTo(-r*.25,by);ctx.lineTo(r*.25,by);ctx.stroke();});
  ctx.strokeStyle='#9aa6b8';ctx.lineWidth=2;ctx.strokeRect(-r*.25,-r*.2,r*.5,r*.5);
}
function drawCoin(x,y,r,side,sx){
  const t=Date.now();
  ctx.save();ctx.translate(x,y);
  const ax=Math.max(.04,Math.abs(sx));
  // edge thickness when it is side-on
  ctx.fillStyle='#9a6a12';rr2(-r*ax-3,-r,r*ax*2+6,r*2,r*ax+3);
  ctx.scale(ax,1);
  ctx.fillStyle='#ffd34d';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();
  ctx.strokeStyle='#b8860b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r-5,0,7);ctx.stroke();
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;ctx.fillStyle='#e9b52c';ctx.fillRect(Math.cos(a)*(r-2.5)-1.5,Math.sin(a)*(r-2.5)-1.5,3,3);}
  ctx.fillStyle=side==='fire'?'#5a1408':'#0f1a33';ctx.beginPath();ctx.arc(0,0,r*.8,0,7);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,r*.8,0,7);ctx.clip();
  if(side==='fire')drawComet(r,t);
  else drawMask(r);
  ctx.restore();
  // shine
  ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(-r*.35,-r*.45,r*.22,r*.1,-.6,0,7);ctx.fill();
  ctx.restore();
}
function drawJumbotron(cx,y,t){
  ctx.strokeStyle='#2b3550';ctx.lineWidth=3;
  [-120,-40,40,120].forEach(dx=>{ctx.beginPath();ctx.moveTo(cx+dx*.6,y-80);ctx.lineTo(cx+dx,y);ctx.stroke();});
  // side faces, angled back
  ctx.fillStyle='#141b2e';
  ctx.beginPath();ctx.moveTo(cx-150,y+6);ctx.lineTo(cx-190,y+16);ctx.lineTo(cx-190,y+112);ctx.lineTo(cx-150,y+124);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(cx+150,y+6);ctx.lineTo(cx+190,y+16);ctx.lineTo(cx+190,y+112);ctx.lineTo(cx+150,y+124);ctx.closePath();ctx.fill();
  ctx.fillStyle='#0d1a2a';
  ctx.beginPath();ctx.moveTo(cx-146,y+20);ctx.lineTo(cx-182,y+28);ctx.lineTo(cx-182,y+102);ctx.lineTo(cx-146,y+112);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(cx+146,y+20);ctx.lineTo(cx+182,y+28);ctx.lineTo(cx+182,y+102);ctx.lineTo(cx+146,y+112);ctx.closePath();ctx.fill();
  // body + LED ring
  ctx.fillStyle='#1b2440';rr2(cx-150,y,300,132,10);
  ctx.fillStyle='#05080f';ctx.fillRect(cx-150,y+4,300,14);
  ctx.save();ctx.beginPath();ctx.rect(cx-150,y+4,300,14);ctx.clip();
  ctx.fillStyle='#ffd34d';ctx.font="11px 'Russo One'";ctx.textAlign='left';
  const msg='3PC  ·  PRO PUGILIST & PUCK CIRCUIT  ·  COIN TOSS  ·  ';
  const off=-(t*.06%420);
  for(let k=0;k<3;k++)ctx.fillText(msg,cx-150+off+k*420,y+15);
  ctx.restore();
  // main screen
  ctx.fillStyle='#071226';ctx.fillRect(cx-132,y+24,264,92);
  ctx.strokeStyle='#2dd4ff';ctx.globalAlpha=.4;ctx.lineWidth=1;
  for(let sy=y+26;sy<y+116;sy+=3){ctx.beginPath();ctx.moveTo(cx-132,sy);ctx.lineTo(cx+132,sy);ctx.stroke();}
  ctx.globalAlpha=1;
  // idle: the screen cycles the league mark and the matchup
  if(Math.floor(t/3200)%2===0){draw3PC(ctx,cx,y+80,46,'Pro Pugilist & Puck Circuit');}else{
  ctx.textAlign='center';ctx.font="13px 'Russo One'";
  ctx.fillStyle=C.you;ctx.fillText(teams.you.fin?shortName(teams.you.fin).toUpperCase():'YOU',cx-66,y+48);
  ctx.fillStyle=C.riv;ctx.fillText(teams.cpu.fin?shortName(teams.cpu.fin).toUpperCase():'RIV',cx+66,y+48);
  ctx.fillStyle='#fff';ctx.font="22px 'Russo One'";ctx.fillText('VS',cx,y+56);
  ctx.globalAlpha=.6+.4*Math.sin(t/180);ctx.fillStyle=C.gold;ctx.font="16px 'Russo One'";ctx.fillText('COIN TOSS',cx,y+92);ctx.globalAlpha=1;}
  ctx.fillStyle='#0d1424';rr2(cx-60,y+126,120,12,4);
}
/* the shower light: a soft column of light straight down from the underside of the center-hung scoreboard onto the coin */
function showerLight(cy,t,a){
  const top=168-cy,bot=IN_DOT-cy+10;
  ctx.save();ctx.globalCompositeOperation='lighter';
  const g=ctx.createLinearGradient(0,top,0,bot);g.addColorStop(0,'rgba(255,236,170,'+(.20*a)+')');g.addColorStop(1,'rgba(255,236,170,'+(.07*a)+')');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(W/2-70,top);ctx.lineTo(W/2+70,top);ctx.lineTo(W/2+125,bot);ctx.lineTo(W/2-125,bot);ctx.closePath();ctx.fill();
  // the bright core of the beam
  const g2=ctx.createLinearGradient(0,top,0,bot);g2.addColorStop(0,'rgba(255,250,225,'+(.16*a)+')');g2.addColorStop(1,'rgba(255,250,225,'+(.04*a)+')');
  ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(W/2-22,top);ctx.lineTo(W/2+22,top);ctx.lineTo(W/2+48,bot);ctx.lineTo(W/2-48,bot);ctx.closePath();ctx.fill();
  // drifting specks in the beam, like a shower
  ctx.fillStyle='rgba(255,245,210,'+(.5*a)+')';
  for(let k=0;k<26;k++){const f=((t*.00011*(1+(k%5)*.25)+k*.137)%1),yy=top+(bot-top)*f,spread=70+55*f;
    const xx=W/2+(((k*.618)%1)*2-1)*spread*.9;ctx.fillRect(xx,yy,1.4,1.4+3*f);}
  // pool of light on the ice
  const pg=ctx.createRadialGradient(W/2,IN_DOT-cy,4,W/2,IN_DOT-cy,140);pg.addColorStop(0,'rgba(255,240,190,'+(.30*a)+')');pg.addColorStop(1,'rgba(255,240,190,0)');
  ctx.fillStyle=pg;ctx.beginPath();ctx.ellipse(W/2,IN_DOT-cy,140,34,0,0,7);ctx.fill();
  ctx.restore();
}
function drawTossArena(cy,t){
  ctx.fillStyle='#070b16';ctx.fillRect(0,0,W,H);
  // spotlights sweeping the rafters
  ctx.save();ctx.beginPath();ctx.rect(0,-cy-200,W,440+200);ctx.clip(); // rafter lights stay up in the stands, off the ice
  ctx.globalAlpha=.06;ctx.fillStyle='#bfe8ff';
  [0,1,2].forEach(i=>{const a=Math.sin(t*.0007+i*2)*.5;ctx.save();ctx.translate(140+i*280,-cy);ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.lineTo(90,620);ctx.lineTo(-90,620);ctx.closePath();ctx.fill();ctx.restore();});
  ctx.restore();
  // stands: upper deck far and small, lower bowl closer and bigger
  drawCrowd(0,40-cy,W,260,12,31);
  drawCrowd(0,300-cy,W,140,16,61);
  // glass, boards
  ctx.fillStyle='rgba(170,210,240,.14)';ctx.fillRect(0,440-cy,W,30);
  ctx.fillStyle='#e8f1fb';ctx.fillRect(0,470-cy,W,26);
  ctx.fillStyle='#ffd34d';ctx.fillRect(0,492-cy,W,5);
  for(let i=0;i<4;i++)drawAdPanel(ctx,8+i*211,472-cy,195,19,ADS[(adOffset()+i)%ADS.length]);
  // ice
  const g=ctx.createLinearGradient(0,IN_ICE-cy,0,IN_CAM_END+H-cy);g.addColorStop(0,'#c9dcee');g.addColorStop(1,'#f2f8ff');
  ctx.fillStyle=g;ctx.fillRect(0,IN_ICE-cy,W,400);
  ctx.fillStyle='rgba(60,120,220,.55)';ctx.fillRect(0,556-cy,W,6);
  ctx.fillStyle='rgba(230,60,70,.55)';ctx.fillRect(0,IN_DOT-4-cy,W,8);
  ctx.strokeStyle='rgba(60,120,220,.5)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(W/2,IN_DOT-cy,190,40,0,0,7);ctx.stroke();
  ctx.fillStyle='rgba(60,120,220,.6)';ctx.beginPath();ctx.ellipse(W/2,IN_DOT-cy,7,3,0,0,7);ctx.fill();
  // rival Finisher across the dot, facing you
  if(teams.cpu.fin){const p=teams.cpu.fin;ctx.save();ctx.translate(W/2+180,IN_DOT-8-cy);ctx.scale(.9,.9);
    drawChibiSkater(0,0,{...sideKit(p,'cpu'),p,skin:p.skin,fh:p.fh,num:p.num,view:'front',flip:-1,vx:0,ph:0});ctx.restore();}
  // jumbotron
  drawJumbotron(W/2,30-cy,t);
}
/* ============ squad headshots down the sides (yours left, rivals right) ============ */
function squadList(side){const T=teams[side];return [[T.fin,'SHOOTER'],[T.enf,'GOON'],[T.gol,'NET']].filter(x=>x[0]);}
function drawHeadshot(x,y,p,tag,col,dark,right){
  const w=82,h=66;
  ctx.fillStyle='rgba(8,12,24,.9)';rr2(x,y,w,h+16,9);
  ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,w-6,h-3);ctx.clip();
  const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#24365e');g.addColorStop(1,'#0c1428');ctx.fillStyle=g;ctx.fillRect(x+3,y+3,w-6,h-3);
  drawPortrait(x+w/2,y+32,p,sideKit(p,right?'cpu':'you'),null,1.05);
  ctx.restore();
  ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+9,y);ctx.arcTo(x+w,y,x+w,y+h+16,9);ctx.arcTo(x+w,y+h+16,x,y+h+16,9);ctx.arcTo(x,y+h+16,x,y,9);ctx.arcTo(x,y,x+w,y,9);ctx.closePath();ctx.stroke();
  ctx.fillStyle='rgba(8,12,24,.8)';rr2(x+4,y+4,tag.length*5.6+8,12,4);
  ctx.fillStyle=col;ctx.font="8px 'Russo One'";ctx.textAlign='left';ctx.fillText(tag,x+8,y+13);
  ctx.fillStyle='#fff';ctx.font="10px 'Russo One'";ctx.textAlign='center';ctx.fillText(shortName(p).toUpperCase().slice(0,12),x+w/2,y+h+11);
}
function drawSquads(alpha){
  ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
  squadList('you').forEach(([p,tag],i)=>drawHeadshot(6,38+i*88,p,tag,C.you,C.youDark,false));
  squadList('cpu').forEach(([p,tag],i)=>drawHeadshot(W-88,38+i*88,p,tag,C.riv,C.rivDark,true));
  ctx.restore();
}
/* ============ pregame: broadcast wide shot pushing back in over the arena. START / RULES / MAIN MENU ============ */
const PG_BTNS=[{id:'start',label:'START',x:W/2-110,y:236,w:220,h:54,col:C.you},
               {id:'rules',label:'RULES',x:W/2-110,y:298,w:105,h:40,col:'#8da3c7'},
               {id:'menu',label:'MAIN MENU',x:W/2+5,y:298,w:105,h:40,col:'#8da3c7'}];
function playPregame(){
  return new Promise(res=>{
    const st={t:0,busy:false,flash:null};
    hint('');showBtns([]);
    function press(id){
      if(st.busy)return;
      st.flash=id;sfx.ding();
      if(id==='rules'){st.busy=true;showRules().then(()=>{st.busy=false;});return;}
      st.busy=true;setTimeout(()=>{scene=null;res(id);},180);
    }
    scene={
      onTouch(side,x,y){if(st.t<700)return;for(const b of PG_BTNS)if(inRect(x,y,b)){press(b.id);return;}},
      onA(){if(st.t>=700)press('start');},onY(){if(st.t>=700)press('rules');},onB(){if(st.t>=700)press('menu');},
      buttons(){return st.t<700?null:PG_BTNS.filter(b=>b.x+b.w>ZR).map(b=>({b,cb:()=>press(b.id)}));},
      update(dt){st.t+=dt;crowdHype=lerp(crowdHype,.35,.02);},
      draw(){
        const t=Date.now();
        // push in: starts tight and high on the far side, settles on the wide shot, then drifts like a jib
        const k=clamp(st.t/2600,0,1),e=1-Math.pow(1-k,3);
        const z=lerp(1.7,1.04,e)+Math.sin(st.t*.0006)*.015, cx=lerp(W/2+150,W/2,e)+Math.sin(st.t*.0004)*14, cyy=lerp(90,H/2,e);
        ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-cx,-cyy);
        drawTossArena(0,t);drawJumbotron(W/2,30,t);
        ctx.restore();
        // broadcast bug
        ctx.fillStyle='rgba(8,12,24,.85)';rr2(W-170,8,118,22,6);
        ctx.fillStyle='#ff4457';ctx.beginPath();ctx.arc(W-158,19,4,0,7);ctx.fill();
        ctx.fillStyle='#fff';ctx.font="11px 'Russo One'";ctx.textAlign='left';ctx.fillText('LIVE · 3PC',W-150,23);
        const a=clamp((st.t-500)/600,0,1);
        drawSquads(a);
        ctx.save();ctx.globalAlpha=a;
        // lower third
        ctx.fillStyle='rgba(8,12,24,.9)';rr2(W/2-200,168,400,54,10);
        ctx.fillStyle=C.gold;ctx.font="11px 'Russo One'";ctx.textAlign='center';ctx.fillText('PRO PUGILIST & PUCK CIRCUIT · FIRST TO 5, WIN BY 2',W/2,186);
        ctx.font="20px 'Russo One'";ctx.fillStyle=C.you;ctx.textAlign='right';ctx.fillText('YOU',W/2-22,212);
        ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('VS',W/2,212);
        ctx.fillStyle=C.riv;ctx.textAlign='left';ctx.fillText('RIVALS',W/2+22,212);
        PG_BTNS.forEach(b=>{
          const on=st.flash===b.id, main=b.id==='start';
          ctx.fillStyle=on||main?b.col:'rgba(8,12,24,.85)';rr2(b.x,b.y,b.w,b.h,12);
          if(!main){ctx.strokeStyle=b.col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x+12,b.y);ctx.arcTo(b.x+b.w,b.y,b.x+b.w,b.y+b.h,12);ctx.arcTo(b.x+b.w,b.y+b.h,b.x,b.y+b.h,12);ctx.arcTo(b.x,b.y+b.h,b.x,b.y,12);ctx.arcTo(b.x,b.y,b.x+b.w,b.y,12);ctx.closePath();ctx.stroke();}
          ctx.fillStyle=main||on?'#04121c':'#cfe4ff';ctx.font=(main?24:13)+"px 'Russo One'";ctx.textAlign='center';
          ctx.fillText(padLabel(b.label,{start:'A',rules:'Y',menu:'B'}[b.id]),b.x+b.w/2,b.y+b.h/2+(main?8:5));
        });
        ctx.restore();
        drawHUD();
      }
    };
  });
}
function playCoinToss(){
  return new Promise(res=>{
    const st={t:0,phase:'drop',coinY:170,camY:0,result:null,flipT:0,spin:0,lift:0,resT:0,parts:[],floats:[],big:null};
    hint('');showBtns([]);
    let lastHalf=0;
    function camFor(cy){return clamp(cy-220,0,IN_CAM_END);}
    scene={
      onTouch(){
        if(st.phase==='drop'){st.t=3000;st.coinY=IN_HOVER;st.camY=IN_CAM_END;st.phase='wait';return;}
        if(st.phase==='wait'){
          st.phase='flip';st.flipT=0;lastHalf=0;
          st.result=chance(.5)?'fire':'skull';
          sfx.whoosh();
        }
      },
      update(dt){
        st.t+=dt;stepParts(st.parts,dt);
        if(st.phase==='drop'){
          crowdHype=lerp(crowdHype,.45,.03);
          if(st.t>900){
            const k=clamp((st.t-900)/2100,0,1), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
            st.coinY=lerp(170,IN_HOVER,e);
          }
          st.camY=camFor(st.coinY);
          if(st.t>=3000)st.phase='wait';
        }else if(st.phase==='wait'){
          crowdHype=lerp(crowdHype,.3,.03);
        }else if(st.phase==='flip'){
          st.flipT+=dt;
          const k=clamp(st.flipT/1500,0,1);
          const halves=st.result==='fire'?12:13;
          st.spin=k*(2-k)*halves*Math.PI;           // eases out so it lands on the right face
          st.lift=Math.sin(Math.PI*k)*130;
          const h=Math.floor(st.spin/Math.PI);
          if(h>lastHalf){lastHalf=h;sfx.tick();}
          if(k>=1){
            st.phase='result';st.resT=0;sfx.clank();sfx.cheer();crowdHype=1;
            spray(st.parts,W/2,IN_HOVER-st.camY,st.result==='fire'?'#ff8a3d':'#c7d2e2',22);
          }
        }else if(st.phase==='result'){
          st.resT+=dt;
          if(st.resT>1900){scene=null;res(st.result==='fire'?'you':'cpu');}
        }
      },
      draw(){
        const t=Date.now(),cy=st.camY;
        drawTossArena(cy,t);
        // coin, with a light beam while it drops
        const coinSy=st.coinY-cy-st.lift;
        if(st.phase!=='drop'||st.t>500)showerLight(cy,t,1);
        const r=st.phase==='drop'?lerp(22,COIN_R,clamp((st.coinY-170)/(IN_HOVER-170),0,1)):COIN_R;
        let sx=1,face='fire';
        if(st.phase==='drop'){const a=Math.max(0,st.t-600)*.0035;sx=Math.cos(a);face=sx>=0?'fire':'skull';}
        else if(st.phase==='wait'){sx=Math.cos(Math.sin(t*.002)*.5);}
        else{const c=Math.cos(st.spin);sx=c;face=c>=0?'fire':'skull';
          if(st.phase==='result')face=st.result;}
        if(st.phase!=='drop'||st.t>600){
          ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(W/2,IN_DOT-cy,r*.9*(1-st.lift/260),r*.22,0,0,7);ctx.fill();
          drawCoin(W/2,coinSy,r,face,sx);
        }
        // your Finisher, from behind, right in front of the camera
        if(teams.you.fin){const p=teams.you.fin;ctx.save();ctx.translate(W/2-130,IN_CAM_END+H-cy);ctx.scale(1.7,1.7);
          drawChibiSkater(0,0,{...sideKit(p,'you'),p,skin:p.skin,fh:p.fh,num:p.num,view:'back',flip:1,vx:0,ph:0});ctx.restore();}
        drawParts(st.parts);
        drawSquads(1);
        // text
        ctx.textAlign='center';
        if(st.phase==='wait'){
          // freeze frame: dim everything but the coin, ring it, TAP COIN
          const cyS=IN_HOVER-cy, pul=.5+.5*Math.sin(t/160);
          ctx.fillStyle='rgba(5,8,16,.45)';ctx.beginPath();ctx.rect(0,0,W,H);ctx.moveTo(W/2+COIN_R+16,cyS);ctx.arc(W/2,cyS,COIN_R+16,0,Math.PI*2,true);ctx.fill('evenodd'); // moveTo: no stray wedge from the corner
          ctx.strokeStyle=C.gold;ctx.lineWidth=3;ctx.globalAlpha=.5+.5*pul;
          ctx.beginPath();ctx.arc(W/2,cyS,COIN_R+10+pul*8,0,7);ctx.stroke();ctx.globalAlpha=1;
          showerLight(cy,t,.55);
          ctx.save();ctx.translate(W/2,cyS-COIN_R-34);ctx.scale(1+pul*.06,1+pul*.06);ctx.transform(1,0,-.12,1,0,0);
          ctx.font="30px 'Russo One'";ctx.strokeStyle='rgba(0,0,0,.85)';ctx.lineWidth=7;const tc=padOn?'PRESS A':'TAP COIN';ctx.strokeText(tc,0,0);
          ctx.fillStyle='#fff';ctx.fillText(tc,0,0);ctx.restore();
        }else if(st.phase==='drop'){
          ctx.fillStyle='rgba(141,163,199,.8)';ctx.font="11px 'Russo One'";ctx.fillText('TAP TO SKIP',W-60,H-12);
          if(st.t>900){ctx.save();ctx.translate(W/2,H-40);ctx.transform(1,0,-.12,1,0,0);ctx.font="34px 'Russo One'";
            ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=7;ctx.strokeText('COIN TOSS',0,0);ctx.fillStyle=C.gold;ctx.fillText('COIN TOSS',0,0);ctx.restore();}
        }else if(st.phase==='result'){
          const k=clamp(st.resT/200,0,1);
          ctx.save();ctx.translate(W/2,92);ctx.scale(.6+.4*k,.6+.4*k);ctx.transform(1,0,-.12,1,0,0);
          ctx.font="38px 'Russo One'";ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=7;
          const main=st.result==='fire'?'SHOOT FIRST':'DEFEND FIRST';
          ctx.strokeText(main,0,0);ctx.fillStyle=st.result==='fire'?'#ff8a3d':'#9fe3ff';ctx.fillText(main,0,0);
          ctx.restore();
        }
        drawHUD();
      }
    };
  });
}
