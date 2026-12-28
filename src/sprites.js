/* ============ player sprites (v0.19.0) ============
   Detailed players drawn once per frame and cached: real gear, shading and outlines, big expressive heads with
   their own proportions and expressions, heights and builds per player, short sleeves and ink on the bruisers.
   The source of truth for the drawing is this file; tools/ renders sheets from it. */
const SPR=(()=>{
const FW=192,FH=256;
function shade(hex,f){let n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;const c=v=>Math.max(0,Math.min(255,Math.round(v*f)));return '#'+((1<<24)|(c(r)<<16)|(c(g)<<8)|c(b)).toString(16).slice(1);}
const OUT='rgba(10,14,28,.78)';
function part(c,path,fill,o={}){ // fill, light from upper left, outline
  c.save();c.beginPath();path(c);c.closePath();
  c.fillStyle=fill;c.fill();
  const b=o.box||[-60,-60,120,120];const g=c.createLinearGradient(b[0],b[1],b[0]+b[2],b[1]+b[3]);
  g.addColorStop(0,'rgba(255,255,255,'+(o.hi??.20)+')');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,'+(o.lo??.28)+')');
  c.fillStyle=g;c.fill();
  if(o.line!==false){c.lineWidth=o.lw||2.2;c.strokeStyle=OUT;c.lineJoin='round';c.stroke();}
  c.restore();
}
const rr=(x,y,w,h,r)=>c=>{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);};
const poly=pts=>c=>{c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);};
function limb(c,x1,y1,x2,y2,w1,w2,fill,o){ // tapered capsule
  const a=Math.atan2(y2-y1,x2-x1),n=a+Math.PI/2,cx=Math.cos(n),sy=Math.sin(n);
  part(c,cc=>{cc.moveTo(x1+cx*w1,y1+sy*w1);cc.lineTo(x2+cx*w2,y2+sy*w2);cc.arc(x2,y2,w2,n,n-Math.PI,true);cc.lineTo(x1-cx*w1,y1-sy*w1);cc.arc(x1,y1,w1,n-Math.PI,n-Math.PI*2,true);},fill,Object.assign({box:[Math.min(x1,x2)-w1,Math.min(y1,y2)-w1,Math.abs(x2-x1)+2*w1,Math.abs(y2-y1)+2*w1]},o||{}));
}
function skate(c,x,y,lift,flip){
  // boot, holder and blade, seen from the front, toe slightly out
  part(c,rr(x-9,y-22-lift,18,18,6),'#1d1f26',{box:[x-9,y-22-lift,18,18]});
  c.fillStyle='#e9edf2';c.fillRect(x-7,y-21-lift,14,3);                 // tongue/laces highlight
  part(c,rr(x-8,y-6-lift,16,5,2),'#dfe3ea',{box:[x-8,y-6-lift,16,5],lw:1.4});   // holder
  c.fillStyle='#b9c3cf';c.fillRect(x-1.6,y-2-lift,3.2,3.5);              // blade edge on ice
}
function leg(K,c,hipX,hipY,footX,footY,lift){
  const kneeX=hipX+(footX-hipX)*.45,kneeY=hipY+(footY-hipY)*.42-lift*.4;
  // shin pad under the sock
  limb(c,kneeX,kneeY,footX,footY-20-lift,10.5,8,K.sock);
  c.save();c.fillStyle=K.sockStripe;const mx=(kneeX+footX)/2,my=(kneeY+footY-20-lift)/2;c.translate(mx,my);c.rotate(Math.atan2(footY-20-lift-kneeY,footX-kneeX)-Math.PI/2);c.fillRect(-9.5,-3,19,5);c.fillStyle=K.sockStripe2;c.fillRect(-9.5,3,19,2.5);c.restore();
  skate(c,footX,footY,lift);
  // thigh: sock over the knee, the pants cover the top of it
  limb(c,hipX,hipY,kneeX,kneeY,13,11,K.sock);
  part(c,cc=>cc.ellipse(kneeX,kneeY+2,9,7,0,0,7),K.sock,{box:[kneeX-9,kneeY-5,18,14],hi:.35,lw:1.6}); // knee cap of the shin pad
  return [kneeX,kneeY];
}
function ink(c,x1,y1,x2,y2,w,style,t0,t1){ // tattoo work laid along a bare limb
  const a=Math.atan2(y2-y1,x2-x1);c.save();c.translate(x1,y1);c.rotate(a);const L=Math.hypot(x2-x1,y2-y1);
  c.strokeStyle='rgba(22,30,50,.85)';c.fillStyle='rgba(22,30,50,.85)';c.lineWidth=1.8;
  if(style==='tribal'){for(let k=0;k<3;k++){const x=L*(t0+(t1-t0)*k/2.4);c.beginPath();c.moveTo(x,-w);for(let j=-w;j<=w;j+=3)c.lineTo(x+((j/3)%2?3:0),j);c.stroke();}
    c.beginPath();c.moveTo(L*t0,-w*.2);c.quadraticCurveTo(L*(t0+t1)/2,-w*.9,L*t1,-w*.1);c.quadraticCurveTo(L*(t0+t1)/2,w*.5,L*t0,-w*.2);c.fill();}
  else if(style==='knot'){ // norse knotwork band and a rune
    for(let k=0;k<2;k++){const x=L*(t0+(t1-t0)*k*.8);c.beginPath();c.moveTo(x,-w);c.bezierCurveTo(x+5,-w*.3,x-5,w*.3,x,w);c.moveTo(x+5,-w);c.bezierCurveTo(x,-w*.3,x+10,w*.3,x+5,w);c.stroke();}
    const x=L*(t0+t1)/2;c.beginPath();c.moveTo(x,-w*.6);c.lineTo(x,w*.6);c.moveTo(x,-w*.6);c.lineTo(x+4,-w*.2);c.moveTo(x,0);c.lineTo(x+4,w*.4);c.stroke();}
  else if(style==='skull'){const x=L*(t0+t1)/2;c.beginPath();c.arc(x,0,w*.55,0,7);c.fill();c.fillStyle='rgba(230,200,170,.9)';c.beginPath();c.arc(x-2,-1.5,1.4,0,7);c.arc(x+2,-1.5,1.4,0,7);c.fill();
    c.beginPath();c.moveTo(x-w*.9,w*.8);c.lineTo(x+w*.9,-w*.8);c.moveTo(x-w*.9,-w*.8);c.lineTo(x+w*.9,w*.8);c.stroke();}
  c.restore();
}
function arm(c,K,P,sh,el,gl,front){
  if(K.short){ // short sleeve: jersey cap, then bare muscled arm with ink
    const cap=[sh[0]+(el[0]-sh[0])*.42,sh[1]+(el[1]-sh[1])*.42];
    limb(c,cap[0],cap[1],el[0],el[1],13,10,P.skin,{hi:.28,lo:.32});
    // biceps bulge
    c.fillStyle='rgba(255,255,255,.16)';c.beginPath();c.ellipse((cap[0]+el[0])/2-2,(cap[1]+el[1])/2,4,7,.3,0,7);c.fill();
    limb(c,el[0],el[1],gl[0],gl[1],10.5,8,P.skin,{hi:.25,lo:.32});
    if(P.tattoo){ink(c,cap[0],cap[1],el[0],el[1],10,P.tattoo,.15,.85);ink(c,el[0],el[1],gl[0],gl[1],8,P.tattoo==='skull'?'tribal':P.tattoo,.2,.75);}
    limb(c,sh[0],sh[1],cap[0],cap[1],12,13.5,K.sleeve);
    c.fillStyle=K.stripe;c.save();c.translate(cap[0],cap[1]);c.rotate(Math.atan2(el[1]-sh[1],el[0]-sh[0])-Math.PI/2);c.fillRect(-11.5,-3.5,23,3.5);c.restore();
  }else{
    limb(c,sh[0],sh[1],el[0],el[1],10,8.5,K.sleeve);limb(c,el[0],el[1],gl[0],gl[1],8.5,7.5,K.sleeve);
    c.fillStyle=K.stripe;c.beginPath();c.ellipse(el[0],el[1],9,3.6,0,0,7);c.fill();
  }
}
function glove(c,K,x,y,ang,face){
  // face 'back': top hand, closed over the knob, back of the glove toward the camera (knuckle rolls showing)
  // face 'palm': bottom hand, open grip cradling the shaft, palm leather and the thumb wrapped over the top showing
  c.save();c.translate(x,y);c.rotate(ang||0);
  part(c,rr(-10,6,20,7,3),K.gloveCuff,{box:[-10,6,20,7],lw:1.6});
  if(face==='palm'){
    part(c,rr(-9,-8,18,15,5),K.glove,{box:[-9,-8,18,15]});
    part(c,rr(-6.5,-5,13,10,3),'#d8cfc2',{box:[-6.5,-5,13,10],lw:1.2,hi:.25,lo:.3});      // tan palm leather
    c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;c.beginPath();c.moveTo(-5,-1);c.lineTo(5,-1);c.moveTo(-5,2);c.lineTo(5,2);c.stroke();
    // thumb is drawn separately, on top of the shaft (thumbOver)
  }else{
    part(c,rr(-9,-9,18,17,5),K.glove,{box:[-9,-9,18,17]});
    c.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<3;i++)c.fillRect(-7,-7+i*4.4,14,2.2); // knuckle rolls on the back
    c.fillStyle='rgba(0,0,0,.28)';for(let i=0;i<3;i++)c.fillRect(-7,-4.8+i*4.4,14,1);
  }
  c.restore();
}
function thumbOver(c,K,x,y,dir){ // the bottom hand's thumb wrapped over the shaft
  c.save();c.translate(x,y);c.rotate(dir);part(c,rr(-4.5,-5,9,10,3.5),K.glove,{box:[-4.5,-5,9,10],lw:1.4});c.restore();
}
function stick(c,top,heel,toe){
  c.save();c.lineCap='round';
  c.strokeStyle=OUT;c.lineWidth=7;c.beginPath();c.moveTo(top[0],top[1]);c.lineTo(heel[0],heel[1]);c.lineTo(toe[0],toe[1]);c.stroke();
  c.strokeStyle='#2b2f38';c.lineWidth=4.6;c.beginPath();c.moveTo(top[0],top[1]);c.lineTo(heel[0],heel[1]);c.stroke(); // carbon shaft
  c.strokeStyle='#f2f2f2';c.lineWidth=5.4;c.beginPath();c.moveTo(heel[0],heel[1]);c.lineTo(toe[0],toe[1]);c.stroke(); // taped blade
  c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;for(let i=1;i<5;i++){const t=i/5,x=heel[0]+(toe[0]-heel[0])*t,y=heel[1]+(toe[1]-heel[1])*t;c.beginPath();c.moveTo(x-1.5,y-2.5);c.lineTo(x+1.5,y+2.5);c.stroke();}
  c.strokeStyle='#f2f2f2';c.lineWidth=5.6;const dx=heel[0]-top[0],dy=heel[1]-top[1],L=Math.hypot(dx,dy);c.beginPath();c.moveTo(top[0],top[1]);c.lineTo(top[0]+dx/L*9,top[1]+dy/L*9);c.stroke(); // knob tape
  c.restore();
}

