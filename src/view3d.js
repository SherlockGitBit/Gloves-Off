/* ============ VIEW 3D: fake-3D low camera for the rush ============ */
/* Game logic stays in flat top-down rink coords (x across, y down the ice, far end = RB.t).
   proj() turns a rink point (plus height z) into a screen point and a size scale s.
   The camera sits behind the near boards: far end narrows and shrinks, near end is full size. */
const CAM={D0:420,top:118,bot:392};
CAM.K=CAM.D0;
CAM.sFar=CAM.K/(CAM.D0+RB.b-RB.t);
CAM.h=(CAM.bot-CAM.top)/(1-CAM.sFar);
CAM.hz=CAM.bot-CAM.h;
/* moving camera (v0.9.1). x: sideways swing in rink units (near things slide more than far ones),
   rise: camera height (bigger = looking down more), zoom: about the focus point,
   focus (fx,fy rink coords) is pulled toward screen spot (tx,ty) by k. All of it eases every frame. */
const CAMV={x:0,rise:0,zoom:1,fx:RX.cx,fy:(RB.t+RB.b)/2,tx:W/2,ty:H/2,k:0,sfx:W/2,sfy:H/2};
const CAM_EASE=260; // ms, lower = snappier camera
function projRaw(x,y,z){
  const d=Math.max(60,CAM.D0+(RB.b-y)), s=CAM.K/d;
  const h=CAM.h*(1+CAMV.rise), hz=CAM.bot-h;
  return {x:W/2+(x-W/2-CAMV.x)*s, y:hz+h*s-(z||0)*s, s};
}
function proj(x,y,z){
  const r=projRaw(x,y,z), Z=CAMV.zoom, fx=CAMV.sfx, fy=CAMV.sfy;
  return {x:(r.x-fx)*Z+fx+(CAMV.tx-fx)*CAMV.k, y:(r.y-fy)*Z+fy+(CAMV.ty-fy)*CAMV.k, s:r.s*Z};
}
/* ease the camera toward a target {x,rise,zoom,fx,fy,tx,ty,k}; snap=true jumps straight there */
function camFollow(t,dt,snap){
  const a=snap?1:clamp(dt/CAM_EASE,0,1);
  ['x','rise','zoom','fx','fy','tx','ty','k'].forEach(key=>{CAMV[key]=lerp(CAMV[key],t[key],a);});
  const f=projRaw(CAMV.fx,CAMV.fy,0);CAMV.sfx=f.x;CAMV.sfy=f.y;
}
function camReset(){camFollow({x:0,rise:0,zoom:1,fx:RX.cx,fy:(RB.t+RB.b)/2,tx:W/2,ty:H/2,k:0},0,true);}
function polyW(pts,z){ctx.beginPath();pts.forEach((p,i)=>{const q=proj(p[0],p[1],p[2]!=null?p[2]:z);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});}
function rinkOutline(r){
  const pts=[],L=RX.l,R=RX.r,T=RB.t,B=RB.b,N=6;
  const arc=(cx,cy,a0)=>{for(let i=0;i<=N;i++){const a=a0+i/N*Math.PI/2;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}};
  arc(R-r,T+r,-Math.PI/2);arc(R-r,B-r,0);arc(L+r,B-r,Math.PI/2);arc(L+r,T+r,Math.PI);
  return pts;
}
const BOARD_Z=34, GLASS_Z=86;
function drawArena3D(){
  ctx.fillStyle='#0b1020';ctx.fillRect(0,0,W,H);
  const ft=proj(RX.l,RB.t,GLASS_Z);
  drawCrowd(0,0,W,ft.y+4,9,11);
  // side stands follow the angled side glass
  const nl=proj(RX.l,RB.b,GLASS_Z), nr=proj(RX.r,RB.b,GLASS_Z), fl=proj(RX.l,RB.t,GLASS_Z), fr=proj(RX.r,RB.t,GLASS_Z);
  ctx.save();ctx.beginPath();ctx.moveTo(0,ft.y);ctx.lineTo(fl.x,fl.y);ctx.lineTo(nl.x,nl.y);ctx.lineTo(0,H);ctx.closePath();ctx.clip();
  drawCrowd(0,ft.y,fl.x+10,H-ft.y,12,503);ctx.restore();
  ctx.save();ctx.beginPath();ctx.moveTo(W,ft.y);ctx.lineTo(fr.x,fr.y);ctx.lineTo(nr.x,nr.y);ctx.lineTo(W,H);ctx.closePath();ctx.clip();
  drawCrowd(fr.x-10,ft.y,W-fr.x+10,H-ft.y,12,907);ctx.restore();
}
function drawBoards3D(){
  const L=RX.l,R=RX.r,T=RB.t,B=RB.b;
  // glass (far, left, right)
  ctx.fillStyle='rgba(170,210,240,.13)';
  polyW([[L,T,BOARD_Z],[R,T,BOARD_Z],[R,T,GLASS_Z],[L,T,GLASS_Z]]);ctx.fill();
  polyW([[L,T,BOARD_Z],[L,B,BOARD_Z],[L,B,GLASS_Z],[L,T,GLASS_Z]]);ctx.fill();
  polyW([[R,T,BOARD_Z],[R,B,BOARD_Z],[R,B,GLASS_Z],[R,T,GLASS_Z]]);ctx.fill();
  ctx.strokeStyle='rgba(220,240,255,.3)';ctx.lineWidth=1.2;
  for(let x=L;x<=R+1;x+=R-L>0?(R-L)/8:1){polyW([[x,T,BOARD_Z],[x,T,GLASS_Z]]);ctx.stroke();}
  for(let y=T;y<=B+1;y+=(B-T)/4){polyW([[L,y,BOARD_Z],[L,y,GLASS_Z]]);ctx.stroke();polyW([[R,y,BOARD_Z],[R,y,GLASS_Z]]);ctx.stroke();}
  // boards
  ctx.fillStyle='#e9f1fa';
  polyW([[L,T,0],[R,T,0],[R,T,BOARD_Z],[L,T,BOARD_Z]]);ctx.fill();
  ctx.fillStyle='#dbe6f2';
  polyW([[L,T,0],[L,B,0],[L,B,BOARD_Z],[L,T,BOARD_Z]]);ctx.fill();
  polyW([[R,T,0],[R,B,0],[R,B,BOARD_Z],[R,T,BOARD_Z]]);ctx.fill();
  // ad panels on the far boards
  ctx.save();
  const ads=['GLOVES OFF','BARDOWN BREWING','THE PIPES','WESLEY PIPES PLUMBING'];
  ads.forEach((a,i)=>{const p=proj(L+(i+.5)*(R-L)/4,T,BOARD_Z*.42);ctx.fillStyle='#1b2a4d';ctx.font=Math.round(15*p.s)+"px 'Russo One'";ctx.textAlign='center';ctx.fillText(a,p.x,p.y+5*p.s);});
  ctx.restore();
  // yellow kick plate + top rail
  ctx.strokeStyle='#ffd34d';ctx.lineWidth=3;
  polyW([[L,B,2],[L,T,2],[R,T,2],[R,B,2]]);ctx.stroke();
  ctx.strokeStyle='#b9d4ea';ctx.lineWidth=3;
  polyW([[L,B,BOARD_Z],[L,T,BOARD_Z],[R,T,BOARD_Z],[R,B,BOARD_Z]]);ctx.stroke();
}
function iceLine(y,col,w){const a=proj(RX.l+4,y),b=proj(RX.r-4,y);ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,w*a.s);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
function iceCircle(cx,cy,r,col,w,fill){
  ctx.beginPath();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,q=proj(cx+Math.cos(a)*r,cy+Math.sin(a)*r);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);}
  if(fill){ctx.fillStyle=col;ctx.fill();}else{ctx.strokeStyle=col;ctx.lineWidth=w*proj(cx,cy).s;ctx.stroke();}
}
function drawIce3D(netY,dirDown){
  const g=ctx.createLinearGradient(0,proj(0,RB.t).y,0,H);g.addColorStop(0,'#c4d8ec');g.addColorStop(1,'#eef6ff');
  ctx.fillStyle=g;polyW(rinkOutline(40),0);ctx.closePath();ctx.fill();
  const blueY=dirDown?RB.b-150:RB.t+150, midY=dirDown?RB.t+56:RB.b-56;
  iceLine(blueY,'rgba(60,120,220,.6)',7);
  iceLine(midY,'rgba(230,60,70,.5)',5);
  iceLine(netY,'rgba(230,60,70,.55)',3);
  [RX.cx-150,RX.cx+150].forEach(x=>{const cy=(netY+blueY)/2;iceCircle(x,cy,4.5,'rgba(230,60,70,.6)',0,true);iceCircle(x,cy,24,'rgba(230,60,70,.35)',2);});
  // crease
  ctx.beginPath();
  for(let i=0;i<=16;i++){const a=(dirDown?Math.PI:0)+i/16*Math.PI,q=proj(RX.cx+Math.cos(a)*40,netY+Math.sin(a)*40);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);}
  ctx.closePath();ctx.fillStyle='rgba(90,160,240,.32)';ctx.fill();
}
const NET_H=38,NET_D=18;
function drawNet3D(netY,dirDown){
  const back=dirDown?netY+NET_D:netY-NET_D, x0=RX.cx-MOUTH_HALF, x1=RX.cx+MOUTH_HALF;
  // mesh: back panel, sides, roof
  ctx.fillStyle='rgba(255,255,255,.22)';
  polyW([[x0,back,0],[x1,back,0],[x1,back,NET_H*.6],[x0,back,NET_H*.6]]);ctx.fill();
  polyW([[x0,netY,NET_H],[x1,netY,NET_H],[x1,back,NET_H*.6],[x0,back,NET_H*.6]]);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;
  for(let i=0;i<=9;i++){const x=x0+i*(x1-x0)/9;polyW([[x,back,0],[x,back,NET_H*.6],[x,netY,NET_H]]);ctx.stroke();}
  for(let k=1;k<4;k++){const z=k*NET_H*.6/4;polyW([[x0,back,z],[x1,back,z]]);ctx.stroke();}
  [x0,x1].forEach(x=>{polyW([[x,netY,0],[x,back,0],[x,back,NET_H*.6]]);ctx.stroke();});
  // red frame
  const s=proj(RX.cx,netY).s;
  ctx.strokeStyle='#d8262e';ctx.lineWidth=Math.max(2,4.5*s);ctx.lineJoin='round';
  polyW([[x0,netY,0],[x0,netY,NET_H],[x1,netY,NET_H],[x1,netY,0]]);ctx.stroke();
  polyW([[x0,netY,0],[x0,back,0],[x1,back,0],[x1,netY,0]]);ctx.stroke();
  ctx.lineJoin='miter';
}
/* draw a big-head player standing at a rink point */
function drawSkater3D(x,y,o){const p=proj(x,y);ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);drawChibiSkater(0,0,o);ctx.restore();}
function drawGoalie3D(x,y,o){const p=proj(x,y);ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);drawChibiGoalie(0,0,o);ctx.restore();}
function drawPuck3D(x,y,z,big){
  const g=proj(x,y),p=proj(x,y,z||0),k=big?1.15:1;
  if(z>1){ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(g.x,g.y,6*g.s*k,2.4*g.s*k,0,0,7);ctx.fill();}
  ctx.fillStyle='#0a0a0a';ctx.beginPath();ctx.ellipse(p.x,p.y,6.5*p.s*k,3.2*p.s*k,0,0,7);ctx.fill();
  ctx.fillRect(p.x-6.5*p.s*k,p.y-2.4*p.s*k,13*p.s*k,2.4*p.s*k);
  ctx.fillStyle='#2a2a30';ctx.beginPath();ctx.ellipse(p.x,p.y-2.4*p.s*k,6.5*p.s*k,3.2*p.s*k,0,0,7);ctx.fill();
}
function drawParts3D(parts){parts.forEach(p=>{const q=proj(p.x,p.y,10);ctx.globalAlpha=clamp(p.life/400,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(q.x,q.y,p.r*q.s,0,7);ctx.fill();});ctx.globalAlpha=1;}
/* floats are added as (x, feetY-70); show them above that player's head instead of 70 units down the ice */
function drawFloats3D(st,dt){
  for(let i=st.floats.length-1;i>=0;i--){const f=st.floats[i];f.life-=dt;
    if(f.life<=0){st.floats.splice(i,1);continue;}
    if(f.y0==null)f.y0=f.y;
    const rise=(950-f.life)*.03;
    const q=proj(f.x,f.y0+70,92+rise);
    ctx.globalAlpha=clamp(f.life/500,0,1);ctx.fillStyle=f.col;ctx.font="bold 15px 'Russo One',system-ui";ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=3;ctx.strokeText(f.txt,q.x,q.y);ctx.fillText(f.txt,q.x,q.y);}
  ctx.globalAlpha=1;
}
