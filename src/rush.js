/* ============ THE RUSH ============ */
const CD_FIRST=350,CD_STEP=520;
function drawLightTree(x,y,n,goFlash){
  const cols=['#3ee08a','#3ee08a','#ffd34d','#ff4457'];
  const w=108,h=26;
  ctx.fillStyle='#05080f';rr2(x-w/2,y-h/2,w,h,8);
  ctx.strokeStyle='#3a4a6e';ctx.lineWidth=2;ctx.strokeRect(x-w/2+1,y-h/2+1,w-2,h-2);
  for(let i=0;i<4;i++){
    const cx=x-39+i*26;
    const on=n===5?true:i<n;
    const col=n===5?'#3ee08a':cols[i];
    if(on){ctx.shadowColor=col;ctx.shadowBlur=n===5?22:16;}
    ctx.fillStyle=on?col:'#1a2236';
    ctx.beginPath();ctx.arc(cx,y,8.5,0,7);ctx.fill();
    ctx.shadowBlur=0;
    if(on){ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(cx-2.5,y-2.5,2.6,0,7);ctx.fill();}
  }
  if(n===5&&goFlash>0){ctx.globalAlpha=clamp(goFlash/300,0,1);ctx.fillStyle='#3ee08a';ctx.font="14px 'Russo One'";ctx.textAlign='center';ctx.fillText('GO!',x,y+h/2+15);ctx.globalAlpha=1;}
}
/* goalie scouting book (v0.11.1): every goal you score is filed under that goalie as a combo key
   (approach lane, deke side, deke count, shot side). Try the exact same combo on the same goalie later in the match and any
   goalie with READ 8+ stops it cold. Reset at the start of each match (runMatch). */