/* ---------- faces (v2): big expressive cartoon sports faces, built from each player's face data ----------
   jaw shapes, real noses with nostrils and shading, eyes with lids, irises and catchlights, heavy brows,
   wide mouths with teeth, and the extras (eyeblack, scars, black eyes, freckles, gum, toothpicks, warpaint) */
function drawFace(c,P,x,y,R){
  /* every head is built from its own proportions (P.hd): skull size, forehead/cheek/jaw width, chin length and width,
     brow ridge, eye size and spacing, nose size and type, mouth width and a base expression nobody else shares */
  const F=P.face||{},X=F.extra||[],has=e=>X.includes(e),sk=P.skin,dk=shade(sk,.78),lt=shade(sk,1.12);
  const H=Object.assign({fw:.86,cw:.9,jw:.7,cl:0,chw:.3,brow:.3,eye:1,gap:1,nose:'straight',ns:1,mw:1,ear:1,cheek:0,mouth:'flat'},P.hd||{});
  const fw=R*H.fw,cw=R*H.cw,jw=R*H.jw,chY=y+25+H.cl,chw=R*H.chw;
  // face: forehead -> cheekbones -> jaw corner -> chin
  part(c,cc=>{cc.moveTo(x-fw,y-10);cc.quadraticCurveTo(x-cw*1.04,y+2,x-cw,y+9);cc.quadraticCurveTo(x-jw*1.08,chY-6,x-chw,chY);
    cc.quadraticCurveTo(x,chY+2.5,x+chw,chY);cc.quadraticCurveTo(x+jw*1.08,chY-6,x+cw,y+9);cc.quadraticCurveTo(x+cw*1.04,y+2,x+fw,y-10);cc.closePath();},
    has('pale')?shade(sk,1.06):sk,{box:[x-cw,y-10,2*cw,chY-y+12],hi:.16,lo:.26});
  // ears (cauliflower ears on the fighters: lumpy, darker, folded)
  [-1,1].forEach(s2=>{part(c,cc=>cc.ellipse(x+s2*cw*1.02,y+5,4.2*H.ear,6.5*H.ear,0,0,7),dk,{box:[x-cw-6,y-3,2*cw+12,16],lw:1.4});
    if(H.cauli){c.fillStyle=shade(sk,.62);[[0,-2],[.6,1.5],[-.4,3.5]].forEach(([a,b])=>{c.beginPath();c.arc(x+s2*(cw*1.02+a*2),y+5+b,1.8*H.ear,0,7);c.fill();});}});
  if(H.tough){
    // jaw muscles bulging at the corners, hollows under the cheekbones, a heavier neck
    c.fillStyle='rgba(255,255,255,.13)';[-1,1].forEach(s2=>{c.beginPath();c.ellipse(x+s2*jw*.92,chY-8,4,6,s2*.3,0,7);c.fill();});
    c.fillStyle='rgba(0,0,0,.16)';[-1,1].forEach(s2=>{c.beginPath();c.moveTo(x+s2*cw*.88,y+9);c.quadraticCurveTo(x+s2*cw*.6,y+13,x+s2*jw*.75,chY-11);c.lineTo(x+s2*jw*.95,chY-9);c.quadraticCurveTo(x+s2*cw*.95,y+14,x+s2*cw*.88,y+9);c.fill();});
  }
  // puffy cheeks or hollow ones
  if(H.cheek>0){c.fillStyle='rgba(255,255,255,.14)';[-1,1].forEach(s2=>{c.beginPath();c.ellipse(x+s2*cw*.58,y+11,5+3*H.cheek,4+2*H.cheek,0,0,7);c.fill();});}
  if(H.cheek<0){c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1.4;[-1,1].forEach(s2=>{c.beginPath();c.moveTo(x+s2*cw*.62,y+8);c.quadraticCurveTo(x+s2*cw*.5,y+14,x+s2*cw*.56,y+19);c.stroke();});}
  c.fillStyle='rgba(200,90,70,.16)';c.beginPath();c.ellipse(x-cw*.55,y+11,4.5,3,0,0,7);c.ellipse(x+cw*.55,y+11,4.5,3,0,0,7);c.fill();
  if(H.cl>3||H.jaw==='cleft'){c.strokeStyle=dk;c.lineWidth=1.2;c.beginPath();c.moveTo(x,chY-3.5);c.lineTo(x,chY-.5);c.stroke();}
  // facial hair
  if(P.stubble||has('stubble')||H.tough){c.fillStyle=H.tough?'rgba(50,35,28,.3)':'rgba(60,40,30,.22)';c.beginPath();c.moveTo(x-cw,y+11);c.quadraticCurveTo(x-jw*1.08,chY-6,x-chw,chY);c.quadraticCurveTo(x,chY+2.5,x+chw,chY);c.quadraticCurveTo(x+jw*1.08,chY-6,x+cw,y+11);c.closePath();c.fill();}
  if(P.beard){c.fillStyle=F.hair||P.hair;c.beginPath();c.moveTo(x-cw*1.04,y+2);c.quadraticCurveTo(x-jw*1.25-2,chY-2,x-chw-2,chY+4+H.cl*.3);c.quadraticCurveTo(x,chY+8+H.cl*.35,x+chw+2,chY+4+H.cl*.3);c.quadraticCurveTo(x+jw*1.25+2,chY-2,x+cw*1.04,y+2);
    c.lineTo(x+cw*.66,y+10);c.quadraticCurveTo(x,y+13,x-cw*.66,y+10);c.closePath();c.fill();
    c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1;for(let k=-3;k<=3;k++){c.beginPath();c.moveTo(x+k*4,chY-6);c.lineTo(x+k*4.4,chY+3);c.stroke();}}
  const ey=y+1.5,ex=7.4*H.gap,es=H.eye;
  // deep-set eyes: dark sockets the eyes sit in
  if(H.tough){c.fillStyle='rgba(40,20,20,.28)';[-1,1].forEach(s2=>{c.beginPath();c.ellipse(x+s2*ex,ey+.5,7.5*es,5.5*es,0,0,7);c.fill();});}
  // eyes
  const eyes=F.eyes||'wide',iris=eyes==='icy'?'#8fd3ff':(['#3b2a1a','#3a5f8a','#4a6b3a','#2a1d14','#6b4a2a'][(P.num||0)%5]);
  const eye=(cx,kind,side)=>{
    if(kind==='closed'||(kind==='wink'&&side>0)){c.strokeStyle='#1a1410';c.lineWidth=2;c.beginPath();c.arc(cx,ey,4*es,Math.PI*1.1,Math.PI*1.9,false);c.stroke();return;}
    const h=(kind==='wide'?4.6:kind==='narrow'?2.2:kind==='lidded'?2.8:kind==='small'?2.4:kind==='intense'?3.2:3.8)*es,w=(kind==='small'?3.4:5)*es;
    c.fillStyle='#fbfbf7';c.beginPath();c.ellipse(cx,ey,w,h,0,0,7);c.fill();
    c.save();c.beginPath();c.ellipse(cx,ey,w,h,0,0,7);c.clip();
    const ir=(kind==='intense'?2.1:2.7)*es;c.fillStyle=iris;c.beginPath();c.arc(cx+side*.4,ey+.3,ir,0,7);c.fill();
    c.fillStyle='#0b0b0b';c.beginPath();c.arc(cx+side*.4,ey+.3,ir*.5,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(cx+side*.4-1*es,ey-.8*es,.9*es,0,7);c.fill();
    if(kind==='lidded'){c.fillStyle=dk;c.fillRect(cx-w,ey-h,2*w,h*.9);}
    c.restore();
    c.strokeStyle='#1a1410';c.lineWidth=1.5;c.beginPath();c.ellipse(cx,ey,w,h,0,Math.PI*1.05,Math.PI*1.95);c.stroke();
    if(has('lashes')){c.lineWidth=1.1;[-1,0,1].forEach(k=>{c.beginPath();c.moveTo(cx+k*2.2+side*1.5,ey-h+.3);c.lineTo(cx+k*2.6+side*2.6,ey-h-1.8);c.stroke();});}
    if(has('darkcircles')){c.strokeStyle='rgba(80,60,90,.45)';c.lineWidth=1.6;c.beginPath();c.arc(cx,ey+h+.6,w*.8,.2,Math.PI-.2);c.stroke();}
  };
  if(has('blackeye')){c.fillStyle='rgba(90,40,110,.55)';c.beginPath();c.ellipse(x+ex,ey+.5,7.5*es,6*es,0,0,7);c.fill();}
  if(has('eyeblack')){c.fillStyle='#111';c.fillRect(x-ex-4.5,ey+4.5*es,9,2.4);c.fillRect(x+ex-4.5,ey+4.5*es,9,2.4);}
  if(has('warpaint')){c.fillStyle='rgba(60,120,210,.8)';[-1,1].forEach(s2=>{c.beginPath();c.moveTo(x+s2*(ex-5),ey+5);c.lineTo(x+s2*(ex+6),ey+4);c.lineTo(x+s2*(ex+5),ey+7.5);c.lineTo(x+s2*(ex-4),ey+8);c.closePath();c.fill();});}
  eye(x-ex,eyes,-1);eye(x+ex,eyes,1);
  if(H.tough||H.brow>.6){
    // a real brow shelf: skin that juts out over the eyes, lit on top, shadow underneath
    const by=ey-3.2*es+(H.tough?1.2:0),bwid=fw*1.02;
    c.fillStyle='rgba(0,0,0,.30)';c.beginPath();c.moveTo(x-bwid,by+1);c.quadraticCurveTo(x-ex,by+4.5,x,by+2.2);c.quadraticCurveTo(x+ex,by+4.5,x+bwid,by+1);c.lineTo(x+bwid,by-1);c.lineTo(x-bwid,by-1);c.closePath();c.fill();
    part(c,cc=>{cc.moveTo(x-bwid,by);cc.quadraticCurveTo(x-ex,by+3.2,x,by+1.2);cc.quadraticCurveTo(x+ex,by+3.2,x+bwid,by);cc.lineTo(x+bwid,by-7);cc.lineTo(x-bwid,by-7);cc.closePath();},sk,{box:[x-bwid,by-7,2*bwid,10],hi:.35,lo:.05,line:false});
    if(H.knit){c.strokeStyle=dk;c.lineWidth=1;c.beginPath();c.moveTo(x-1.5,by-5);c.lineTo(x-.8,by-.5);c.moveTo(x+1.5,by-5);c.lineTo(x+.8,by-.5);c.stroke();} // furrow between the brows
  }
  // brows: thickness follows the brow ridge
  const bc=F.hair||P.hair,brow=F.brow||'flat',bt=1+H.brow*.9;c.fillStyle=bc;
  const bw=(cx,a,lift,side)=>{c.save();c.translate(cx,ey-5.5*es-lift);c.rotate(a*side);c.beginPath();c.moveTo(-6,1.2*bt);c.quadraticCurveTo(0,-2.6*bt,6,0);c.lineTo(6,2.4*bt);c.quadraticCurveTo(0,0,-6,3.4*bt);c.closePath();c.fill();c.restore();};
  if(brow==='uni'){c.beginPath();c.moveTo(x-ex-6,ey-5);c.quadraticCurveTo(x,ey-8.5,x+ex+6,ey-5);c.lineTo(x+ex+6,ey-5+2.4*bt);c.quadraticCurveTo(x,ey-5.5+bt,x-ex-6,ey-5+2.4*bt);c.closePath();c.fill();}
  else if(brow==='angry'){bw(x-ex,.38,0,1);bw(x+ex,.38,0,-1);}
  else if(brow==='raised'){bw(x-ex,-.12,2.6,1);bw(x+ex,-.12,2.6,-1);}
  else if(brow==='one'){bw(x-ex,0,0,1);bw(x+ex,-.22,3.2,-1);}
  else if(brow==='wing'){bw(x-ex,-.25,1.2,1);bw(x+ex,-.25,1.2,-1);}
  else {bw(x-ex,.05,0,1);bw(x+ex,.05,0,-1);}
  // nose
  const nose=H.nose,ns=H.ns,ny=y+3;
  if(nose==='beak'){part(c,cc=>{cc.moveTo(x-1.5,ny-3);cc.quadraticCurveTo(x+7*ns,ny+3,x+3.5*ns,ny+10*ns);cc.quadraticCurveTo(x,ny+11*ns,x-3.5,ny+9*ns);cc.quadraticCurveTo(x-2,ny+3,x-1.5,ny-3);},dk,{box:[x-4,ny-3,11,14],lw:1.3});}
  else{const nw=(nose==='bulb'?6.2:nose==='button'?3.6:nose==='wide'?6.8:nose==='hook'?4.6:4.6)*ns,nh=(nose==='button'?6.5:nose==='long'?12:10)*Math.min(ns,1.3),bend=nose==='crooked'?2.6:0;
    c.fillStyle=dk;c.beginPath();c.moveTo(x-1,ny-3);c.quadraticCurveTo(x+2+bend+(nose==='hook'?3:0),ny+nh*.5,x+nw*.6+bend,ny+nh-2);c.lineTo(x+bend,ny+nh-2);c.closePath();c.fill();
    part(c,cc=>{cc.ellipse(x+bend*.6,ny+nh-2.2,nw*.62,nw*.48,0,0,7);},lt,{box:[x-nw,ny+nh-6,2*nw,8],lw:1.2,hi:.3,lo:.2});
    c.fillStyle=dk;c.beginPath();c.ellipse(x+bend*.6-nw*.62,ny+nh-1.2,nw*.32,nw*.3,0,0,7);c.ellipse(x+bend*.6+nw*.62,ny+nh-1.2,nw*.32,nw*.3,0,0,7);c.fill();
    c.fillStyle='rgba(40,20,15,.7)';c.beginPath();c.ellipse(x+bend*.6-nw*.32,ny+nh-.6,1.2,.8,0,0,7);c.ellipse(x+bend*.6+nw*.32,ny+nh-.6,1.2,.8,0,0,7);c.fill();
    c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(x+bend*.6-1,ny+nh-3.4,1.3*ns,.9*ns,0,0,7);c.fill();}
  // mouth: every player has his own base expression
  const my=Math.min(chY-8,y+16.5+H.cl*.35),mw=8*H.mw,m=H.mouth;
  const LIP='#2a1010',IN='#5a1414';c.lineCap='round';c.lineJoin='round';
  const teeth=(x0,x1,yy,h,gaps)=>{c.fillStyle='#fffdf2';c.fillRect(x0,yy,x1-x0,h);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.7;for(let t=x0+3;t<x1-1;t+=3){c.beginPath();c.moveTo(t,yy);c.lineTo(t,yy+h);c.stroke();}
    (gaps||[]).forEach(g=>{c.fillStyle='#3a1010';c.fillRect(x0+(x1-x0)*g-1.2,yy,2.6,h);});};
  const open=(pts,fn)=>{c.fillStyle=IN;c.beginPath();pts(c);c.fill();c.save();c.clip();fn&&fn();c.restore();c.strokeStyle=LIP;c.lineWidth=1.4;c.beginPath();pts(c);c.stroke();};
  const line=(fn,w)=>{c.strokeStyle='#3a1414';c.lineWidth=w||2;c.beginPath();fn(c);c.stroke();};
  const crease=(sx,a0,a1)=>{c.strokeStyle=dk;c.lineWidth=1.1;c.beginPath();c.arc(x+sx,my-.5,2,a0,a1);c.stroke();};
  switch(m){
    case 'cocky': open(cc=>{cc.moveTo(x-mw*.7,my+1);cc.quadraticCurveTo(x,my+2,x+mw,my-2.5);cc.quadraticCurveTo(x+mw*.6,my+5,x,my+5);cc.quadraticCurveTo(x-mw*.5,my+4.5,x-mw*.7,my+1);},()=>teeth(x-mw,x+mw,my-2.5,3,[]));crease(mw+1.5,Math.PI-.8,Math.PI+.6);break;
    case 'grimace': open(cc=>{cc.moveTo(x-mw,my);cc.lineTo(x+mw,my);cc.lineTo(x+mw*.9,my+4.5);cc.lineTo(x-mw*.9,my+4.5);cc.closePath();},()=>{teeth(x-mw,x+mw,my,2.3,[]);teeth(x-mw,x+mw,my+2.3,2.3,[]);});break;
    case 'gap': open(cc=>{cc.moveTo(x-mw*1.15,my-1.5);cc.quadraticCurveTo(x,my+1.5,x+mw*1.15,my-1.5);cc.quadraticCurveTo(x+mw*.8,my+4.5,x,my+5);cc.quadraticCurveTo(x-mw*.8,my+4.5,x-mw*1.15,my-1.5);},()=>{teeth(x-mw*1.2,x+mw*1.2,my-1.5,3.6,[.5]);});crease(-mw*1.3,-.6,.9);crease(mw*1.3,Math.PI-.9,Math.PI+.6);break;
    case 'smirk': line(cc=>{cc.moveTo(x-mw*.7,my+2);cc.quadraticCurveTo(x+1,my+2.8,x+mw*.8,my-.5);},1.9);crease(mw*.95,Math.PI-.8,Math.PI+.7);break;
    case 'lopsided': open(cc=>{cc.moveTo(x-mw*.6,my+2.2);cc.quadraticCurveTo(x+1,my+2.6,x+mw*.95,my-2.2);cc.quadraticCurveTo(x+mw*.7,my+3.5,x+1,my+4);cc.quadraticCurveTo(x-mw*.3,my+3.8,x-mw*.6,my+2.2);},()=>teeth(x-2,x+mw,my-2.2,2.6,[]));crease(mw*1.1,Math.PI-.8,Math.PI+.7);break;
    case 'tongue': line(cc=>{cc.moveTo(x-mw*.8,my+1);cc.quadraticCurveTo(x,my+3.5,x+mw*.8,my+1);});c.fillStyle='#d4566a';c.beginPath();c.ellipse(x+mw*.55,my+3.6,2.6,2,.4,0,7);c.fill();c.strokeStyle=LIP;c.lineWidth=.9;c.stroke();break;
    case 'manic': open(cc=>{cc.moveTo(x-mw*1.25,my-2.5);cc.quadraticCurveTo(x,my,x+mw*1.25,my-2.5);cc.quadraticCurveTo(x+mw,my+4.5,x,my+5);cc.quadraticCurveTo(x-mw,my+4.5,x-mw*1.25,my-2.5);},()=>{teeth(x-mw*1.3,x+mw*1.3,my-2.5,3.2,[]);teeth(x-mw*1.3,x+mw*1.3,my+2.6,2.4,[]);});crease(-mw*1.4,-.6,.9);crease(mw*1.4,Math.PI-.9,Math.PI+.6);break;
    case 'whistle': part(c,cc=>cc.ellipse(x+1,my+2,2.4,1.6,0,0,7),'#b8606a',{box:[x-2,my,6,4],lw:1.2});c.fillStyle=IN;c.beginPath();c.ellipse(x+1,my+2,1,.6,0,0,7);c.fill();break; // pursed, lips barely parted
    case 'frown': line(cc=>{cc.moveTo(x-mw*.85,my+3.5);cc.quadraticCurveTo(x,my-.5,x+mw*.85,my+3.5);},2.2);break;
    case 'buck': line(cc=>{cc.moveTo(x-mw*.7,my+1.5);cc.quadraticCurveTo(x,my+3,x+mw*.7,my+1.5);});c.fillStyle='#fffdf2';c.fillRect(x-2.8,my+1.6,2.6,3.6);c.fillRect(x+.2,my+1.6,2.6,3.6);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.8;c.strokeRect(x-2.8,my+1.6,5.6,3.6);break;
    case 'snarl': open(cc=>{cc.moveTo(x-mw*.9,my+1.5);cc.lineTo(x+1,my);cc.lineTo(x+mw,my-2.5);cc.lineTo(x+mw*.9,my+3.5);cc.lineTo(x-mw*.75,my+4);cc.closePath();},()=>teeth(x-mw,x+mw,my-2.5,2.8,[]));break;
    case 'serene': line(cc=>{cc.moveTo(x-mw*.6,my+1);cc.quadraticCurveTo(x,my+4,x+mw*.6,my+1);},1.8);break;
    case 'deadpan': line(cc=>{cc.moveTo(x-mw*.8,my+1.5);cc.lineTo(x+mw*.8,my+1.5);},1.8);c.fillStyle='rgba(150,70,60,.3)';c.beginPath();c.ellipse(x,my+3.6,4,1.2,0,0,7);c.fill();break;
    case 'roar': open(cc=>{cc.moveTo(x-mw*.9,my+1);cc.quadraticCurveTo(x,my-1.5,x+mw*.9,my+1);cc.quadraticCurveTo(x,my+5,x-mw*.9,my+1);},()=>{teeth(x-mw,x+mw,my-1.5,2.2,[]);teeth(x-mw,x+mw,my+2.4,2,[]);});break; // a growl through clenched teeth
    case 'busted': open(cc=>{cc.moveTo(x-mw,my-1);cc.quadraticCurveTo(x,my+1.5,x+mw,my-1);cc.quadraticCurveTo(x+mw*.7,my+4,x,my+4.2);cc.quadraticCurveTo(x-mw*.7,my+4,x-mw,my-1);},()=>teeth(x-mw,x+mw,my-1,3.2,[.25,.6,.75]));break;
    case 'scowl': line(cc=>{cc.moveTo(x-mw*.75,my+2.5);cc.lineTo(x-mw*.2,my+1.5);cc.lineTo(x+mw*.75,my+2.8);},2.4);c.strokeStyle=dk;c.lineWidth=1;c.beginPath();c.moveTo(x-mw*.95,my+.5);c.lineTo(x-mw*.85,my+4);c.moveTo(x+mw*.95,my+.5);c.lineTo(x+mw*.85,my+4);c.stroke();break;
    case 'pout': c.fillStyle='#b8606a';c.beginPath();c.ellipse(x,my+2.9,mw*.5,1.7,0,0,Math.PI);c.fill();line(cc=>{cc.moveTo(x-mw*.6,my+2.4);cc.quadraticCurveTo(x,my+1.4,x+mw*.6,my+2.4);},1.8);break; // closed, lower lip pushed out
    case 'chew': line(cc=>{cc.moveTo(x-mw*.5,my+2);cc.quadraticCurveTo(x+mw*.2,my+3.4,x+mw*.9,my+.5);});break;
    case 'stern': line(cc=>{cc.moveTo(x-mw*.7,my+2.2);cc.quadraticCurveTo(x,my+1.2,x+mw*.7,my+2.2);},2.2);break;
    case 'sidemouth': line(cc=>{cc.moveTo(x-mw*.3,my+1.8);cc.quadraticCurveTo(x+mw*.3,my+2.6,x+mw*.9,my+1);});break;
    case 'beam': open(cc=>{cc.moveTo(x-mw*1.1,my-1);cc.quadraticCurveTo(x,my+1,x+mw*1.1,my-1);cc.quadraticCurveTo(x+mw*.7,my+3.8,x,my+3.8);cc.quadraticCurveTo(x-mw*.7,my+3.8,x-mw*1.1,my-1);},()=>teeth(x-mw*1.1,x+mw*1.1,my-1,4,[]));crease(-mw*1.25,-.6,.9);crease(mw*1.25,Math.PI-.9,Math.PI+.6);break;
    case 'soft': line(cc=>{cc.moveTo(x-mw*.7,my+.5);cc.quadraticCurveTo(x,my+4,x+mw*.7,my+.5);},1.9);c.fillStyle='rgba(190,90,100,.35)';c.beginPath();c.ellipse(x,my+3.8,3.4,1.2,0,0,7);c.fill();break;
    case 'bite': line(cc=>{cc.moveTo(x-mw*.8,my+1);cc.quadraticCurveTo(x,my+2,x+mw*.8,my+1);});c.fillStyle='#fffdf2';c.fillRect(x-3.5,my+1.2,7,2);c.fillStyle='#b8606a';c.beginPath();c.ellipse(x,my+4,mw*.5,1.6,0,0,7);c.fill();break;
    case 'sneer': line(cc=>{cc.moveTo(x-mw*.8,my+2.2);cc.lineTo(x+mw*.1,my+2);cc.quadraticCurveTo(x+mw*.6,my+.2,x+mw*.85,my-1);});c.strokeStyle=dk;c.lineWidth=1;c.beginPath();c.moveTo(x+mw*.5,my-3);c.quadraticCurveTo(x+mw*.9,my-2,x+mw,my-.5);c.stroke();break;
    default: line(cc=>{cc.moveTo(x-mw*.8,my+1.5);cc.lineTo(x+mw*.8,my+1.2);});
  }
  if(P.mustache){c.fillStyle=F.hair||P.hair;c.beginPath();c.moveTo(x-10,my);c.quadraticCurveTo(x-6,my-5.5,x,my-3.5);c.quadraticCurveTo(x+6,my-5.5,x+10,my);c.quadraticCurveTo(x+5,my-2,x,my-1);c.quadraticCurveTo(x-5,my-2,x-10,my);c.fill();}
  // extras
  if(has('freckles')){c.fillStyle='rgba(165,85,45,.6)';[[-11,7],[-8.5,9],[-12.5,10],[9,7],[11.5,9.5],[7.5,10],[-4,8.5],[4.5,9]].forEach(([a,b])=>{c.beginPath();c.arc(x+a*H.cw/.9,y+b,.9,0,7);c.fill();});}
  if(has('scar')){c.strokeStyle='rgba(150,60,60,.8)';c.lineWidth=1.3;c.beginPath();c.moveTo(x-12,ey-8);c.lineTo(x-6,ey+8);c.stroke();c.lineWidth=.8;[0,1,2].forEach(k=>{const t=k/2.4+.15,px=x-12+6*t,py=ey-8+16*t;c.beginPath();c.moveTo(px-2,py+.5);c.lineTo(px+2,py-.5);c.stroke();});}
  if(H.stitches){c.strokeStyle='rgba(120,40,40,.85)';c.lineWidth=1.1;const sx=x+(H.stitches>0?ex+2:-ex-2),sy=ey-6;c.beginPath();c.moveTo(sx-5,sy-1);c.lineTo(sx+5,sy+1.5);c.stroke();
    c.strokeStyle='#1a1a1a';c.lineWidth=.9;for(let k=-2;k<=2;k++){c.beginPath();c.moveTo(sx+k*2.2-.6,sy-2.4+k*.25);c.lineTo(sx+k*2.2+.6,sy+2.4+k*.25);c.stroke();}}
  if(H.tape){c.save();c.translate(x+(H.nose==='crooked'?1.5:0),ny+5);c.fillStyle='#f4f1ea';c.fillRect(-7,-1.8,14,3.6);c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=.7;c.strokeRect(-7,-1.8,14,3.6);c.restore();}
  if(has('bandage')){c.save();c.translate(x+1,ny+4);c.rotate(-.5);c.fillStyle='#f2e2c4';c.fillRect(-6,-2,12,4);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.8;c.strokeRect(-6,-2,12,4);c.restore();}
  if(has('gum')){c.fillStyle='rgba(255,130,190,.92)';c.beginPath();c.arc(x+mw*.9,my+3,4.6,0,7);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(x+mw*.9-1.4,my+1.6,1.3,0,7);c.fill();}
  if(has('toothpick')){c.strokeStyle='#d9b27a';c.lineWidth=1.4;c.beginPath();c.moveTo(x+mw*.8,my+1.2);c.lineTo(x+mw*.8+9,my-2);c.stroke();}
  return {chY,jw,cw};
}
function head(c,K,P,x,y,view){
  const R=21;
  // neck guard
  const NW=11*((P.hd&&P.hd.neck)||1);part(c,rr(x-NW,y+14,2*NW,10,4),'#20242e',{box:[x-NW,y+14,2*NW,10],lw:1.6});
  if(view==='front'){
    if(P.braids){c.strokeStyle=P.hair;c.lineWidth=5;c.lineCap='round';[-1,1].forEach(s2=>{c.beginPath();c.moveTo(x+s2*R*.8,y+2);c.quadraticCurveTo(x+s2*R*1.1,y+18,x+s2*R*.9,y+34);c.stroke();});c.lineCap='butt';}
    const g=drawFace(c,P,x,y,R);
    // chin strap: along the jaw and under the chin, wherever this guy's chin is
    c.strokeStyle='#14161c';c.lineWidth=2.2;c.beginPath();c.moveTo(x-g.cw*.96,y+2);c.bezierCurveTo(x-g.cw*.92,g.chY-6,x-9,g.chY+3.5,x,g.chY+3.5);c.bezierCurveTo(x+9,g.chY+3.5,x+g.cw*.92,g.chY-6,x+g.cw*.96,y+2);c.stroke();
    c.fillStyle='#14161c';c.beginPath();c.ellipse(x,g.chY+3,4.5,2.2,0,0,7);c.fill();
  }else{
    c.fillStyle=shade(P.skin,.85);c.fillRect(x-7,y+12,14,6);c.fillStyle=P.hair;c.fillRect(x-9,y+10,18,4); // neck and a bit of hair under the helmet
  }
  // helmet shell: dome, brim, ear guards, vents, stripe. Bigger skull, bigger lid
  const SK=(P.hd&&P.hd.sk)||1;c.save();c.translate(x,y+4);c.scale(SK,SK);c.translate(-x,-y-4);
  if(view!=='front'){ // full helmet shell from behind, down to the ear guards
    part(c,cc=>{cc.moveTo(x-R-1,y+8);cc.lineTo(x-R-1,y-6);cc.bezierCurveTo(x-R,y-R-8,x+R,y-R-8,x+R+1,y-6);cc.lineTo(x+R+1,y+8);cc.quadraticCurveTo(x,y+14,x-R-1,y+8);},K.helm,{box:[x-R,y-R-8,2*R,R+20],hi:.32,lo:.25});
    c.fillStyle=K.helm2;c.fillRect(x-3,y-R-5,6,R+14);c.fillStyle='rgba(0,0,0,.3)';[-11,11].forEach(d=>{c.fillRect(x+d-1.2,y-12,2.4,8);});c.fillStyle='rgba(255,255,255,.85)';c.font='bold 7px Arial';c.textAlign='center';c.fillText(P.num,x+12,y+4);
  }else
  part(c,cc=>{cc.moveTo(x-R-1,y+4);cc.lineTo(x-R-1,y-6);cc.bezierCurveTo(x-R,y-R-8,x+R,y-R-8,x+R+1,y-6);cc.lineTo(x+R+1,y+4);cc.lineTo(x+R*.66,y+4);cc.lineTo(x+R*.7,y-10);cc.lineTo(x-R*.7,y-10);cc.lineTo(x-R*.66,y+4);},K.helm,{box:[x-R,y-R-8,2*R,R+12],hi:.32,lo:.25});
  c.fillStyle=K.helm2;c.beginPath();c.moveTo(x-3,y-R-5);c.bezierCurveTo(x-2,y-R-6,x+2,y-R-6,x+3,y-R-5);c.lineTo(x+3,y-11);c.lineTo(x-3,y-11);c.closePath();c.fill();
  c.fillStyle='rgba(0,0,0,.35)';[-12,12].forEach(d=>{c.beginPath();c.ellipse(x+d,y-R+1,3.2,1.6,d>0?.4:-.4,0,7);c.fill();});
  if(view==='front'){
    // visor
    if(P.visor){c.save();c.fillStyle=P.visor==='dark'?'rgba(14,18,30,.86)':'rgba(190,230,255,.32)';
      c.beginPath();c.moveTo(x-R*.8,y-9);c.lineTo(x+R*.8,y-9);c.quadraticCurveTo(x+R*.86,y+5,x+R*.66,y+6.5);c.lineTo(x-R*.66,y+6.5);c.quadraticCurveTo(x-R*.86,y+5,x-R*.8,y-9);c.closePath();c.fill();
      c.strokeStyle='rgba(150,170,200,.8)';c.lineWidth=1.3;c.stroke();c.fillStyle='rgba(255,255,255,.4)';c.fillRect(x-R*.55,y-7,8,1.8);c.restore();}
    c.fillStyle='#c9d1dd';[-1,1].forEach(s=>{c.beginPath();c.arc(x+s*R*.95,y+1,2.4,0,7);c.fill();});
    if(P.gol){ // goalie cage: full cage, or the half cage under a visor
      const t=P.visor?y+8:y-8,b=y+27,w=R*.74;c.lineCap='round';
      [['rgba(10,14,28,.7)',2.8],['#b8c2d0',1.5]].forEach(([col,lw])=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();
        [-w*.66,-w*.22,w*.22,w*.66].forEach(dx=>{c.moveTo(x+dx,t);c.lineTo(x+dx*.85,b);});
        (P.visor?[y+13,y+20]:[y-1,y+7,y+15,y+22]).forEach(yy=>{c.moveTo(x-w,yy);c.lineTo(x+w,yy);});
        c.moveTo(x-w,t);c.quadraticCurveTo(x-w*1.05,b-4,x,b+1);c.quadraticCurveTo(x+w*1.05,b-4,x+w,t);c.stroke();});
      c.lineCap='butt';
    }
  }
  c.restore();
}
function drawBody(c,K,P,view,ph,pose){
  pose=pose||'skate';
  const s=Math.sin(ph),bob=-2.5*Math.abs(Math.sin(ph))+ (pose==='skate'?0:0),feetY=238;
  const crouch=8; // knees bent, torso low like a real skater
  c.save();
  // shadow
  c.fillStyle='rgba(20,40,70,.22)';c.beginPath();c.ellipse(96,feetY+1,46,9,0,0,7);c.fill();
  const hipY=148+crouch+bob, sh=3*s; // shoulder sway
  let fl=[96-15-30*Math.max(0,s),feetY], fr=[96+15+30*Math.max(0,-s),feetY];
  const liftL=s>.75?(s-.75)*16:0, liftR=-s>.75?(-s-.75)*16:0;
  if(pose==='shot'){fl=[96-30,feetY];fr=[96+26,feetY];}
  const front=view==='front';
  // stick goes behind the body when he skates away
  const top=[96-20+sh,hipY-14],bot=[96+14+sh+6*s,hipY+6];
  const heel=pose==='shot'?[96+40,feetY-3]:[96+50+10*s,feetY-3],toe=pose==='shot'?[96+62,feetY-1]:[96+74+10*s,feetY-2]; // blade out wide, shaft at about 45 degrees
  const fp=pose&&pose.indexOf('fight')===0; // gloves dropped: no stick, bare fists
  if(!front&&!fp)stick(c,[top[0]+4,top[1]],heel,toe);
  leg(K,c,96-14,hipY,fl[0],fl[1],liftL);
  leg(K,c,96+14,hipY,fr[0],fr[1],liftR);
  // pants (breezers): wide, with a side stripe
  part(c,poly([[96-35,hipY-22],[96+35,hipY-22],[96+35+3*Math.max(0,-s),hipY+20],[96+20+6*Math.max(0,-s),hipY+28],[96+3,hipY+16],[96-3,hipY+16],[96-20-6*Math.max(0,s),hipY+28],[96-35-3*Math.max(0,s),hipY+20]]),K.pants,{box:[60,hipY-22,72,50]});
  c.fillStyle=K.pantsStripe;[-1,1].forEach(d=>{c.beginPath();c.moveTo(96+d*34,hipY-18);c.lineTo(96+d*30,hipY-18);c.lineTo(96+d*29,hipY+22);c.lineTo(96+d*34,hipY+19);c.closePath();c.fill();});
  // torso: shoulder pads make it broad, jersey hangs over the pants
  const shY=84+crouch+bob;
  if(!front){ // from behind his arms reach forward to the stick, so they go behind his back: only the shoulders and elbows show
    // elbows out to the side, forearms turning in and forward so the hands end up hidden in front of him
    arm(c,K,P,[96-34+sh,shY+4],[96-44+sh,shY+30],[96-20+sh,shY+44],false);arm(c,K,P,[96+34+sh,shY+4],[96+42+sh,shY+34],[96+18+sh,shY+50],false);
  }
  part(c,cc=>{cc.moveTo(96-38+sh,shY+6);cc.quadraticCurveTo(96-40+sh,shY-6,96-22+sh,shY-8);cc.lineTo(96+22+sh,shY-8);cc.quadraticCurveTo(96+40+sh,shY-6,96+38+sh,shY+6);cc.lineTo(96+33,hipY-12);cc.quadraticCurveTo(96,hipY-6,96-33,hipY-12);},K.jersey,{box:[56,shY-10,80,hipY-shY+10]});
  // yoke and hem stripes
  c.save();c.beginPath();c.moveTo(96-38+sh,shY+6);c.quadraticCurveTo(96-40+sh,shY-6,96-22+sh,shY-8);c.lineTo(96+22+sh,shY-8);c.quadraticCurveTo(96+40+sh,shY-6,96+38+sh,shY+6);c.lineTo(96+33,hipY-12);c.quadraticCurveTo(96,hipY-6,96-33,hipY-12);c.closePath();c.clip();
  c.fillStyle=K.yoke;c.beginPath();c.moveTo(56,shY-10);c.lineTo(136,shY-10);c.lineTo(136,shY+8);c.quadraticCurveTo(96,shY+16,56,shY+8);c.closePath();c.fill();
  c.fillStyle=K.stripe;c.fillRect(56,hipY-26,80,5);c.fillStyle=K.stripe2;c.fillRect(56,hipY-20,80,3);
  // fabric folds
  c.strokeStyle='rgba(0,0,0,.14)';c.lineWidth=1.6;[[-14,10],[12,14],[-2,20]].forEach(([dx,dy])=>{c.beginPath();c.moveTo(96+dx,shY+dy+6);c.quadraticCurveTo(96+dx+4,shY+dy+20,96+dx-2,shY+dy+34);c.stroke();});
  c.restore();
  c.lineWidth=2.2;c.strokeStyle=OUT;c.beginPath();c.moveTo(96-38+sh,shY+6);c.quadraticCurveTo(96-40+sh,shY-6,96-22+sh,shY-8);c.lineTo(96+22+sh,shY-8);c.quadraticCurveTo(96+40+sh,shY-6,96+38+sh,shY+6);c.lineTo(96+33,hipY-12);c.quadraticCurveTo(96,hipY-6,96-33,hipY-12);c.closePath();c.stroke();
  if(front){ // crest
    part(c,cc=>cc.arc(96+sh*.5,shY+28,11,0,7),K.crestBg,{box:[85,shY+17,22,22],lw:1.6});
    c.fillStyle=K.crestFg;c.font="bold 12px 'Arial Black', Arial";c.textAlign='center';c.fillText(K.crest,96+sh*.5,shY+33);
  }else{ // nameplate and big number
    c.fillStyle=K.num;c.font="bold 8px Arial";c.textAlign='center';c.fillText(P.name,96+sh,shY+4);
    c.font="bold 30px 'Arial Black', Arial";c.lineWidth=3;c.strokeStyle=K.numOut;c.strokeText(P.num,96+sh,shY+40);c.fillText(P.num,96+sh,shY+40);
  }
  // arms: upper arm, elbow pad, forearm into the gloves on the stick
  const shL=[96-34+sh,shY+4],shR=[96+34+sh,shY+4];
  // grip per the coaching tutorials: top hand in front of the body (not off to the side), hammer grip at the knob,
  // bottom hand loose about a forearm's length further down, thumbs pointing down the shaft, arms loose and away from the body
  const stTop=pose==='shot'?[96+4,hipY-42]:[96-8+sh,hipY-14]; // athletic: top hand low at the belt, out in front, not up at the chest
  const onStick=f=>[stTop[0]+(heel[0]-stTop[0])*f,stTop[1]+(heel[1]-stTop[1])*f];
  const gT=onStick(.06);let gB=onStick(.44);
  for(let f=.44;f>.15;f-=.02){const q=onStick(f);if(Math.hypot(q[0]-(96+34+sh),q[1]-(84+crouch+bob+4))<2*36-3){gB=q;break;}} // both hands on the stick: top hand at the knob, bottom hand reaching down the shaft
  // both arms the same length (two 34px bones), solved so the elbow lands where it has to.
  // top hand arm bends hard with the elbow flared out away from the body; bottom hand arm reaches nearly straight down
  const AL=36,ik=(sP,hP,out)=>{let dx=hP[0]-sP[0],dy=hP[1]-sP[1],d=Math.hypot(dx,dy);if(d>2*AL-1){hP[0]=sP[0]+dx/d*(2*AL-1);hP[1]=sP[1]+dy/d*(2*AL-1);dx=hP[0]-sP[0];dy=hP[1]-sP[1];d=2*AL-1;}
    const a=Math.acos(Math.min(1,d/(2*AL))),base=Math.atan2(dy,dx),ang=base+out*a;return [sP[0]+Math.cos(ang)*AL,sP[1]+Math.sin(ang)*AL];};
  const elL=ik(shL,gT.slice(),1),elR=ik(shR,gB.slice(),-1); // copies: the hands stay on the shaft even if the arm has to stretch
  // keep daylight between the top arm and the body
  // elbow out and DOWN, so the forearm angles down into the grip instead of lying flat across the chest (the mop look)
  elL[0]=Math.min(elL[0],shL[0]-17);elL[1]=Math.max(elL[1],shL[1]+30);
  if(fp&&front){
    // jersey pull: the near-side hand has a fistful of the other guy's sweater, the other fist cocked by the chin (or thrown)
    const d=pose.indexOf('R')>0?1:-1,thrown=pose.slice(-1)==='p';
    const shG=d>0?shR:shL,shP=d>0?shL:shR;
    const grab=[96+d*74,shY+16],grabEl=[96+d*52,shY+30];
    const fist=thrown?[96+d*70,shY-20]:[96-d*8,shY-14],fistEl=thrown?[96+d*30,shY-6]:[shP[0]-d*14,shY+24];
    arm(c,K,P,shG,grabEl,grab,true);arm(c,K,P,shP,fistEl,fist,true);
    [grab,fist].forEach(f=>{part(c,cc=>cc.arc(f[0],f[1],7.5,0,7),P.skin,{box:[f[0]-8,f[1]-8,16,16],lw:1.6,hi:.3,lo:.25});
      c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(f[0]-3,f[1]+k*2.6);c.lineTo(f[0]+3,f[1]+k*2.6);c.stroke();}});
    c.fillStyle=K.num;c.font="bold 8px Arial";c.textAlign='center';c.fillText(P.num,shL[0]+2,shL[1]+3);c.fillText(P.num,shR[0]-2,shR[1]+3);
  }else if(front){
    arm(c,K,P,shL,elL,gT,true);arm(c,K,P,shR,elR,gB,true);
    stick(c,stTop,heel,toe);
    const sd=Math.atan2(heel[1]-stTop[1],heel[0]-stTop[0]);
    const ga=(e,g)=>Math.atan2(e[1]-g[1],e[0]-g[0])-Math.PI/2; // cuff toward the elbow, fingers wrapped across the shaft
    // bottom hand: open palm behind the shaft, the shaft resting across it, thumb wrapped over the top
    glove(c,K,gB[0],gB[1],ga(elR,gB),'palm');
    c.save();c.beginPath();c.arc(gB[0],gB[1],12,0,7);c.clip();stick(c,stTop,heel,toe);c.restore();
    thumbOver(c,K,gB[0]-Math.cos(sd)*3,gB[1]-Math.sin(sd)*3,sd);
    glove(c,K,gT[0],gT[1],ga(elL,gT),'back');
    // shoulder numbers
    c.fillStyle=K.num;c.font="bold 8px Arial";c.textAlign='center';c.fillText(P.num,shL[0]+2,shL[1]+3);c.fillText(P.num,shR[0]-2,shR[1]+3);
  }else{

  }
  c.restore();
  return {neck:[96+sh,shY-6]};
}
// bigger head, smaller body: the body is drawn at BS around the skates, the head at HS on top of the neck
const BS=.74,HS=1.42;
function drawPlayer(c,K,P,view,ph,pose){
  const hs=P.hs||1,ws=P.ws||1;
  c.save();c.translate(96,238);c.scale(BS*ws,BS*hs);c.translate(-96,-238);
  const r=drawBody(c,K,P,view,ph,pose);c.restore();
  const nx=96+(r.neck[0]-96)*BS*ws,ny=238+(r.neck[1]-238)*BS*hs;
  c.save();c.translate(nx,ny);c.scale(HS,HS);head(c,K,P,0,-24,view==='front'?'front':'back');c.restore();
}
// ---------- player data: head proportions, builds, sleeves, ink ----------
const HD={"dash":{"sk":0.95,"fw":0.8,"cw":0.82,"jw":0.55,"cl":2,"chw":0.18,"brow":0.2,"eye":1.15,"gap":1,"nose":"button","ns":0.9,"mw":0.9,"ear":1,"cheek":0,"mouth":"cocky"},"buck":{"tough":1,"tape":1,"neck":1.2,"knit":1,"sk":1.05,"fw":0.9,"cw":0.95,"jw":0.9,"cl":4,"chw":0.45,"brow":0.7,"eye":0.85,"gap":1.05,"nose":"crooked","ns":1.2,"mw":1.1,"ear":1.1,"cheek":0,"mouth":"grimace"},"silk":{"sk":0.95,"fw":0.84,"cw":0.82,"jw":0.55,"cl":3,"chw":0.2,"brow":0.3,"eye":1,"gap":0.95,"nose":"straight","ns":0.95,"mw":0.85,"ear":0.9,"cheek":-1,"mouth":"smirk"},"tommy":{"sk":1.14,"fw":0.95,"cw":0.98,"jw":0.78,"cl":-2,"chw":0.35,"brow":0.2,"eye":1.25,"gap":1.05,"nose":"button","ns":1,"mw":1.15,"ear":1.2,"cheek":1,"mouth":"gap"},"paddy":{"sk":1,"fw":0.86,"cw":0.88,"jw":0.66,"cl":0,"chw":0.28,"brow":0.3,"eye":1,"gap":1,"nose":"button","ns":0.85,"mw":0.9,"ear":1.05,"cheek":0.5,"mouth":"lopsided"},"kai":{"neck":1.1,"sk":1.02,"fw":0.9,"cw":0.96,"jw":0.85,"cl":2,"chw":0.4,"brow":0.6,"eye":0.9,"gap":1,"nose":"wide","ns":1.1,"mw":1,"ear":1,"cheek":0,"mouth":"tongue"},"ricky":{"sk":0.92,"fw":0.78,"cw":0.8,"jw":0.52,"cl":5,"chw":0.15,"brow":0.2,"eye":1.35,"gap":1.1,"nose":"long","ns":1.2,"mw":1.2,"ear":1.3,"cheek":-1,"mouth":"manic"},"luca":{"sk":1.05,"fw":0.9,"cw":0.86,"jw":0.62,"cl":3,"chw":0.3,"brow":0.4,"eye":0.8,"gap":0.95,"nose":"long","ns":1.15,"mw":0.8,"ear":0.95,"cheek":0,"mouth":"whistle"},"wall":{"tough":1,"neck":1.35,"knit":1,"sk":1.16,"fw":1.0,"cw":1.05,"jw":1.0,"cl":3,"chw":0.55,"brow":1,"eye":0.75,"gap":1.1,"nose":"bulb","ns":1.3,"mw":1,"ear":1,"cheek":0,"mouth":"frown"},"reach":{"tough":1,"neck":1.0,"sk":0.9,"fw":0.78,"cw":0.8,"jw":0.62,"cl":9,"chw":0.3,"brow":0.5,"eye":0.85,"gap":0.9,"nose":"long","ns":1.4,"mw":1,"ear":1.35,"cheek":-1,"mouth":"buck"},"rip":{"tough":1,"stitches":1,"neck":1.15,"sk":1,"fw":0.88,"cw":0.9,"jw":0.8,"cl":2,"chw":0.35,"brow":0.8,"eye":0.9,"gap":1,"nose":"crooked","ns":1.1,"mw":1,"ear":1.1,"cheek":-1,"mouth":"snarl"},"deacon":{"tough":1,"neck":1.3,"sk":1.08,"fw":0.92,"cw":0.96,"jw":0.8,"cl":1,"chw":0.4,"brow":0.4,"eye":1,"gap":1,"nose":"wide","ns":1.2,"mw":1,"ear":1,"cheek":0.5,"mouth":"serene"},"mort":{"tough":1,"neck":1.1,"knit":1,"sk":1.1,"fw":0.8,"cw":0.78,"jw":0.6,"cl":7,"chw":0.28,"brow":0.6,"eye":0.9,"gap":0.95,"nose":"long","ns":1.3,"mw":0.9,"ear":1,"cheek":-1,"mouth":"deadpan"},"bo":{"tough":1,"cauli":1,"neck":1.45,"knit":1,"sk":0.95,"fw":0.95,"cw":1.12,"jw":1.1,"cl":2,"chw":0.6,"brow":0.9,"eye":0.7,"gap":1.05,"nose":"bulb","ns":1.5,"mw":1.2,"ear":0.9,"cheek":1.2,"mouth":"roar"},"hank":{"tough":1,"cauli":1,"tape":1,"stitches":-1,"neck":1.3,"knit":1,"sk":1.05,"fw":0.9,"cw":0.98,"jw":0.95,"cl":5,"chw":0.5,"brow":0.9,"eye":0.85,"gap":1,"nose":"crooked","ns":1.4,"mw":1.05,"ear":1.25,"cheek":0,"mouth":"busted"},"fritz":{"tough":1,"cauli":1,"neck":1.4,"knit":1,"sk":1.0,"fw":0.9,"cw":1.0,"jw":1.0,"cl":0,"chw":0.55,"brow":1.0,"eye":0.8,"gap":1.05,"nose":"bulb","ns":1.2,"mw":0.9,"ear":1,"cheek":0.4,"mouth":"scowl"},"octo":{"neck":1.15,"sk":1.12,"fw":0.95,"cw":0.95,"jw":0.8,"cl":1,"chw":0.38,"brow":0.7,"eye":1.0,"gap":1,"nose":"wide","ns":1.15,"mw":0.9,"ear":1,"cheek":0.6,"mouth":"pout"},"brick":{"neck":1.15,"sk":1.08,"fw":0.9,"cw":1.0,"jw":0.9,"cl":2,"chw":0.45,"brow":0.4,"eye":0.85,"gap":1.05,"nose":"bulb","ns":1.1,"mw":1,"ear":1,"cheek":1,"mouth":"chew"},"frida":{"sk":0.98,"fw":0.84,"cw":0.84,"jw":0.6,"cl":4,"chw":0.25,"brow":0.5,"eye":1.0,"gap":1,"nose":"straight","ns":1,"mw":0.9,"ear":0.9,"cheek":-1,"mouth":"stern"},"zero":{"sk":1.05,"fw":0.9,"cw":0.92,"jw":0.78,"cl":3,"chw":0.4,"brow":0.4,"eye":0.9,"gap":1,"nose":"straight","ns":1.1,"mw":0.95,"ear":1,"cheek":0,"mouth":"sidemouth"},"flam":{"sk":0.95,"fw":0.82,"cw":0.8,"jw":0.55,"cl":6,"chw":0.18,"brow":0.3,"eye":1.2,"gap":0.9,"nose":"beak","ns":1.05,"mw":1.1,"ear":1,"cheek":0,"mouth":"beam"},"mari":{"sk":0.95,"fw":0.82,"cw":0.84,"jw":0.58,"cl":1,"chw":0.25,"brow":0.2,"eye":1.15,"gap":1,"nose":"button","ns":0.9,"mw":0.85,"ear":0.9,"cheek":0.4,"mouth":"soft"},"lonnie":{"sk":1.0,"fw":0.9,"cw":0.95,"jw":0.75,"cl":0,"chw":0.35,"brow":0.3,"eye":1.1,"gap":1.08,"nose":"hook","ns":1.1,"mw":1.1,"ear":1.1,"cheek":0.6,"mouth":"bite"},"anne":{"sk":0.96,"fw":0.82,"cw":0.82,"jw":0.58,"cl":3,"chw":0.22,"brow":0.3,"eye":1.05,"gap":0.95,"nose":"straight","ns":0.95,"mw":0.9,"ear":0.9,"cheek":-0.5,"mouth":"sneer"}};
const BUILD={"dash":[70,175],"buck":[73,208],"silk":[69,168],"tommy":[71,184],"paddy":[71,178],"kai":[72,192],"ricky":[68,170],"luca":[72,182],"wall":[76,236],"reach":[79,226],"rip":[72,198],"deacon":[75,232],"mort":[77,242],"bo":[74,252],"hank":[75,238],"fritz":[71,228],"octo":[73,196],"brick":[72,212],"frida":[74,186],"zero":[75,204],"flam":[76,190],"mari":[70,170],"lonnie":[72,200],"anne":[71,176]};
const SHORT={wall:1,reach:1,deacon:1,mort:1,bo:1,hank:1,fritz:1,buck:1};       // all the enforcers but Rip, plus Bucky
const INK={wall:'tribal',reach:'tribal',deacon:'tribal',mort:'skull',bo:'skull',hank:'tribal',fritz:'skull',buck:'tribal',frida:'knot'};
function playerP(p){
  const f=p.face||{},b=BUILD[p.id]||[72,190],ht=b[0],wt=b[1];
  return {skin:SKINS[p.skin||0],hair:f.hair||'#2a1a10',face:f,beard:p.fh===2,mustache:p.fh===1,visor:p.visor||null,num:p.num,
    name:(p.name.split(' ').pop()||'').toUpperCase(),hd:HD[p.id]||{},hs:Math.pow(ht/72,2.4),ws:Math.pow((wt/ht/ht)/(190/72/72),1.1),
    tattoo:INK[p.id]||null,braids:(f.extra||[]).includes('braids'),gol:false};
}
function kitK(p,k){ // game kit (col, dark, stripe, numCol, pants, helm, helm2) to sprite colors
  const col=k.col,dark=k.dark||shade(col,.7),str=k.stripe||'#ffffff',pants=k.pants||shade(col,.35);
  const club=(p.club||'X').split(' ').pop()[0];
  return {short:!!SHORT[p.id],jersey:col,yoke:dark,sleeve:col,stripe:str,stripe2:shade(col,.75),pants:pants,pantsStripe:str,sock:col,sockStripe:str,sockStripe2:dark,
    glove:pants,gloveCuff:col,helm:k.helm||dark,helm2:k.helm2||col,num:k.numCol||'#fff',numOut:shade(col,.5),crestBg:str,crestFg:col,crest:club,
    pad:'#f4f4f2',padTrim:col};
}
// ---------- goalies: pads, blocker, catcher, paddle stick, chest protector under the sweater ----------
function goaliePad(c,K,x0,x1,x2,x3,top,bot){ // pad as a tapered slab, knee roll, trim bands
  part(c,poly([[x0,top],[x1,top],[x3,bot],[x2,bot]]),K.pad,{box:[Math.min(x0,x2),top,Math.max(x1,x3)-Math.min(x0,x2),bot-top],hi:.25,lo:.3});
  c.save();c.beginPath();c.moveTo(x0,top);c.lineTo(x1,top);c.lineTo(x3,bot);c.lineTo(x2,bot);c.closePath();c.clip();
  c.fillStyle=K.padTrim;[.3,.62].forEach(f=>{const y=top+(bot-top)*f;c.fillRect(Math.min(x0,x2)-2,y,60,5);});
  c.strokeStyle='rgba(0,0,0,.12)';c.lineWidth=1.2;for(let k=1;k<4;k++){const f=k/4;c.beginPath();c.moveTo(x0+(x1-x0)*f,top);c.lineTo(x2+(x3-x2)*f,bot);c.stroke();}
  c.restore();
  part(c,rr((x0+x2)/2-2,top+(bot-top)*.38,(x1-x0)+4,9,4),K.pad,{box:[x0,top,30,20],lw:1.6}); // knee roll
}
function drawGoalieBody(c,K,P,view,ph,pose){
  const feetY=238,hipY=150,front=view==='front',glove=pose==='glove';
  c.fillStyle='rgba(20,40,70,.22)';c.beginPath();c.ellipse(96,feetY+1,58,10,0,0,7);c.fill();
  // skates peeking under the pads
  skate(c,96-34,feetY,0);skate(c,96+34,feetY,0);
  // pads: wide stance, knees pinched in
  goaliePad(c,K,96-46,96-16,96-50,96-20,hipY+6,feetY-4);
  goaliePad(c,K,96+16,96+46,96+20,96+50,hipY+6,feetY-4);
  // pants
  part(c,poly([[96-40,hipY-24],[96+40,hipY-24],[96+42,hipY+14],[96+16,hipY+22],[96,hipY+12],[96-16,hipY+22],[96-42,hipY+14]]),K.pants,{box:[54,hipY-24,84,46]});
  // stick (paddle) from the blocker hand down to the ice in front of the pads
  const bh=[96+(front?44:-44),hipY-8];
  if(front){c.save();c.lineCap='round';c.strokeStyle=OUT;c.lineWidth=7;c.beginPath();c.moveTo(bh[0]-2,bh[1]-10);c.lineTo(96+16,hipY+40);c.stroke();
    c.lineWidth=12;c.beginPath();c.moveTo(96+16,hipY+40);c.lineTo(96+2,feetY-12);c.stroke();c.lineWidth=7;c.beginPath();c.moveTo(96+2,feetY-10);c.lineTo(96-30,feetY-4);c.stroke();
    c.strokeStyle='#2b2f38';c.lineWidth=4.6;c.beginPath();c.moveTo(bh[0]-2,bh[1]-10);c.lineTo(96+16,hipY+40);c.stroke();
    c.lineWidth=9.5;c.beginPath();c.moveTo(96+16,hipY+40);c.lineTo(96+2,feetY-12);c.stroke();
    c.strokeStyle='#f2f2f2';c.lineWidth=5;c.beginPath();c.moveTo(96+2,feetY-10);c.lineTo(96-30,feetY-4);c.stroke();c.restore();}
  // torso: chest protector makes the sweater huge
  const shY=78;
  part(c,cc=>{cc.moveTo(96-46,shY+8);cc.quadraticCurveTo(96-48,shY-8,96-24,shY-10);cc.lineTo(96+24,shY-10);cc.quadraticCurveTo(96+48,shY-8,96+46,shY+8);cc.lineTo(96+40,hipY-12);cc.quadraticCurveTo(96,hipY-4,96-40,hipY-12);},K.jersey,{box:[50,shY-10,92,hipY-shY]});
  c.save();c.beginPath();c.moveTo(96-46,shY+8);c.quadraticCurveTo(96-48,shY-8,96-24,shY-10);c.lineTo(96+24,shY-10);c.quadraticCurveTo(96+48,shY-8,96+46,shY+8);c.lineTo(96+40,hipY-12);c.quadraticCurveTo(96,hipY-4,96-40,hipY-12);c.closePath();c.clip();
  c.fillStyle=K.yoke;c.beginPath();c.moveTo(50,shY-10);c.lineTo(142,shY-10);c.lineTo(142,shY+8);c.quadraticCurveTo(96,shY+18,50,shY+8);c.closePath();c.fill();
  c.fillStyle=K.stripe;c.fillRect(50,hipY-28,92,5);c.fillStyle=K.stripe2;c.fillRect(50,hipY-22,92,3);
  c.strokeStyle='rgba(0,0,0,.14)';c.lineWidth=1.6;[[-18,14],[16,16],[0,26]].forEach(([dx,dy])=>{c.beginPath();c.moveTo(96+dx,shY+dy);c.quadraticCurveTo(96+dx+4,shY+dy+14,96+dx-2,shY+dy+28);c.stroke();});
  c.restore();
  if(front){part(c,cc=>cc.arc(96,shY+30,12,0,7),K.crestBg,{box:[84,shY+18,24,24],lw:1.6});c.fillStyle=K.crestFg;c.font="bold 13px 'Arial Black', Arial";c.textAlign='center';c.fillText(K.crest,96,shY+35);}
  else{c.fillStyle=K.num;c.font="bold 8px Arial";c.textAlign='center';c.fillText(P.name,96,shY+4);c.font="bold 32px 'Arial Black', Arial";c.lineWidth=3;c.strokeStyle=K.numOut;c.strokeText(P.num,96,shY+42);c.fillText(P.num,96,shY+42);}
  // arms: blocker on the stick side, catcher open on the other
  const shL=[96-42,shY+4],shR=[96+42,shY+4];
  const cat=front?(glove?[96-54,shY-6]:[96-58,hipY-20]):[96+58,hipY-20];
  const blk=front?bh:[96-50,hipY-8];
  if(!front){c.save();c.globalCompositeOperation='destination-over';}
  limb(c,(front?shL:shR)[0],(front?shL:shR)[1],cat[0]+(front?6:-6),cat[1]+(glove?8:-4),11,9.5,K.sleeve);
  limb(c,(front?shR:shL)[0],(front?shR:shL)[1],blk[0],blk[1]-6,11,9.5,K.sleeve);
  if(!front)c.restore();
  // catcher: big round mitt with the T web, cuff in team color
  c.save();c.translate(cat[0],cat[1]);
  part(c,cc=>cc.ellipse(0,0,17,15,-.3,0,7),K.pad,{box:[-17,-15,34,30],hi:.3,lo:.25});
  c.fillStyle=K.padTrim;c.beginPath();c.ellipse(0,0,10,8.5,-.3,0,7);c.fill();
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1.4;c.beginPath();c.moveTo(-10,-9);c.lineTo(-4,-2);c.moveTo(-14,-2);c.lineTo(-6,-5);c.stroke();
  part(c,rr(-8,10,18,7,3),K.padTrim,{box:[-8,10,18,7],lw:1.4});
  c.restore();
  // blocker: a board strapped to the stick hand
  c.save();c.translate(blk[0],blk[1]);c.rotate(-.12);
  part(c,rr(-11,-22,22,30,4),K.pad,{box:[-11,-22,22,30],hi:.3,lo:.28});
  c.fillStyle=K.padTrim;c.fillRect(-11,-12,22,5);c.fillRect(-11,-2,22,3);
  c.restore();
  return {neck:[96,shY-6]};
}
function drawPlayerAny(c,K,P,view,ph,pose){
  if(!P.gol)return drawPlayer(c,K,P,view,ph,pose);
  const hs=Math.min(1.12,P.hs||1),ws=Math.min(1.1,P.ws||1);
  c.save();c.translate(96,238);c.scale(BS*ws,BS*hs);c.translate(-96,-238);
  const r=drawGoalieBody(c,K,P,view,ph,pose);c.restore();
  const nx=96+(r.neck[0]-96)*BS*ws,ny=238+(r.neck[1]-238)*BS*hs;
  c.save();c.translate(nx,ny);c.scale(HS,HS);head(c,K,P,0,-24,view==='front'?'front':'back');c.restore();
}
// ---------- frame cache ----------
const RES=1.15,FR=12,CACHE=new Map();
function kitKey(k){return [k.col,k.dark,k.stripe,k.numCol,k.pants,k.helm,k.helm2].join(',');}
function frame(p,k,view,fi,pose,gol){ // gol: drawn in the net slot (pads and cage), whoever he is
  const key=p.id+'|'+kitKey(k)+'|'+view+'|'+fi+'|'+(pose||'')+'|'+(gol?1:0);
  let cv=CACHE.get(key);if(cv)return cv;
  cv=document.createElement('canvas');cv.width=Math.round(FW*RES);cv.height=Math.round(FH*RES);
  const c=cv.getContext('2d');c.scale(RES,RES);
  const P=Object.assign(playerP(p),k.visor!==undefined?{visor:k.visor}:{},{gol:!!gol});
  try{drawPlayerAny(c,kitK(p,k),P,view,fi/FR*Math.PI*2,pose);}catch(e){console.warn('sprite',p.id,e);}
  if(CACHE.size>420){const first=CACHE.keys().next().value;CACHE.delete(first);}
  CACHE.set(key,cv);return cv;
}
// the in-game player is about 72 units tall (feet at 0), so the 256px frame maps by this scale
const SC=.42; // a touch bigger than the old chibis so the detail reads on a phone
function drawOnIce(c,p,o,gol){
  const fi=gol?0:((Math.round(((o.ph||0)*.25)/(Math.PI*2)*FR)%FR)+FR)%FR;
  const pose=gol?(o.flash?'glove':''):(o.pose||(o.stick===false?'nostick':''));
  const img=frame(p,o,o.view==='back'?'back':'front',fi,pose,gol);
  c.save();if(!gol&&(o.flip||1)<0)c.scale(-1,1);
  c.drawImage(img,-96*SC,-238*SC,FW*SC,FH*SC);c.restore();
}
// head and shoulders for cards, intro panels and the Cup faces. (cx,cy) is the middle of the face, k the old portrait scale
function portrait(c,cx,cy,p,k,kit,noNum){
  const K=kitK(p,kit),P=playerP(p);
  c.save();c.translate(cx,cy);c.scale(k,k);
  // shoulders in the sweater
  part(c,cc=>{cc.moveTo(-42,50);cc.quadraticCurveTo(-42,22,-16,17);cc.lineTo(16,17);cc.quadraticCurveTo(42,22,42,50);},K.jersey,{box:[-42,17,84,33]});
  c.save();c.beginPath();c.moveTo(-42,50);c.quadraticCurveTo(-42,22,-16,17);c.lineTo(16,17);c.quadraticCurveTo(42,22,42,50);c.closePath();c.clip();
  c.fillStyle=K.yoke;c.beginPath();c.moveTo(-44,17);c.lineTo(44,17);c.lineTo(44,26);c.quadraticCurveTo(0,34,-44,26);c.closePath();c.fill();
  c.fillStyle=K.stripe;c.fillRect(-44,40,88,3);c.restore();
  if(!noNum){c.fillStyle=K.num;c.font="bold 10px 'Russo One'";c.textAlign='center';c.fillText(p.num,-27,36);}
  if(P.braids){c.strokeStyle=P.hair;c.lineWidth=6;c.lineCap='round';[-1,1].forEach(s=>{c.beginPath();c.moveTo(s*17,4);c.quadraticCurveTo(s*24,22,s*20,40);c.stroke();});}
  const sc=1.05;c.save();c.scale(sc,sc);head(c,K,P,0,-4,'front');c.restore();
  c.restore();
}
function fightHead(c,hx,hy,p,kit,hurt){ // the new head on the fight bodies, a touch bigger, with a wobble when rocked
  const K=kitK(p,kit),P=playerP(p);c.save();c.translate(hx,hy-4);if(hurt)c.rotate(.12);c.scale(1.18,1.18);head(c,K,P,0,0,'front');c.restore();
}
return {frame,drawOnIce,portrait,fightHead,playerP,kitK,drawPlayerAny,FW,FH};
})();