const goalieBook=new Map();
let lastCpuRoute=null,lastCpuPlan=null;
function playRush(att,useEnf,which,tut){
  return new Promise(res=>{
    const youAtt=att==='you';
    const DF=DIFFS[diff];
    const dirY=youAtt?-1:1;
    const netY=youAtt?RB.t+78:RB.b-78;
    // no goalie (two enforcer squad): the second enforcer stands in front of an empty net and plays the "goalie" slot as a shot blocker
    const DT=teams[other(att)], noG=!DT.gol;
    const E=DT.enf, G=DT.gol||DT.enf2;
    const A=useEnf?(teams[att][which||'enf']||teams[att].enf):teams[att].fin;  // every superstar has real SPD/DEKE/SHOT/GRIT now
    // slapper finishers (Bucky): the SHOT rating is his clapper. Hang back and wind up = full power; wristers in tight are only so-so.
    const slapper=!useEnf&&!!A.slapper, bigShot=useEnf||slapper, cpuBig=useEnf||(slapper&&chance(.7));
    const fire=onFire[att]?1:0;
    // ON FIRE: all four offensive stats double, 10 is still the max. Goons become Finishers with poor hands.
    const fm=fire?2:1;
    const spd=clamp(A.spd*fm,1,10),dek=clamp(A.dek*fm,1,10),sht=clamp(A.sht*fm,1,10),grt=clamp(A.grt*fm,1,10);
    const atkCol=youAtt?C.you:C.riv, atkDark=youAtt?C.youDark:C.rivDark;
    const defCol=youAtt?C.riv:C.you, defDark=youAtt?C.rivDark:C.youDark;
    // kits (v0.18.0): jerseys by mode, helmets and visors by player
    const KA=sideKit(A,att),KE=sideKit(E,other(att)),KG=sideKit(G,other(att));
    const st={
      phase:'ready',clock:12000,clockT:0,cdT:0,litN:0,goFlash:0,
      ax:RX.cx,ay:youAtt?RB.b-34:RB.t+34,avx:0,avy:0,axPrev:RX.cx,axVel:0,holdT:0,lastAng:null,stam:1,bursting:false,burstLock:false,
      puckOx:12,puckOy:dirY*14,weak:false,pokeSlow:0,
      ex:RX.cx,ey:youAtt?netY+96:netY-96,eState:'chase',eTele:0,lockX:0,lockY:0,eLungeT:0,eStumble:0,eCD:0,eDirX:0,eDirY:0,eRollT:0,eHold:0,eLastAng:null,
      gx:RX.cx,gy:noG?(youAtt?netY+34:netY-34):(youAtt?netY+14:netY-14),gPokeCD:900,gPokeT:300,auraOn:false,aura:0,shakeAmp:5,gLean:0,gDive:null,gWander:rnd()*6,
      controlled:'enf',behind:false,wrapT:0,
      shot:null,parts:[],floats:[],big:null,done:false,endT:0,out:null,shake:0,lamp:0,saveFlash:0,
      aiShootT:600,aiWeavePhase:rnd()*6,aiDekeT:0,aiDekes:0,aiLastDeke:0,aiEmerge:false,aiWrapSide:1,aiCornerT:0,
      aimLine:0,aimX:RX.cx,cpuAim:null,btnFlashS:0,btnFlashC:0,btnFlashP:0,pokeCD:0,gSmoT:0,aiForceOut:0,aiAnchorT:0,aiAnchorX:0,aiAnchorY:0,
    };
    /* tutorial steps pass tut: {title,text,freezeE,freezeA,slowA,noShootA,check(st)}. No shot clock, short countdown. */
    // CPU attack routes, depth from the net in px, x offset signed by the side he starts toward. A new one every attempt.
    if(!youAtt){
      const R={curl:[[110,250],[95,180],[-35,125]],drive:[[60,215],[40,150]],delay:[[105,275],[15,300],[-90,235],[-40,155]],
               cut:[[-85,235],[55,160]],direct:[]};
      let keys=Object.keys(R).filter(k=>k!==lastCpuRoute);
      if(cpuBig)keys=keys.filter(k=>k!=='delay');
      const k=pick(keys);lastCpuRoute=k;
      st.aiRoute=R[k].map(w=>[w[0],cpuBig?Math.max(w[1],170):w[1]]);st.aiWp=0;st.aiSide=chance(.5)?1:-1;st.aVx=0;st.aVy=0;
      /* v0.18.3 offense: every attempt the CPU picks a plan the way a person would, weighted by his stats, never the same plan twice running.
         snipe: get to a spot, shoot the open side. deke: drive the goalie, fake, shoot the other way. wrap: boost around the cage.
         speed: burst down a wing, cut to the middle. clapper (slapshot guys): wind up from range. */
      const W={snipe:1+sht/5,deke:.5+dek/4,wrap:.25+dek/9+spd/12,speed:.35+spd/6};
      if(cpuBig){W.clapper=3;W.deke*=.4;W.wrap*=.35;}
      if(lastCpuPlan&&W[lastCpuPlan])W[lastCpuPlan]*=.25;
      let tot=0;for(const q in W)tot+=W[q];let r=rnd()*tot;st.aiPlan='snipe';for(const q in W){r-=W[q];if(r<=0){st.aiPlan=q;break;}}
      lastCpuPlan=st.aiPlan;
      if(st.aiPlan==='wrap'||st.aiPlan==='speed')st.aiRoute=null; // these plans run their own path from the start
      st.aiStep=0;st.aiSettle=0;st.aiBoost=0;st.aiPounce=0;st.aiDekeN=0;st.aiDekeGoal=dek>=7&&chance(.5)?2:1;st.aiPatience=.7+rnd()*.7;
      st.aiSpot=[RX.cx+(rnd()*2-1)*(cpuBig?70:46),cpuBig?190+rnd()*50:95+rnd()*55];
    }
    st.halfD=Math.abs(st.ay-netY)*.5;st.gBite=0;st.gloveT=-1e9;st.gloveCD=0;st.btnFlashG=0;st.aiHoldShot=0;
    if(tut){st.clock=1e9;st.cdT=CD_FIRST+CD_STEP*2.6;st.tutDekes=0;st.tutPoke=0;st.tutBurstT=0;st.tutDeep=0;st.tutDrained=false;st.tutMarked=false;
      if(tut.startGoalie&&!youAtt&&!noG)st.controlled='gol';
      // tutorial live defense: the CPU runs a different real plan every rep
      if(tut.cpuPlan&&!youAtt){const pl=tut.cpuPlan;
        if(pl==='wrap'){st.aiPlan='wrap';st.aiRoute=null;st.aiHoldShot=99999;}
        else if(pl==='dangle'){st.aiPlan='deke';st.aiDekeGoal=2;st.aiHoldShot=2600;}
        else if(pl==='wide'){st.aiPlan='speed';st.aiRoute=null;st.aiHoldShot=2000;}
        else st.aiHoldShot=1300;}if(tut.freezeE&&youAtt){st.ex=RX.r-70;st.ey=netY+150;}}
    const maxV=(95+spd*8);
    const cpuAtkV=(72+spd*7)*DF.atkV;
    const eChaseV=youAtt?(62+E.chk*5.5)*DF.chase:(85+E.chk*7);
    const lungeV=(260+E.chk*14);
    const gManualV=noG?90+G.spd*12:120+G.rfx*9;
    const aRch=A.rch||5;
    function clutch(){return roundNum>=5||Math.max(score.you,score.cpu)>=3;}
    /* 1ON1 aura: once the shooter is past the enforcer and alone with the goalie, the goalie drains his shot and dekes.
       Strength = 1ON1 stat, boosted where that goalie owns the moment (Octavio everywhere, Sal up close, Johnny in the
       big moments, Maxi from far out and on the pipes). */
    function auraNow(){
      if(noG)return 0;
      const fd=frontDepth(), ed=dirY===-1?st.ey-netY:netY-st.ey;
      if(!(fd<ed-12))return 0;
      const d=dist2(st.ax,st.ay,RX.cx,netY), across=Math.abs(st.ax-RX.cx)/Math.max(26,fd);
      const t=G.ooType||'all';
      const m=t==='all'?1:t==='close'?(d<125?1.6:.7):t==='clutch'?(clutch()?1.7:.7):((d>200||across>1.2)?1.7:.7);
      return G.oo*.25*m;
    }
    const reach=18+E.rch*1.3;
    hint(youAtt?'Left stick skates (hold a direction to build speed). Right stick dekes. FLICK UP to shoot!':(noG?'Left stick moves. SWITCH swaps your two goons: one hunts, one blocks the empty net. FLICK to body check, POKE up close.':'Left stick moves. SWITCH swaps goon/goalie. FLICK the body check at him, or POKE up close.'));
    showBtns([]);
    if(tut)hint('');
    function finish(out,extra){
      if(st.done)return;st.done=true;st.out=out;st.extra=extra||{};st.endT=out==='goal'?1300:900;
      hint('');
    }
    const puckX=()=>st.ax+st.puckOx, puckY=()=>st.ay+st.puckOy;
    const frontDepth=()=>dirY===-1?st.ay-netY:netY-st.ay;
    function netClip(px,py){
      const hw=MOUTH_HALF+6;
      const y1=youAtt?netY-16:netY-2, y2=youAtt?netY+2:netY+16;
      if(px>RX.cx-hw&&px<RX.cx+hw&&py>y1&&py<y2){
        const dxL=px-(RX.cx-hw),dxR=(RX.cx+hw)-px,dyT=py-y1,dyB=y2-py;
        const m=Math.min(dxL,dxR,dyT,dyB);
        if(m===dxL)px=RX.cx-hw;else if(m===dxR)px=RX.cx+hw;
        else if(m===dyT)py=y1;else py=y2;
      }
      return [px,py];
    }
    /* camera target. attack: swing only in the outer lanes, recenter in the middle; near the net rise and zoom.
       defense: tighter, follows whoever you control (goon or goalie), swings as the shooter wraps around you. */
    function camTarget(){
      if(youAtt){
        const off=st.ax-RX.cx, lane=Math.abs(off);
        const x=Math.sign(off)*Math.max(0,lane-95)*.45;
        const n0=clamp(1-(frontDepth()-40)/160,0,1), near=n0*n0*(3-2*n0);
        return {x,rise:near*.35,zoom:1+near*.42,fx:lerp(st.ax,RX.cx,.5),fy:lerp(st.ay,netY,.45),tx:W/2,ty:H*.5,k:near*.8};
      }
      const cx=st.controlled==='gol'?st.gx:st.ex, cy=st.controlled==='gol'?st.gy:st.ey;
      return {x:clamp((st.ax-RX.cx)*.32,-70,70),rise:.1,zoom:1.25,fx:lerp(cx,st.ax,.3),fy:lerp(cy,st.ay,.3),tx:W/2,ty:H*.55,k:.85};
    }
    camFollow(camTarget(),0,true);
    function attackerLastDeke(){return youAtt?lastDekeAt():st.aiLastDeke;}
    function hitAttacker(){
      sfx.thud();st.shake=youAtt?420:260;st.shakeAmp=youAtt?9:5;spray(st.parts,st.ax,st.ay-20,'#fff',20);spray(st.parts,st.ax,st.ay-20,atkCol,8);
      if(navigator.vibrate){try{navigator.vibrate(youAtt?120:60)}catch(e){}}
      padRumble(youAtt?380:160,youAtt?1:.5);
      const justDeked=(Date.now()-attackerLastDeke())<650;
      const straight=!justDeked&&Math.abs(st.axVel)<55;
      let surviveP=clamp(.05+grt*.055,.05,.6);
      if(justDeked)surviveP*=.15;                       // caught mid-deke: cleaned out
      else if(straight)surviveP=clamp(.3+grt*.06,.3,.85); // squared up: usually fights through
      if(chance(surviveP)){
        st.weak=true;
        floatAdd(st,st.ax,st.ay-70,'FIGHTS THROUGH IT!','#ffd34d');
      }else{
        floatAdd(st,st.ax,st.ay-70,justDeked?'CAUGHT HIM MID-DEKE!':'FLATTENED!','#ff6b74');
        if(youAtt){st.shake=750;st.shakeAmp=15;}
        finish('flat');
      }
    }
    function pokeBattle(){
      // poke on the puck: strip it or he fights through, like real life
      if(chance(clamp(.5+E.chk*.04+E.rch*.015-grt*.03-dek*.025,.2,.9))){
        sfx.whoosh();spray(st.parts,puckX(),puckY(),'#9fe3ff',10);
        floatAdd(st,puckX(),puckY()-20,'POKE CHECK!','#9fe3ff');
        finish('poke');
      }else{
        sfx.whoosh();
        floatAdd(st,st.ax,st.ay-70,'FIGHTS THROUGH!','#ffd34d');
        st.pokeSlow=500;
      }
    }
    function shotMods(kind){
      const mods={shotD:0,readD:0,tags:[]};
      // controller goon rounds: a loaded slapper (pull back, snap up) earns the clapper bonus; an unloaded flick from range is a muffin
      const noWind=bigShot&&kind==='weak';
      if(noWind){mods.shotD-=3;mods.readD+=2;mods.tags.push('NO WINDUP');}
      const d=dist2(st.ax,st.ay,RX.cx,netY);
      if(d<110){mods.shotD+=useEnf?-1:1;mods.tags.push(useEnf?'HEAVY HANDS':'IN TIGHT');}
      if(d>240){if(bigShot){if(!noWind){mods.shotD+=2+Math.max(0,aRch-5)*.3;mods.readD-=1;mods.tags.push(slapper?(kind==='slap'?'LOADED CANNON!':'BUCKIN CLAPPER!'):(kind==='slap'?'LOADED CLAPPER!':'CLAPPER!'));}}
        else{mods.shotD-=2;mods.readD+=1;mods.tags.push('FROM RANGE');}}
      else if(slapper){mods.shotD-=3;mods.tags.push('JUST A WRISTER');}
      const across=Math.abs(st.ax-RX.cx), depth=Math.max(26,frontDepth());
      if(across/depth>1.5+aRch*.05){mods.shotD-=2;mods.tags.push('BAD ANGLE');}
      if(st.wrapT>0){mods.readD-=4;mods.shotD-=1;mods.tags.push('WRAPAROUND!');}
      if(dist2(st.ax,st.ay,st.ex,st.ey)<70){mods.shotD-=1;mods.tags.push('UNDER PRESSURE');}
      if(st.weak){mods.shotD-=3;mods.tags.push('HURTING');}
      const dk=youAtt?recentDekes():st.aiDekes;
      if(dk>0){mods.readD-=Math.min(2,dk)*2*(.6+dek*.06);mods.tags.push('TOE DRAG!');}
      const au=auraNow();
      if(au>0){mods.shotD-=au;mods.readD+=au*.5;if(au>=2)mods.tags.push(shortName(G).toUpperCase()+' 1ON1');}
      return mods;
    }
    function takeShot(latRatio,power,kind){
      if(st.phase!=='live')return;
      if(frontDepth()<8)return;
      const mods=shotMods(kind);
      // shooting off a deke: the puck pulled wide opens the angle toward that side, more if the deke just landed
      if(youAtt&&(sticks.R.active||Date.now()-lastDekeAt()<600)){
        const pull=clamp(st.puckOx/(22+dek*1.2),-1,1), fresh=Date.now()-lastDekeAt()<600?1.4:1;
        latRatio+=pull*(.18+dek*.025)*fresh;
      }
      let targetX=clamp(RX.cx+latRatio*120,RX.cx-MOUTH_HALF+6,RX.cx+MOUTH_HALF-6);
      const effShot=clamp(sht+mods.shotD+(power-1)*(bigShot?6:4),1,12);
      const edge=Math.abs(targetX-RX.cx)/MOUTH_HALF;
      const missP=clamp(.03+edge*.09+(power>1.15?.05:0)-effShot*.008,.02,.28);
      let outcome,bardown=false,comboKey=null,readIt=false;
      if(youAtt&&!noG){
        const fresh=Date.now()-lastDekeAt()<700, dSide=fresh?Math.sign(st.puckOx):0, dkN=Math.min(2,recentDekes());
        const tSide=targetX<RX.cx-18?'L':targetX>RX.cx+18?'R':'M', lane=st.ax<RX.cx-60?'L':st.ax>RX.cx+60?'R':'C';
        comboKey=[useEnf?'E':'F',lane,dSide,dkN,tSide,st.wrapT>0?'W':''].join('|');
        const book=goalieBook.get(G.id);
        readIt=G.red>=8&&!!book&&book.has(comboKey);
      }
      if(readIt){outcome='save';st.gDive=targetX;mods.tags.unshift('READ IT! SEEN THAT ONE');}
      else if(chance(missP)){outcome=chance(.5)?'post':'wide';}
      else{
        let saveP;
        if(noG){
          // empty net: only the net-front goon can stop it, by getting a body in the lane
          const dx=Math.abs(st.gx-targetX);
          saveP=dx<20?clamp(.42+G.rch*.03,.4,.75):dx<34?.2:.03;
          st.gDive=st.gx;
        }else if(!youAtt&&st.controlled==='gol'){
          const dx=Math.abs(st.gx-targetX);
          saveP=(dx<14?.92:dx<28?clamp(.55+G.rfx*.03,.55,.85):dx<46?clamp(.22+G.rfx*.02,.22,.45):.05+G.rfx*.008)*.7; // position alone; GLOVE timing adds the rest
          saveP-=Math.max(0,mods.shotD)*.02;
          saveP-=(effShot-5)*.015;
        }else{
          const effRead=clamp(G.red+mods.readD+(youAtt?DF.gRead:0),0,10);
          const guessed=chance(clamp(.18+effRead*.055,.08,.8));
          saveP=guessed?clamp(.9-(effShot-G.rfx)*.03,.6,.97):clamp(.45-(effShot-G.rfx)*.035,.1,.72);
          saveP+=edge>.7?-.06:0;
          st.gDive=targetX+(guessed?0:(chance(.5)?26:-26));
        }
        outcome=chance(clamp(saveP,.03,.97))?'save':'goal';
        if(outcome==='goal')bardown=(edge>.5&&chance(.25+edge*.3))||(power>1.15&&chance(.2));
        if(!noG&&!youAtt&&st.controlled==='gol')st.gDive=st.gx;
      }
      st.phase='shot';
      const px=puckX(),py=puckY();
      const tx=outcome==='wide'?(targetX<RX.cx?RX.cx-MOUTH_HALF-26:RX.cx+MOUTH_HALF+26):(outcome==='save'?lerp(targetX,st.gDive!=null?st.gDive:st.gx,.6):targetX);
      const ty=outcome==='save'?netY+(youAtt?16:-16):(outcome==='wide'?netY-dirY*6:netY+dirY*6);
      st.shot={comboKey,glove:(!youAtt&&!noG&&st.controlled==='gol'),gdx:Math.abs(st.gx-targetX),t0:Date.now(),x:px,y:py,x0:px,y0:py,tx,ty,fly:0,dur:clamp(dist2(px,py,tx,ty)/(420+power*220)*1000,170,560),pending:outcome,bardown,tags:mods.tags};
      if(mods.tags.length)floatAdd(st,st.ax,st.ay-80,mods.tags[0],C.gold);
      sfx.shot();
    }
    /* GLOVE: in net, tap GLOVE around the moment the puck arrives. The grace window grows with RFLX and READ,
       reach with REACH. A good glove turns a goal into a save; a glove that's way early is a whiff. */
    function gloveWin(){return 70+G.rfx*11+G.red*8;}
    function resolveShot(){
      if(st.shot.glove&&st.shot.pending!=='wide'&&st.shot.pending!=='post'){
        const arrive=st.shot.t0+st.shot.dur, diffT=Math.abs(st.gloveT-arrive), reachOK=st.shot.gdx<=40+G.rch*3;
        if(diffT<=gloveWin()&&reachOK){
          if(st.shot.pending==='goal'){st.shot.pending='save';st.gDive=st.shot.tx;}
          st.shot.gloveSave=true;
        }
      }
      const o=st.shot.pending;
      if(o==='goal'){
        st.lamp=900;
        if(st.shot.bardown){sfx.ping();setTimeout(()=>sfx.horn(),140);bigAdd(st,'BARDOWN!',C.gold);st.shot.tags.unshift('BARDOWN');}
        else{sfx.horn();}
        if(youAtt)sfx.cheer();
        if(youAtt&&st.shot.comboKey&&!practice){if(!goalieBook.has(G.id))goalieBook.set(G.id,new Set());goalieBook.get(G.id).add(st.shot.comboKey);}
        floatAdd(st,RX.cx,netY+dirY*-26,'GOAL!',youAtt?C.gold:'#ff6b74');
        finish('goal',{tags:st.shot.tags});
      }
      else if(o==='save'){st.saveFlash=600;sfx.ding();if(!youAtt)sfx.cheer();floatAdd(st,st.gx,st.gy-70,noG?'BLOCKED!':st.shot.gloveSave?'GLOVE SAVE!':'ROBBED!','#9fe3ff');if(st.shot.gloveSave)bigAdd(st,'GLOVE!',C.gold,700);finish('save');}
      else if(o==='post'){sfx.ping();bigAdd(st,'WESLEY PIPES!','#9fe3ff');finish('miss');}
      else{sfx.whoosh();floatAdd(st,RX.cx,netY+dirY*-20,'WIDE!','#8da3c7');finish('miss');}
    }
    /* skating speed: hold a direction to build up to cruising speed, then BURST.
       Phone: the burst kicks in on its own once you've held one direction for a beat.
       Controller: squeeze either trigger to burst whenever you want.
       Bursts run on a stamina meter (about 1.1s full), refill in about 2s, and need a third of a tank to restart. */
    const BURST=1.45, STAM_USE=1100, STAM_FILL=2200;
    const PHONE_BURST=1.3, PHONE_BURST_DELAY=900; // phone auto-burst is softer and kicks in later (controller trigger keeps 1.45)
    function burstOff(dt){if(st.bursting)st.bursting=false;st.stam=Math.min(1,st.stam+dt/STAM_FILL);if(st.stam>.35)st.burstLock=false;}
    function speedMult(dx,dy,dt,hk,ak){
      const mag=Math.sqrt(dx*dx+dy*dy);
      if(mag<.5){st[hk]=0;st[ak]=null;if(!(padOn&&padTrig>.3))st.burstNeedRelease=false;burstOff(dt);return .74;}
      const ang=Math.atan2(dy,dx);
      if(st[ak]!=null&&Math.abs(angDiff(ang,st[ak]))>.85)st[hk]=0;
      st[ak]=ang;st[hk]+=dt;
      const r=Math.min(1,st[hk]/650);
      const want=padOn?padTrig>.3:st[hk]>=PHONE_BURST_DELAY; // phone burst waits a bit longer than the cruise ramp
      // once the tank runs dry you have to let go of the burst (trigger, or the held direction on phone) before it fires again.
      // before v0.11.1 it re-fired by itself every time the tank refilled a third, replaying the whoosh over and over
      if(!want)st.burstNeedRelease=false;
      if(want&&!st.burstLock&&!st.burstNeedRelease&&st.stam>0){
        if(!st.bursting){st.bursting=true;if(Date.now()-(st.lastPushSfx||0)>900){st.lastPushSfx=Date.now();sfx.skate();}}
        st.stam=Math.max(0,st.stam-dt/STAM_USE);
        if(st.stam<=0){st.burstLock=true;st.bursting=false;st.burstNeedRelease=true;st.tutDrained=true;}
        return padOn?BURST:PHONE_BURST;
      }
      burstOff(dt);
      return .72+.34*r;
    }
    function holdMult(dx,dy,dt){return speedMult(dx,dy,dt,'holdT','lastAng');}
    function drawBurst(){
      const x=STICK_L.x-44,y=STICK_L.y-STICK_L.r-22,w=88;
      ctx.fillStyle='rgba(10,15,28,.7)';rr2(x-2,y-2,w+4,10,5);
      ctx.fillStyle=st.burstLock?'#ff4457':st.bursting?'#9fe3ff':C.gold;rr2(x,y,w*st.stam,6,3);
      ctx.fillStyle=st.bursting?'#9fe3ff':'rgba(207,228,255,.75)';ctx.font="9px 'Russo One'";ctx.textAlign='center';
      ctx.fillText(st.bursting?'BURST!':(padOn?'BURST [TRIGGER]':'BURST · HOLD A DIRECTION'),STICK_L.x,y-5);
    }
    function aiStreaks(){ // CPU attacker on a burst: streaks trail behind him (he skates toward the camera)
      if(!(st.aiBoost>0)||st.phase!=='live')return;
      const q=proj(st.ax,st.ay,20);ctx.strokeStyle='rgba(255,200,200,.7)';ctx.lineWidth=2;
      for(let i=0;i<5;i++){const o=(Date.now()/40+i*17)%30;const sx=q.x+(i-2)*9*q.s,sy=q.y-(40+o)*q.s;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx,sy-16*q.s);ctx.stroke();}
    }
    function burstStreaks(x,y){
      if(!st.bursting)return;
      const q=proj(x,y,20);ctx.strokeStyle='rgba(200,235,255,.7)';ctx.lineWidth=2;
      for(let i=0;i<5;i++){const o=(Date.now()/40+i*17)%30;const sx=q.x+(i-2)*9*q.s,sy=q.y+(10+o)*q.s;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx,sy+16*q.s);ctx.stroke();}
    }
    function enforcerAI(dt){
      if(tut&&tut.freezeE)return;
      if(st.eStumble>0){st.eStumble-=dt;return;}
      if(st.eCD>0)st.eCD-=dt;
      if(st.eState==='tele'){
        st.eTele-=dt;
        if(st.eTele<=0)startLunge(puckX(),puckY());
        return;
      }
      if(st.eState==='lunge'){lungeStep(dt);return;}
      const behindNet=frontDepth()<0;
      const tx=behindNet?RX.cx+(st.ax>RX.cx?60:-60):lerp(st.ax,RX.cx,.25);
      const ty=behindNet?netY-dirY*40:lerp(st.ay,netY,.3);
      const d=Math.max(1,dist2(st.ex,st.ey,tx,ty));
      st.ex+=(tx-st.ex)/d*eChaseV*dt/1000;st.ey+=(ty-st.ey)/d*eChaseV*dt/1000;
      if(!behindNet&&st.eCD<=0&&dist2(st.ex,st.ey,st.ax,st.ay)<58+reach){
        st.eRollT-=dt;
        if(st.eRollT<=0){
          st.eRollT=260;
          if(chance(DF.lungeP)){st.eState='tele';st.eTele=clamp(240+dek*18-E.chk*14,130,460)*DF.tele;}
        }
      }
    }
    function startLungeVec(nx,ny){
      st.eState='lunge';st.eLungeT=360;
      st.eDirX=nx;st.eDirY=ny;sfx.whoosh();
    }
    function startLunge(txp,typ){
      st.eState='lunge';st.eLungeT=360;st.lockX=txp;st.lockY=typ;
      const d=Math.max(1,dist2(st.ex,st.ey,txp,typ));
      st.eDirX=(txp-st.ex)/d;st.eDirY=(typ-st.ey)/d;sfx.whoosh();
    }
    function lungeStep(dt){
      st.eLungeT-=dt;
      st.ex+=st.eDirX*lungeV*dt/1000;st.ey+=st.eDirY*lungeV*dt/1000;
      if(dist2(st.ex,st.ey,st.ax,st.ay)<31){st.eState='chase';st.eCD=1300;st.eStumble=400;hitAttacker();return;}
      if(dist2(st.ex,st.ey,puckX(),puckY())<18){st.eState='chase';st.eCD=1300;st.eStumble=400;pokeBattle();return;}
      if(st.eLungeT<=0){st.eState='chase';st.eStumble=900;st.eCD=1200;floatAdd(st,st.ex,st.ey-70,'WHIFF!','#ffd34d');}
    }
    /* ---------- CPU attacker (v0.18.3) ---------- */
    const GW=noG?16:24; // how much net the goalie (or the net-front goon) covers either side of his body
    function netGaps(){const L=(st.gx-GW)-(RX.cx-MOUTH_HALF),R=(RX.cx+MOUTH_HALF)-(st.gx+GW);return {L,R};}
    function laneBlocked(){ // is your enforcer standing in the line from the puck to the net?
      const px=puckX(),py=puckY(),tx=RX.cx,ty=netY,vx=tx-px,vy=ty-py,l2=vx*vx+vy*vy||1;
      const k=clamp(((st.ex-px)*vx+(st.ey-py)*vy)/l2,0,1);
      return k>.08&&k<.92&&dist2(st.ex,st.ey,px+vx*k,py+vy*k)<22;
    }
    function aiSteer(tx,ty,dt,mult){
      // never path through the cage: if he is beside or behind it and the target is on the other side, go around the post first
      const fd=frontDepth(),tfd=dirY*(netY-ty),hw=MOUTH_HALF+30;
      if(fd<18&&tfd>18&&Math.abs(st.ax-RX.cx)<hw){tx=RX.cx+(st.ax>=RX.cx?1:-1)*(hw+8);ty=netY-dirY*Math.max(fd+30,10);}
      else if(fd>-4&&tfd<-4&&Math.abs(st.ax-RX.cx)<hw){tx=RX.cx+(st.ax>=RX.cx?1:-1)*(hw+8);ty=netY-dirY*Math.min(fd,6);}
      tx=clamp(tx,RX.l+30,RX.r-30);ty=clamp(ty,RB.t+18,RB.b-18);
      const d=Math.max(1,dist2(st.ax,st.ay,tx,ty));
      const v=cpuAtkV*(st.weak?.75:1)*(st.pokeSlow>0?.6:1)*(mult||1)*(d<26?.55+d/60:1);
      const turn=clamp(dt/(st.aiBoost>0?110:170),0,1);
      st.aVx=lerp(st.aVx||0,(tx-st.ax)/d*v,turn);st.aVy=lerp(st.aVy||0,(ty-st.ay)/d*v,turn);
      st.ax+=st.aVx*dt/1000;st.ay+=st.aVy*dt/1000;
      return d;
    }
    function aiDeke(){
      st.aiDekeT=520;st.aiDekes=Math.min(2,st.aiDekes+1);st.aiDekeN++;st.aiLastDeke=Date.now();
      const side=st.puckOx>0?-1:1;st.aiDekeDir=side;st.aiDekeX=st.ax+side*(26+dek*2.2);
      floatAdd(st,st.ax,st.ay-70,'DEKE','#ffd34d');sfx.whoosh();
    }
    function attackerAI(dt){
      if(st.aiDekeT>0)st.aiDekeT-=dt;if(st.aiBoost>0)st.aiBoost-=dt;if(st.aiSettle>0)st.aiSettle-=dt;
      const fd=frontDepth(),across=Math.abs(st.ax-RX.cx),angRatio=across/Math.max(26,fd),enfD=dist2(st.ax,st.ay,st.ex,st.ey);
      const hw=MOUTH_HALF+30;
      let tx=st.ax,ty=st.ay,mult=1,wantShot=false,power=1;
      const shootOK=()=>st.aiHoldShot<=0&&st.aimLine<=0&&st.phase==='live'&&fd>22;
      // --- opportunism, whatever the plan: an open net, or your goon whiffing, gets punished
      // out of position = the goalie is well off the line between the puck and the net (you dragged him, or he bit)
      const gIdeal=clamp(puckX(),RX.cx-MOUTH_HALF+GW-4,RX.cx+MOUTH_HALF-GW+4),gOff=Math.abs(st.gx-gIdeal);
      const reactOK=chance(clamp(dt/(260/DF.smart),0,1));
      if(st.aiPlan!=='wrap'||st.aiStep===0){
        if(gOff>34&&fd>22&&fd<210&&angRatio<1.25&&!laneBlocked()&&shootOK()&&reactOK){cpuShoot(1.05);return;}
        if(st.controlled==='enf'&&st.eStumble>0&&!st.aiPounce&&fd>60){st.aiPounce=1;st.aiRoute=null;st.aiBoost=700;}
      }
      if(st.aiPounce){
        // goon is down: straight to the slot with a burst and let it go
        tx=RX.cx+(st.ax>RX.cx?18:-18);ty=netY-dirY*78;mult=1.25;
        if(fd<150&&angRatio<1&&shootOK()){cpuShoot(1.05);st.aiPounce=0;return;}
        if(st.eStumble<=0&&fd>150)st.aiPounce=0;
      }else if(st.aiRoute&&st.aiWp<st.aiRoute.length){
        // entry: a real approach path (curl, drive, cut), curved
        const w=st.aiRoute[st.aiWp];tx=RX.cx+w[0]*st.aiSide;ty=netY-dirY*w[1];
        if(dist2(st.ax,st.ay,tx,ty)<46||fd<w[1]-30)st.aiWp++;
      }else if(st.aiPlan==='wrap'){
        const sd=st.aiSide,back=netY+dirY*(NET_D+28);
        const P=[[RX.cx+sd*(hw+18),netY-dirY*50],[RX.cx+sd*(hw+16),back],[RX.cx-sd*(hw+16),back],[RX.cx-sd*(MOUTH_HALF+34),netY-dirY*44]];
        const w=P[st.aiStep];tx=w[0];ty=w[1];
        if(st.aiStep>=1){mult=1.6;st.aiBoost=Math.max(st.aiBoost,120);} // boost around the cage
        // coming out the far side: tuck it in quick before the goalie gets across
        if(st.aiStep===3&&fd>3&&st.aimLine<=0){st.wrapT=700;st.aiPlan='snipe';st.aiSpot=[RX.cx-sd*40,90];st.aiSettled=true;st.aiHoldShot=0;cpuShoot(1.02,-sd,140);return;}
        if(dist2(st.ax,st.ay,tx,ty)<26){st.aiStep++;
          if(st.aiStep>=P.length){st.wrapT=700;st.aiPlan='snipe';st.aiSpot=[RX.cx-sd*30,80];
            if(st.aimLine<=0){st.aiHoldShot=0;cpuShoot(1.02,-sd);}return;}}
      }else if(st.aiPlan==='speed'){
        const sd=st.aiSide;
        if(st.aiStep===0){tx=RX.cx+sd*150;ty=netY-dirY*130;mult=1.45;st.aiBoost=Math.max(st.aiBoost,120);if(fd<160)st.aiStep=1;}
        else{tx=RX.cx-sd*25;ty=netY-dirY*82;mult=1.2;
          if(fd<140&&across<70&&shootOK())wantShot=true;}
      }else if(st.aiPlan==='deke'){
        if(st.aiDekeT>0){tx=st.aiDekeX;ty=st.ay+dirY*14;mult=1.3;}
        else{tx=RX.cx+Math.sin(st.clockT*.003+st.aiWeavePhase)*22;ty=netY-dirY*58;
          if(fd<115&&st.aiDekeN<st.aiDekeGoal&&across<80)aiDeke();
          else if(st.aiDekeN>=st.aiDekeGoal&&shootOK())wantShot=true;}
        if(enfD<70&&st.aiDekeT<=0&&st.aiDekeN<3&&fd>60)aiDeke(); // dangle the goon too
      }else{
        // snipe / clapper: get to a spot, settle, rip it to the open side
        const sp=st.aiSpot;tx=sp[0];ty=netY-dirY*sp[1];
        if(laneBlocked()){tx=st.ex+(st.ax>=st.ex?1:-1)*80;}         // step out of his lane
        if(st.aiPlan==='clapper'){power=1.15;}
        const near=dist2(st.ax,st.ay,tx,ty)<44||Math.abs(fd-sp[1])<30;
        if(near&&st.aiSettle<=0&&!st.aiSettled){st.aiSettled=true;st.aiSettle=(st.aiPlan==='clapper'?420:180)*st.aiPatience;}
        if(st.aiSettled&&st.aiSettle<=0&&shootOK()&&!laneBlocked())wantShot=true;
        if(enfD<75&&fd>60&&st.aiDekeT<=0&&chance(.5*DF.smart))aiDeke();
      }
      // nobody skates into the crease corners: slide back up to the slot
      if(st.aiPlan!=='wrap'&&fd<38&&across>MOUTH_HALF-14&&across<hw+10){tx=RX.cx+(st.ax>RX.cx?20:-20);ty=netY-dirY*90;if(angRatio<1.2&&fd>22&&shootOK())wantShot=true;}
      // the clock is running out: shoot from anywhere reasonable
      if(st.clock<2600&&fd>25&&fd<260&&angRatio<1.4&&shootOK())wantShot=true;
      // stuck guard: if he has not really moved for a beat, do something (shoot if he can, otherwise drive the slot)
      st.aiAnchorT+=dt;
      if(dist2(st.ax,st.ay,st.aiAnchorX,st.aiAnchorY)>30){st.aiAnchorT=0;st.aiAnchorX=st.ax;st.aiAnchorY=st.ay;}
      if(st.aiAnchorT>700){st.aiAnchorT=0;st.aiAnchorX=st.ax;st.aiAnchorY=st.ay;st.aiRoute=null;
        if(fd>25&&fd<230&&angRatio<1.1&&shootOK())wantShot=true;else{st.aiPlan='deke';st.aiDekeN=0;st.aiDekeGoal=1;}}
      if(st.aiHoldShot>0)st.aiHoldShot-=dt;
      if(wantShot){cpuShoot(power);}
      aiSteer(tx,ty,dt,mult);
      st.ax=clamp(st.ax,RX.l+16,RX.r-16);st.ay=clamp(st.ay,RB.t+16,RB.b-16);
      st.puckOx=lerp(st.puckOx,st.aiDekeT>0?st.aiDekeDir*(20+dek):(st.aiPlan==='wrap'&&st.aiStep>0?14:12)*(st.ax>RX.cx?(st.aiPlan==='wrap'&&st.aiStep>0?1:-1):(st.aiPlan==='wrap'&&st.aiStep>0?-1:1)),dt/(st.aiDekeT>0?70:160));st.puckOy=lerp(st.puckOy,dirY*14,dt/200);
    }
    function cpuShoot(powerMult,forceSide,quick){
      if(st.aimLine>0||st.phase!=='live')return;
      st.cpuAim={power:(.9+rnd()*.25)*powerMult};
      // pick the open side of the goalie, not the middle of him. Better shooters put it closer to the post.
      const g=netGaps();let side=forceSide||(g.L>g.R?-1:1);
      if(!forceSide&&Math.abs(g.L-g.R)<10&&chance(.35))side=-side;
      const gap=Math.max(6,side<0?g.L:g.R),edge=side<0?RX.cx-MOUTH_HALF:RX.cx+MOUTH_HALF;
      const err=(rnd()*2-1)*(12-sht)*2.2;
      st.aimX=clamp(edge-side*(gap*.4)+err,RX.cx-MOUTH_HALF+6,RX.cx+MOUTH_HALF-6);
      st.aimLine=quick||(200+G.red*42);
    }
    function fireCpuShot(){
      if(st.phase!=='live'||frontDepth()<10){st.cpuAim=null;return;}
      const lat=(st.aimX-RX.cx)/120;
      takeShot(lat,st.cpuAim?st.cpuAim.power:1);
      st.cpuAim=null;
    }
    function goalieAI(dt){
      st.gWander+=dt*.001;
      st.gBite*=Math.pow(.5,dt/420);
      const target=clamp(puckX()+Math.sin(st.gWander*2.2)*10+st.gBite,RX.cx-MOUTH_HALF-2,RX.cx+MOUTH_HALF+2);
      const v=(noG?(80+G.chk*8):(90+G.red*12))*DF.gTrack*(Math.abs(st.gBite)>4?1.8:1)*dt/1000;
      st.gx+=clamp(target-st.gx,-v,v);
      st.gLean=clamp((puckX()-st.gx)/60,-1,1);
    }
    function friendlyEnfAI(dt){
      if(st.eStumble>0){st.eStumble-=dt;return;}
      const tx=lerp(st.ax,RX.cx,.3),ty=lerp(st.ay,netY,.35);
      const d=Math.max(1,dist2(st.ex,st.ey,tx,ty));
      st.ex+=(tx-st.ex)/d*eChaseV*.65*dt/1000;st.ey+=(ty-st.ey)/d*eChaseV*.65*dt/1000;
      st.ey=Math.max(st.ey,RB.t+112);
    }
    function friendlyGolAI(dt){
      const target=clamp(puckX(),RX.cx-MOUTH_HALF-2,RX.cx+MOUTH_HALF+2);
      const v=(noG?(80+G.chk*8):(90+G.red*12))*.8*dt/1000;
      st.gx+=clamp(target-st.gx,-v,v);
    }
    function moveControlled(dt){
      const L=sticks.L;
      if(!L.active){st.eHold=0;burstOff(dt);return;}
      const fx=L.dx/60,fy=L.dy/60;
      if(st.controlled==='enf'&&st.eState==='chase'&&st.eStumble<=0){
        const m=speedMult(fx,fy,dt,'eHold','eLastAng');
        st.ex=clamp(st.ex+fx*(85+E.chk*7)*m*dt/1000,RX.l+16,RX.r-16);
        st.ey=clamp(st.ey+fy*(85+E.chk*7)*m*dt/1000,youAtt?RB.t+16:RB.t+112,RB.b-16);
      }else if(st.controlled==='gol'){
        const xr=noG?MOUTH_HALF+40:MOUTH_HALF+8, depth=noG?80:30, near=noG?16:6;
        st.gx=clamp(st.gx+fx*gManualV*dt/1000,RX.cx-xr,RX.cx+xr);
        const lo=dirY===1?netY-depth:netY+near, hi=dirY===1?netY-near:netY+depth;
        st.gy=clamp(st.gy+fy*(noG?gManualV:40)*dt/1000,Math.min(lo,hi),Math.max(lo,hi));
        st.gLean=clamp(fx*1.2,-1.2,1.2);
      }
    }
    scene={
      rBase(){return youAtt?STICK_R:STICK_D;},
      slapMode(){return youAtt&&bigShot;},
      hitStickMode(){return !youAtt&&st.controlled==='enf';},
      buttons(){
        if(youAtt)return null;
        const gl=(!noG&&st.controlled==='gol')?[{b:BTN_GLOVE,cb:()=>{if(scene&&scene.onGlove)scene.onGlove();}}]:[];
        if(st.phase==='shot')return gl;
        if(!(st.phase==='live'||st.phase==='ready'))return null;
        return [{b:BTN_SWITCH,cb:()=>{if(scene&&scene.onSwitch)scene.onSwitch();}},...gl,
                {b:BTN_POKE,cb:()=>{if(scene&&scene.onPoke)scene.onPoke();}}];
      },
      onGlove(){
        if(youAtt||noG||st.controlled!=='gol'||st.gloveCD>0)return;
        if(!(st.phase==='live'||st.phase==='shot'))return;
        st.gloveT=Date.now();st.gloveCD=550;st.btnFlashG=200;sfx.whoosh();
        st.gLean=clamp((st.shot?st.shot.tx-RX.cx:puckX()-st.gx)/30,-1.4,1.4);
      },
      onPoke(){
        if(youAtt||st.phase!=='live'||st.pokeCD>0)return;
        if(st.controlled==='gol'){
          st.pokeCD=700;st.btnFlashP=180;
          if(dist2(st.gx,st.gy-8,puckX(),puckY())<46){st.tutPoke=1;
            if(chance(clamp(.3+(noG?G.chk:G.pok)*.05-grt*.03,.2,.9))){
              sfx.whistle();spray(st.parts,puckX(),puckY(),'#9fe3ff',12);
              floatAdd(st,st.gx,st.gy-66,'POKED AWAY!','#9fe3ff');
              finish('smother');
            }else{sfx.whoosh();floatAdd(st,st.gx,st.gy-66,'SWIPES AT IT','#8da3c7');}
          }else{sfx.whoosh();floatAdd(st,st.gx,st.gy-66,'TOO FAR','#8da3c7');}
          return;
        }
        if(st.controlled!=='enf')return;
        if(st.eState!=='chase'||st.eStumble>0)return;
        st.pokeCD=700;st.btnFlashP=180;
        if(dist2(st.ex,st.ey,puckX(),puckY())<reach+30){st.tutPoke=1;pokeBattle();}
        else{sfx.whoosh();floatAdd(st,st.ex,st.ey-70,'POKE MISS','#8da3c7');st.eStumble=260;}
      },
      onTouch(side,x,y){},
      onDeke(){
        if(!youAtt||st.phase!=='live')return;
        st.tutDekes++;
        // past halfway, a deke pulls the goalie: he shifts toward the new puck side, further if he bites (DEKE vs READ)
        if(!noG&&frontDepth()<st.halfD){
          const bites=chance(clamp(.35+(dek-G.red)*.06,.1,.8));
          st.gBite=Math.sign(st.puckOx||1)*-1*(8+dek*1.2)*(bites?1.6:.7);
          if(bites)floatAdd(st,st.gx,st.gy-60,'GOALIE BIT!','#9fe3ff');
          if(Math.abs(st.gBite)>8)st.tutDeep++;
        }
        const dm=.55+dek*.07; // deke rating: how often the move makes the defender bite or get lost
        if(st.eState==='tele'&&chance(DIFFS[diff].biteP*dm)){st.eState='chase';st.eStumble=520;st.eCD=900;floatAdd(st,st.ex,st.ey-70,'BIT ON IT!','#9fe3ff');}
        else if(st.eState==='lunge'&&dist2(st.ex,st.ey,st.ax,st.ay)<95&&chance(clamp(dek*.06,0,.6))){st.eState='chase';st.eStumble=750;st.eCD=1100;floatAdd(st,st.ex,st.ey-70,'DANGLED HIM!','#9fe3ff');}
        else if(st.eState==='chase'&&dist2(st.ex,st.ey,st.ax,st.ay)<120&&chance(DIFFS[diff].biteP*.6*dm)){st.eStumble=400;floatAdd(st,st.ex,st.ey-70,'SHOOK HIM','#9fe3ff');}
      },
      onFlick(vx,vy,sp,kind){
        if(st.phase!=='live')return;
        if(youAtt){
          if(vy>-160)return;
          const lat=vx/Math.max(120,Math.abs(vy));
          takeShot(lat,kind==='slap'?1.25:kind==='weak'?.8:clamp(sp/900,.8,1.25),kind);
          return;
        }
        if(st.controlled!=='enf')return;
        if(st.eState!=='chase'||st.eStumble>0||st.eCD>0)return;
        st.btnFlashC=180;
        startLungeVec(vx/sp,vy/sp);
      },
      onSwitch(){
        if(youAtt)return;
        if(st.phase!=='live'&&st.phase!=='ready')return;
        st.controlled=st.controlled==='enf'?'gol':'enf';
        st.btnFlashS=180;sfx.ding();
        floatAdd(st,st.controlled==='enf'?st.ex:st.gx,(st.controlled==='enf'?st.ey:st.gy)-74,'YOU','#9fe3ff');
      },
      onCheck(){
        if(youAtt||st.phase!=='live'||st.controlled!=='enf')return;
        if(st.eState!=='chase'||st.eStumble>0||st.eCD>0)return;
        st.btnFlashC=180;
        startLunge(puckX(),puckY());
      },
      update(dt){
        if(practice&&(practiceExit||practiceSwap)&&!st.done){st.done=true;hint('');scene=null;res({out:'exit'});return;}
        st.clockT+=dt;
        camFollow(camTarget(),dt);
        if(st.btnFlashS>0)st.btnFlashS-=dt;if(st.btnFlashC>0)st.btnFlashC-=dt;if(st.btnFlashP>0)st.btnFlashP-=dt;if(st.pokeCD>0)st.pokeCD-=dt;
        if(st.pokeSlow>0)st.pokeSlow-=dt;
        if(st.done){
          st.endT-=dt;stepParts(st.parts,dt);
          if(st.lamp>0)st.lamp-=dt;if(st.saveFlash>0)st.saveFlash-=dt;
          if(st.endT<=0){scene=null;res({out:st.out,extra:st.extra||{},marked:!!st.tutMarked});}
          return;
        }
        if(st.phase==='ready'){
          // light tree: green, green, yellow, red, then GO
          st.cdT+=dt;
          const n=st.cdT<CD_FIRST?0:Math.min(5,1+Math.floor((st.cdT-CD_FIRST)/CD_STEP));
          if(n>st.litN){st.litN=n;
            if(n<=2||n===3)sfx.light();else if(n===4)sfx.lightRed();
            else{sfx.go();st.phase='live';st.goFlash=700;bigAdd(st,'GO!',C.gold,700);hint('');}
          }
          if(!youAtt)moveControlled(dt);
          stepParts(st.parts,dt);
          return;
        }
        if(st.goFlash>0)st.goFlash-=dt;
        if(st.gloveCD>0)st.gloveCD-=dt;if(st.btnFlashG>0)st.btnFlashG-=dt;
        if(st.phase==='shot'){
          st.shot.fly+=dt;const k=clamp(st.shot.fly/st.shot.dur,0,1);
          st.shot.x=lerp(st.shot.x0,st.shot.tx,k);st.shot.y=lerp(st.shot.y0,st.shot.ty,k);
          if(st.gDive!=null){st.gx=lerp(st.gx,st.gDive,clamp(dt/150,0,1));st.gLean=clamp((st.gDive-RX.cx)/34,-1.4,1.4);}
          if(k>=1)resolveShot();
          stepParts(st.parts,dt);if(st.shake>0)st.shake-=dt;
          return;
        }
        st.clock-=dt;
        if(st.clock<=0){sfx.whistle();floatAdd(st,st.ax,st.ay-70,'SHOT CLOCK!','#8da3c7');finish('clock');return;}
        const axBefore=st.ax;
        if(youAtt){
          const L=sticks.L;
          const fx=L.active?L.dx/60:0, fy=L.active?L.dy/60:0;
          const m=holdMult(fx,fy,dt);
          const v=maxV*(st.weak?.75:1)*(st.pokeSlow>0?.6:1)*m;
          st.avx=lerp(st.avx,fx*v,clamp(dt/110,0,1));st.avy=lerp(st.avy,fy*v,clamp(dt/110,0,1));
          st.ax+=st.avx*dt/1000;st.ay+=st.avy*dt/1000;
          const R=sticks.R;
          // deke reach grows with the DEKE stat: 24 at 1, about 34 at 10, so good dekers pull it wider
          const reachX=22+dek*1.2;
          const tx=R.active?clamp(R.dx*.5,-reachX,reachX):12, ty=R.active?clamp(R.dy*.4,-24,24):dirY*14;
          st.puckOx=lerp(st.puckOx,tx,clamp(dt/50,0,1));st.puckOy=lerp(st.puckOy,ty,clamp(dt/50,0,1));
          enforcerAI(dt);
          goalieAI(dt);
        }else{
          if(tut&&tut.noShootA){st.aiShootT=1e9;st.aimLine=0;}
          if(!(tut&&tut.freezeA))attackerAI(dt*((tut&&tut.slowA)||1));
          if(tut&&tut.noShootA){st.aimLine=0;}
          moveControlled(dt);
          if(st.controlled==='gol')friendlyEnfAI(dt);else friendlyGolAI(dt);
          if(st.controlled==='enf'&&st.eState==='lunge')lungeStep(dt);
          if(st.aimLine>0){st.aimLine-=dt;if(st.aimLine<=0)fireCpuShot();}
        }
        if(tut){if(st.bursting)st.tutBurstT+=dt;
          if(tut.check&&!st.done&&!st.tutMarked&&st.phase==='live'&&tut.check(st)){sfx.ding();if(tut.markOnly){st.tutMarked=true;bigAdd(st,'✓ NOW SHOOT',C.gold,900);}else{bigAdd(st,'✓',C.gold,700);finish('tut');}}}
        st.ax=clamp(st.ax,RX.l+18,RX.r-18);st.ay=clamp(st.ay,RB.t+16,RB.b-16);
        {const nb=netClip(st.ax,st.ay);st.ax=nb[0];st.ay=nb[1];}
        {const nb=netClip(st.ex,st.ey);st.ex=nb[0];st.ey=nb[1];}
        st.axVel=(st.ax-axBefore)/Math.max(1,dt)*1000;
        if(youAtt){
          const nowBehind=frontDepth()<0;
          if(st.behind&&!nowBehind)st.wrapT=700;
          st.behind=nowBehind;
        }
        const gd=dist2(puckX(),puckY(),st.gx,st.gy-8);
        if(st.gPokeCD>0)st.gPokeCD-=dt;
        // CPU goalie (or CPU net-front goon) reaches out with a poke check; grit fights through it
        if(youAtt&&st.gPokeCD<=0&&gd<50&&frontDepth()>0){
          st.gPokeT-=dt;
          if(st.gPokeT<=0){st.gPokeT=300;
            const pk=noG?G.chk:G.pok;
            if(chance(.22*DF.smart*(pk/10))){
              st.gPokeCD=1300;sfx.whoosh();
              if(chance(clamp(.3+pk*.05-grt*.035,.15,.85))){spray(st.parts,puckX(),puckY(),'#9fe3ff',12);floatAdd(st,st.gx,st.gy-66,'POKED AWAY!','#9fe3ff');finish(noG?'poke':'smother');return;}
              else{floatAdd(st,st.ax,st.ay-70,'FIGHTS THROUGH THE POKE','#ffd34d');st.pokeSlow=400;}
            }
          }
        }
        if(noG){st.gSmoT=0;}
        else if(gd<34&&(st.aSpd||0)<70)st.gSmoT+=dt;else st.gSmoT=0;
        if(!noG&&(gd<24||st.gSmoT>1100)){
          sfx.whistle();spray(st.parts,st.gx,st.gy-30,'#9fe3ff',12);
          floatAdd(st,st.gx,st.gy-66,'COVERED!','#9fe3ff');
          finish('smother');return;
        }
        if(st.wrapT>0)st.wrapT-=dt;
        {const au=auraNow();
          if(au>0&&!st.auraOn){st.auraOn=true;if(au>=1.5)floatAdd(st,st.gx,st.gy-74,shortName(G).toUpperCase()+' 1ON1','#b48cff');}
          else if(au===0)st.auraOn=false;}
        const _ad=Math.min(14,dist2(st.ax,st.ay,st.paX==null?st.ax:st.paX,st.paY==null?st.ay:st.paY));
        st.aPh=(st.aPh||0)+_ad;st.aSpd=_ad/Math.max(1,dt)*1000;st.paX=st.ax;st.paY=st.ay;
        st.ePh=(st.ePh||0)+Math.min(14,dist2(st.ex,st.ey,st.peX==null?st.ex:st.peX,st.peY==null?st.ey:st.peY));st.peX=st.ex;st.peY=st.ey;
        stepParts(st.parts,dt);
        if(st.shake>0)st.shake-=dt;
      },
      draw(){
        ctx.save();
        if(st.shake>0){const a=st.shakeAmp*clamp(st.shake/250,.35,1);ctx.translate((rnd()*2-1)*a,(rnd()*2-1)*a*.8);}
        crowdHype=lerp(crowdHype,st.lamp>0?1:(st.phase==='shot'?.55:.15),.05);
        drawArena3D();
        drawBoards3D();
        drawIce3D(netY,!youAtt);
        if(st.aimLine>0&&st.cpuAim){
          const a=proj(puckX(),puckY()),b=proj(st.aimX,netY,10);
          ctx.strokeStyle='rgba(255,70,80,'+(.3+.3*Math.sin(Date.now()/60))+')';ctx.lineWidth=2;ctx.setLineDash([7,6]);
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash([]);
        }
        // draw far-to-near (by y); the net is one of the layers so wraparounds and the goalie sort right
        // while dekeing, the stick and body follow the puck; otherwise they follow skating direction
        const dekeLean=st.phase!=='live'?0:youAtt?(sticks.R.active?clamp(st.puckOx/(22+dek*1.2),-1,1):0):(st.aiDekeT>0?clamp(st.puckOx/24,-1,1):0);
        const flipA=Math.abs(dekeLean)>.25?(dekeLean>0?1:-1):st.avx>8?1:st.avx<-8?-1:1;
        const ents=[
          {y:netY,draw:()=>drawNet3D(netY,!youAtt)},
          {y:st.gy,draw:()=>{
            if(noG)drawSkater3D(st.gx,st.gy,{...KG,p:G,skin:G.skin,fh:G.fh,num:G.num,view:youAtt?'front':'back',flip:st.ax>st.gx?1:-1,vx:0,ph:0});
            else{if(st.auraOn){const q=proj(st.gx,st.gy,30);ctx.save();ctx.globalAlpha=.25+.15*Math.sin(Date.now()/120);ctx.fillStyle='#b48cff';ctx.beginPath();ctx.ellipse(q.x,q.y+22*q.s,44*q.s,14*q.s,0,0,7);ctx.fill();ctx.restore();}
              drawGoalie3D(st.gx,st.gy,{...KG,p:G,skin:G.skin,num:G.num,braid:G.braid,view:youAtt?'front':'back'});}}},
          {y:st.ey,draw:()=>(!youAtt&&st.controlled==='enf'&&burstStreaks(st.ex,st.ey),0)||drawSkater3D(st.ex,st.ey,{...KE,p:E,skin:E.skin,fh:E.fh,num:E.num,view:youAtt?'front':'back',flip:st.ax>st.ex?1:-1,flash:st.eState==='tele',spin:st.eStumble>0?.5:0,ring:(!youAtt&&st.controlled==='enf')?'#9fe3ff':null,vx:0,ph:st.ePh||0})},
        ];
        if(st.out!=='flat'||st.endT>400)
          ents.push({y:st.ay,draw:()=>(youAtt?burstStreaks(st.ax,st.ay):aiStreaks(),0)||drawSkater3D(st.ax,st.ay,{...KA,p:A,skin:A.skin,fh:A.fh,num:A.num,view:youAtt?'back':'front',flip:flipA,fire:fire>0,spin:st.out==='flat'?(900-st.endT)/90:0,vx:youAtt?st.avx:0,lean:dekeLean,ph:st.aPh||0})});
        if(st.phase==='shot'&&st.shot){
          const k=clamp(st.shot.fly/st.shot.dur,0,1);
          const z=Math.sin(Math.PI*k)*10+(st.shot.pending==='goal'&&st.shot.bardown?k*26:k*8);
          ents.push({y:st.shot.y+.5,draw:()=>{
            const a=proj(st.shot.x0,st.shot.y0,3),b=proj(st.shot.x,st.shot.y,z);
            ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=3*b.s;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
            drawPuck3D(st.shot.x,st.shot.y,z,true);}});
        }else if(st.out!=='poke'){
          ents.push({y:puckY()+.5,draw:()=>drawPuck3D(puckX(),puckY(),0)});
        }
        ents.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());
        if(!youAtt&&st.controlled==='gol'){const q=proj(st.gx,st.gy);ctx.save();ctx.globalAlpha=.85;ctx.strokeStyle='#9fe3ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x,q.y+2*q.s,34*q.s,11*q.s,0,0,7);ctx.stroke();ctx.restore();}
        drawParts3D(st.parts);drawFloats3D(st,16);
        drawBig(st,16);
        if(st.phase==='shot'&&!youAtt&&!noG&&st.controlled==='gol')drawPanelBtn(BTN_GLOVE,padLabel('GLOVE','Y'),C.gold,st.btnFlashG,15);
        if(st.phase==='live'||st.phase==='ready'){
          drawWell(STICK_L,sticks.L,youAtt?'SKATE':'MOVE',C.you);
          drawBurst();
          if(youAtt)drawWell(STICK_R,sticks.R,(bigShot&&padOn?(padShot.loadT&&Date.now()-padShot.loadT<380?'LOADED! SNAP UP':'PULL BACK, SNAP UP = CLAPPER'):'DEKE · FLICK UP = SHOOT'),C.gold);
          else{
            drawPanelBtn(BTN_SWITCH,padLabel('SWITCH','B'),'#3a9bff',st.btnFlashS,15);
            drawWell(STICK_D,sticks.R,padOn?'PULL BACK, SNAP THROUGH':'BODY CHECK · FLICK',C.gold);
            if(padOn&&padHit.load!=null){const p=.5+.5*Math.sin(Date.now()/70);ctx.strokeStyle=C.gold;ctx.lineWidth=3;ctx.globalAlpha=.5+.5*p;
              ctx.beginPath();ctx.arc(STICK_D.x,STICK_D.y,STICK_D.r+6+p*4,0,7);ctx.stroke();ctx.globalAlpha=1;
              ctx.fillStyle=C.gold;ctx.font="11px 'Russo One'";ctx.textAlign='center';ctx.fillText('LOADED',STICK_D.x,STICK_D.y-STICK_D.r-14);}
            drawPanelBtn(BTN_POKE,padLabel('POKE','X'),'#9fe3ff',st.btnFlashP,15);
            if(!noG&&st.controlled==='gol')drawPanelBtn(BTN_GLOVE,padLabel('GLOVE','Y'),C.gold,st.btnFlashG,15);
            ctx.fillStyle='#8da3c7';ctx.font="11px 'Russo One'";ctx.textAlign='center';
            ctx.fillText('YOU ARE: '+(st.controlled==='enf'?'THE GOON':(noG?'NET FRONT':'THE GOALIE')),BTN_SWITCH.x+BTN_SWITCH.w/2,BTN_SWITCH.y-14);
          }
        }
        if(st.phase==='ready'){
          ctx.fillStyle='rgba(10,15,28,.4)';ctx.fillRect(0,0,W,H);
          // every round: who you are up against
          {const k=clamp(st.cdT/220,0,1);
            ctx.save();ctx.translate(W/2,H/2-58);ctx.scale(.7+.3*k,.7+.3*k);ctx.transform(1,0,-.12,1,0,0);
            ctx.globalAlpha=k;ctx.textAlign='center';ctx.font="34px 'Russo One'";
            const call=youAtt?(noG?'SCORE ON THE EMPTY NET':'SCORE ON '+shortName(G).toUpperCase()):'SHUT DOWN '+shortName(A).toUpperCase();
            ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=7;ctx.strokeText(call,0,0);
            ctx.fillStyle=youAtt?C.gold:'#9fe3ff';ctx.fillText(call,0,0);
            ctx.restore();ctx.globalAlpha=1;}
          ctx.fillStyle='#fff';ctx.textAlign='center';
          ctx.font="13px system-ui";ctx.fillStyle='#cfe4ff';
          if(youAtt){
            ctx.fillText(slapper?(padOn?shortName(A).toUpperCase()+' HAS A CANNON. Hang back, pull the right stick DOWN to wind up, snap it UP. His wrister in tight is just okay.':shortName(A).toUpperCase()+' HAS A CANNON. Hang back and rip a HARD flick from distance. His wrister in tight is just okay.'):useEnf?(padOn?'GOON ROUND. Hang back, pull the right stick all the way DOWN to wind up, then snap it UP for the clapper.':'GOON ROUND. Hang back and rip a HARD flick from distance: the clapper is your weapon.'):'Their net is at the top. Beat the goon, then flick the right stick UP to shoot.',W/2,H/2-16);
            ctx.fillText('Hold a direction to build speed. Skate behind the cage for a wraparound.',W/2,H/2+4);
          }else{
            ctx.fillText('Your net is at the bottom. BODY CHECK is a flick, right read or you whiff. POKE is the safe jab.',W/2,H/2-16);
            ctx.fillText('Tap SWITCH to guard the net yourself. The red dotted line is where he is aiming.',W/2,H/2+4);
          }
          if(youAtt){drawWell(STICK_L,sticks.L,'SKATE',C.you);drawBurst();drawWell(STICK_R,sticks.R,(bigShot&&padOn?(padShot.loadT&&Date.now()-padShot.loadT<380?'LOADED! SNAP UP':'PULL BACK, SNAP UP = CLAPPER'):'DEKE · FLICK UP = SHOOT'),C.gold);}
        }
        if(st.phase==='ready'||st.goFlash>0){
          // attacking: tree sits on the far glass behind their cage. defending: on the back of your own cage
          const lp=youAtt?proj(RX.cx,RB.t,BOARD_Z+26):proj(RX.cx,netY+NET_D+2,NET_H*.6+16);
          drawLightTree(lp.x,lp.y,st.phase==='ready'?st.litN:5,st.goFlash);
        }
        if(st.phase==='live')drawClock(st.clock);
        drawHUD();
        if(tut)drawTutCard(tut,youAtt);
        if(st.lamp>0){ctx.fillStyle=`rgba(255,30,40,${clamp(st.lamp/600,0,.4)})`;ctx.fillRect(0,0,W,H);}
        if(st.saveFlash>0){ctx.fillStyle=`rgba(80,180,255,${clamp(st.saveFlash/500,0,.3)})`;ctx.fillRect(0,0,W,H);}
        ctx.restore();
      }
    };
  });
}


/* ============ tutorial instruction card (top of the rink) ============ */
function wrapText(txt,maxW){const words=txt.split(' '),lines=[];let cur='';
  words.forEach(w=>{const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;}else cur=t;});if(cur)lines.push(cur);return lines;}
function drawTutCard(tut,bottom){
  const w=500,x=W/2-w/2;
  ctx.font="13px system-ui";
  const text=typeof tut.text==='function'?tut.text():tut.text;
  const lines=wrapText(text,w-28);
  const h=40+lines.length*17, y=bottom?H-h-10:32;  // offense: bottom so the net stays clear; defense: top
  ctx.fillStyle='rgba(8,12,24,.9)';rr2(x,y,w,h,12);
  ctx.strokeStyle=C.gold;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+12,y);ctx.arcTo(x+w,y,x+w,y+h,12);ctx.arcTo(x+w,y+h,x,y+h,12);ctx.arcTo(x,y+h,x,y,12);ctx.arcTo(x,y,x+w,y,12);ctx.closePath();ctx.stroke();
  ctx.fillStyle='#8da3c7';ctx.font="10px 'Russo One'";ctx.textAlign='right';ctx.fillText(tut.step||'',x+w-14,y+18);
  ctx.fillStyle=C.gold;ctx.font="17px 'Russo One'";ctx.textAlign='left';ctx.fillText(tut.title,x+14,y+22);
  ctx.fillStyle='#eaf2ff';ctx.font="13px system-ui";lines.forEach((l,i)=>ctx.fillText(l,x+14,y+42+i*17));
}
