/* ============ FIGHT ============ */
const crowd=[];for(let i=0;i<150;i++)crowd.push({x:rnd()*W,y:16+rnd()*72,c:['#2a3b61','#3b4f7d','#54648c','#223055'][i%4]});
const FC={x:422,y:232,r:148};
const BTN_F_DODGE={x:688,y:56,w:140,h:60};
const BTN_F_PARRY={x:688,y:132,w:140,h:60};
const BTN_F_PUNCH={x:688,y:208,w:140,h:96};
function playFight(opts){
  return new Promise(res=>{
    const P=opts.pKit,Cp=opts.cKit;
    const st={
      hpP:Math.round(14+P.chn*.9+P.grt*.9+(P.fin?0:4)),hpC:Math.round(14+Cp.chn*.9+Cp.grt*.9+(Cp.fin?0:4)),lastPT:0,
      maxP:0,maxC:0,dmgP:0,dmgC:0,
      px:FC.x-74,py:FC.y+8,cx:FC.x+74,cy:FC.y+8,
      t:20000,oppState:'idle',oppT:1100+rnd()*600,windT:0,windDur:0,haym:false,feint:false,
      pCD:0,vulnT:0,counterT:0,cJersey:0,aggr:1,circDir:chance(.5)?1:-1,
      pExt:0,cExt:0,pHurt:0,cHurt:0,pDown:0,cDown:0,shake:0,
      bf1:0,bf2:0,bf3:0,
      floats:[],parts:[],big:null,done:false,endT:0,winner:null,how:''
    };
    st.maxP=st.hpP;st.maxC=st.hpC;
    const pRange=()=>70+P.rch*2.4, cRange=()=>70+Cp.rch*2.4; // reach is range: Gus gets a couple inches on everyone
    const D=()=>dist2(st.px,st.py,st.cx,st.cy);
    hint('Move with the left stick. DODGE is safe. PARRY at the last instant pulls his jersey over his head.');
    showBtns([]);sfx.bell();
    function finish(winner,how){
      if(st.done)return;st.done=true;st.winner=winner;st.how=how;st.endT=1400;
      hint('');
      if(how==='ko'){if(winner==='p')st.cDown=.01;else st.pDown=.01;}
    }
    function dmgRoll(kit){let d=1+kit.pow*.4;if(chance(.12)){d+=3;return{d,crit:true}}return{d,crit:false}}
    // grit shrinks every punch taken; chin shrinks the big ones (clean shots, counters, haymakers, caught mid-windup)
    function taken(d,victim,big){d*=1-victim.grt*.03;if(big)d*=1.3-victim.chn*.06;return Math.max(1,Math.round(d));}
    function hitPlayer(mult){
      const r=dmgRoll(Cp);const d=taken(r.d*(mult||1),P,r.crit||(mult||1)>1.1);
      st.hpP-=d;st.dmgC+=d;st.pHurt=300;st.shake=220;sfx.punch();
      spray(st.parts,st.px,st.py-110,'#fff',8);
      floatAdd(st,st.px,st.py-152,r.crit?'CLEAN!':('-'+d),'#ff6b74');
      if(navigator.vibrate){try{navigator.vibrate(50)}catch(e){}}
      padRumble(140,.6);
      if(st.hpP<=0)finish('c','ko');
    }
    function hitCpu(mult,label){
      const r=dmgRoll(P);const d=taken(r.d*(mult||1),Cp,r.crit||(mult||1)>1.1);
      st.hpC-=d;st.dmgP+=d;st.cHurt=300;st.shake=220;sfx.punch();
      spray(st.parts,st.cx,st.cy-110,'#fff',8);
      floatAdd(st,st.cx,st.cy-152,label||(r.crit?'CLEAN!':('-'+d)),C.gold);
      if(st.hpC<=0)finish('p','ko');
    }
    function doDodge(){
      if(st.done)return;
      if(st.oppState==='wind'&&!st.feint){
        if(chance(clamp(.5+P.spd*.05,.5,.95))){
          st.oppState='recover';st.oppT=520;st.windT=0;st.counterT=680;
          floatAdd(st,st.px,st.py-152,'DODGED!','#9fe3ff');sfx.whoosh();st.pExt=0;
        }else{floatAdd(st,st.px,st.py-152,'TOO SLOW','#8da3c7');}
      }else{st.vulnT=450;floatAdd(st,st.px,st.py-152,'whiff','#8da3c7');sfx.whoosh();}
    }
    function doParry(){
      if(st.done)return;
      if(st.oppState==='wind'&&!st.feint&&st.windT<=120){
        st.oppState='jersey';st.cJersey=2600;st.windT=0;st.cExt=0;
        sfx.whoosh();sfx.ding();
        bigAdd(st,'JERSEY PULL!',C.gold,1500);
        floatAdd(st,st.cx,st.cy-152,'HE CANT SEE!','#9fe3ff');
      }else if(st.oppState==='wind'&&!st.feint){
        st.windT=0;st.oppState='recover';st.oppT=520;st.cExt=1;
        floatAdd(st,st.px,st.py-152,'PARRY EARLY','#8da3c7');
        hitPlayer(1.15);
      }else{st.vulnT=500;floatAdd(st,st.px,st.py-152,'GRABBED AIR','#8da3c7');sfx.whoosh();}
    }
    function doPunch(){
      if(st.done||st.pCD>0)return;
      st.pCD=520/P.fast;st.pExt=1;
      const spam=Date.now()-st.lastPT<650;st.lastPT=Date.now();
      if(D()>pRange()){floatAdd(st,st.px,st.py-152,'OUT OF RANGE','#8da3c7');sfx.whoosh();return;}
      if(st.cJersey>0){
        st.dmgP+=st.hpC;st.hpC=0;st.cHurt=400;st.shake=320;
        sfx.punch();sfx.thud();spray(st.parts,st.cx,st.cy-110,'#fff',18);
        bigAdd(st,'LIGHTS OUT!','#ff6b74',1500);
        finish('p','ko');return;
      }
      if(st.counterT>0){st.counterT=0;const r=dmgRoll(P);const d=taken(r.d+2,Cp,true);st.hpC-=d;st.dmgP+=d;st.cHurt=300;st.shake=240;sfx.punch();spray(st.parts,st.cx,st.cy-110,'#fff',10);floatAdd(st,st.cx,st.cy-152,'COUNTER -'+d,C.gold);if(st.hpC<=0)finish('p','ko');return;}
      if(st.oppState==='wind'&&!st.feint){
        if(chance(.8)){st.oppState='recover';st.oppT=600;st.windT=0;hitCpu(1.25,'CAUGHT HIM!');}
        else floatAdd(st,st.cx,st.cy-152,'BLOCKED','#8da3c7');
        return;
      }
      // a smaller Finisher just mashing punch: the big man shrugs it off, more often the grittier he is
      if(spam&&P.fin&&!Cp.fin&&chance(clamp(Cp.grt*.06,0,.6))){floatAdd(st,st.cx,st.cy-152,'SHRUGS IT OFF','#8da3c7');sfx.thud();return;}
      if(chance(clamp(.4+P.spd*.035-Cp.spd*.02,.25,.8)))hitCpu(1);
      else{floatAdd(st,st.cx,st.cy-152,'BLOCKED','#8da3c7');if(chance(.4))setTimeout(()=>{if(!st.done&&D()<cRange()){st.cExt=1;hitPlayer(.8);}},180);}
    }
    function keepIn(which){
      const me=which==='p'?{x:st.px,y:st.py}:{x:st.cx,y:st.cy};
      const ox=which==='p'?st.cx:st.px, oy=which==='p'?st.cy:st.py;
      let dx=me.x-FC.x,dy=me.y-FC.y;const d0=Math.sqrt(dx*dx+dy*dy);
      if(d0>FC.r-14){const k=(FC.r-14)/d0;me.x=FC.x+dx*k;me.y=FC.y+dy*k;}
      const ddx=me.x-ox,ddy=me.y-oy,dd=Math.max(1,Math.sqrt(ddx*ddx+ddy*ddy));
      if(dd<44){me.x=ox+ddx/dd*44;me.y=oy+ddy/dd*44;}
      if(which==='p'){st.px=me.x;st.py=me.y;}else{st.cx=me.x;st.cy=me.y;}
    }
    function cpuMove(dt){
      if(st.oppState==='jersey'){
        st.cx+=Math.sin(Date.now()/90)*.6;st.cy+=Math.cos(Date.now()/110)*.4;
      }else{
        const d=Math.max(1,D()),want=cRange()-14;
        let mx=0,my=0;
        if(d>want+8){mx=(st.px-st.cx)/d;my=(st.py-st.cy)/d;}
        else if(d<want-18){mx=(st.cx-st.px)/d;my=(st.cy-st.py)/d;}
        const pang=Math.atan2(st.cy-st.py,st.cx-st.px);
        mx+=Math.cos(pang+Math.PI/2)*st.circDir*.35;my+=Math.sin(pang+Math.PI/2)*st.circDir*.35;
        st.cx+=mx*54*dt/1000;st.cy+=my*54*dt/1000;
      }
      keepIn('c');
    }
    scene={
      buttons(){
        if(st.done)return null;
        return [{b:BTN_F_DODGE,cb:()=>{st.bf1=160;doDodge();}},
                {b:BTN_F_PARRY,cb:()=>{st.bf2=160;doParry();}},
                {b:BTN_F_PUNCH,cb:()=>{st.bf3=160;doPunch();}}];
      },
      onDodge(){doDodge();},
      onParry(){doParry();},
      onPunch(){doPunch();},
      update(dt){
        if(st.done){
          st.endT-=dt;stepParts(st.parts,dt);if(st.shake>0)st.shake-=dt;
          if(st.winner==='c'&&st.how==='ko')st.pDown=Math.min(1,st.pDown+dt/500);
          if(st.winner==='p'&&st.how==='ko')st.cDown=Math.min(1,st.cDown+dt/500);
          if(st.endT<=0){scene=null;res({winner:st.winner,how:st.how});}
          return;
        }
        st.t-=dt;
        if(st.bf1>0)st.bf1-=dt;if(st.bf2>0)st.bf2-=dt;if(st.bf3>0)st.bf3-=dt;
        if(st.t<=0){sfx.bell();finish(st.dmgP===st.dmgC?(chance(.5)?'p':'c'):(st.dmgP>st.dmgC?'p':'c'),'decision');return;}
        if(st.pCD>0)st.pCD-=dt;if(st.vulnT>0)st.vulnT-=dt;if(st.counterT>0)st.counterT-=dt;
        st.pExt=Math.max(0,st.pExt-dt/180);st.cExt=Math.max(0,st.cExt-dt/180);
        if(st.pHurt>0)st.pHurt-=dt;if(st.cHurt>0)st.cHurt-=dt;if(st.shake>0)st.shake-=dt;
        const L=sticks.L;
        if(L.active){st.px+=(L.dx/60)*86*dt/1000;st.py+=(L.dy/60)*86*dt/1000;keepIn('p');}
        cpuMove(dt);
        const agg=(diff==='rookie'?1.25:1)/st.aggr;
        if(st.oppState==='idle'){
          st.oppT-=dt;
          if(st.vulnT>0&&D()<cRange()&&chance(.02*dt/16)){st.cExt=1;hitPlayer(.9);st.vulnT=0;st.oppT=(800+rnd()*500)*agg;}
          else if(st.oppT<=0){
            if(D()>cRange()){st.oppT=200;}
            else{
              const roll=rnd();
              if(roll<.16){st.feint=true;st.oppState='wind';st.windDur=180;st.windT=180;}
              else{st.feint=false;st.haym=roll>.88;st.oppState='wind';
                st.windDur=clamp(680-Cp.spd*28,320,680)*(st.haym?1.4:1)*(diff==='rookie'?1.25:1)/Cp.fast;st.windT=st.windDur;}
            }
          }
        }else if(st.oppState==='wind'){
          st.windT-=dt;
          if(st.windT<=0){
            if(st.feint){st.oppState='idle';st.oppT=(350+rnd()*350)*agg;st.feint=false;}
            else if(D()>cRange()+10){st.oppState='recover';st.oppT=560;floatAdd(st,st.cx,st.cy-152,'SWING AND A MISS','#9fe3ff');sfx.whoosh();}
            else{st.cExt=1;hitPlayer(st.haym?1.6:1);st.oppState='recover';st.oppT=st.haym?820:560;}
          }
        }else if(st.oppState==='jersey'){
          st.cJersey-=dt;
          if(st.cJersey<=0){st.oppState='recover';st.oppT=520;st.aggr*=1.18;floatAdd(st,st.cx,st.cy-152,'SHAKES IT OFF','#ffd34d');}
        }else if(st.oppState==='recover'){
          st.oppT-=dt;
          if(st.oppT<=0){st.oppState='idle';let base=(900+rnd()*700)*agg/Cp.fast;if(st.hpC<st.hpP)base*=.82;st.oppT=base;}
        }
        stepParts(st.parts,dt);
      },
      draw(){
        ctx.save();
        if(st.shake>0)ctx.translate((rnd()*2-1)*5,(rnd()*2-1)*4);
        ctx.fillStyle='#0b1320';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#0e1730';ctx.fillRect(0,0,RX.l-6,H);ctx.fillRect(RX.r+6,0,W-RX.r-6,H);
        ctx.fillStyle='#17233d';ctx.fillRect(RX.l-6,0,RX.r-RX.l+12,96);
        crowd.forEach(c=>{if(c.x>RX.l-10&&c.x<RX.r+10){ctx.fillStyle=c.c;ctx.fillRect(c.x,c.y,6,6);}});
        ctx.fillStyle='#223457';ctx.fillRect(RX.l-6,96,RX.r-RX.l+12,10);
        ctx.fillStyle='#e6f1fb';ctx.fillRect(RX.l-6,106,RX.r-RX.l+12,H-106);
        ctx.strokeStyle='rgba(230,60,70,.55)';ctx.lineWidth=4;
        ctx.beginPath();ctx.arc(FC.x,FC.y,FC.r,0,7);ctx.stroke();
        ctx.fillStyle='rgba(230,60,70,.5)';ctx.beginPath();ctx.arc(FC.x,FC.y,5,0,7);ctx.fill();
        ctx.fillStyle='#7a4e22';rr2(FC.x-82,FC.y+70,24,14,5);rr2(FC.x+58,FC.y+78,24,14,5);
        const pObj={x:st.px,y:st.py},cObj={x:st.cx,y:st.cy};
        const list=[
          {y:st.py,fn:()=>drawFightChibi(pObj,cObj,opts.pJersey||opts.pColor,opts.pLook,{ext:st.pExt,hurt:st.pHurt,down:st.pDown,wind:false,jersey:0})},
          {y:st.cy,fn:()=>drawFightChibi(cObj,pObj,opts.cJersey||opts.cColor,opts.cLook,{ext:st.cExt,hurt:st.cHurt,down:st.cDown,wind:st.oppState==='wind',jersey:st.cJersey>0?1:0})},
        ];
        list.sort((a,b)=>a.y-b.y).forEach(e=>e.fn());
        barUI(26,30,220,st.hpP/st.maxP,opts.pColor,opts.pName,true);
        barUI(W-246,30,220,st.hpC/st.maxC,opts.cColor,opts.cName,false);
        ctx.fillStyle='#fff';ctx.font="22px 'Russo One'";ctx.textAlign='center';
        ctx.fillText(st.done?'':Math.ceil(st.t/1000),W/2,76);
        ctx.fillStyle=C.gold;ctx.font="12px 'Russo One'";ctx.fillText(opts.label,W/2,54);
        if(st.counterT>0){ctx.fillStyle=C.gold;ctx.font="16px 'Russo One'";ctx.fillText('COUNTER NOW!',W/2,H-16);}
        if(st.cJersey>0){ctx.fillStyle=C.gold;ctx.font="16px 'Russo One'";ctx.fillText('HE IS BLIND! LAND THE BOMB!',W/2,H-16);}
        if(!st.done){
          drawWell(STICK_L,sticks.L,'MOVE',C.you);
          drawPanelBtn(BTN_F_DODGE,padLabel('DODGE','X'),'#3a9bff',st.bf1);
          drawPanelBtn(BTN_F_PARRY,padLabel('PARRY','Y'),'#b07cff',st.bf2);
          drawPanelBtn(BTN_F_PUNCH,padLabel('PUNCH','A'),'#ff4457',st.bf3);
        }
        drawParts(st.parts);drawFloats(st,16);drawBig(st,16);
        drawHUD();
        ctx.restore();
      }
    };
    function barUI(x,y,w,f,col,name,leftAlign){
      ctx.fillStyle='#0a1222';rr2(x,y,w,14,7);
      if(f>0){ctx.fillStyle=f>.4?col:'#ff4457';rr2(x+2,y+2,(w-4)*clamp(f,0,1),10,5);}
      ctx.fillStyle='#cfe4ff';ctx.font="11px 'Russo One'";ctx.textAlign=leftAlign?'left':'right';
      ctx.fillText(name.toUpperCase(),leftAlign?x:x+w,y-6);
    }
    function drawFightChibi(f,opp,color,look,pose){
      look=look||{skin:0,fh:0,num:0,dark:'#16233c'};
      const skin=SKINS[look.skin||0];
      const dir=opp.x>=f.x?1:-1;
      const d=dist2(f.x,f.y,opp.x,opp.y);
      ctx.save();ctx.translate(f.x,f.y);
      if(pose.down>0){ctx.rotate(dir*pose.down*Math.PI/2);ctx.translate(0,pose.down*20);}
      ctx.fillStyle='rgba(20,40,70,.2)';ctx.beginPath();ctx.ellipse(0,2,36,10,0,0,7);ctx.fill();
      ctx.fillStyle='#1a1a22';rr2(-24,-8,18,10,3);rr2(6,-8,18,10,3);
      ctx.strokeStyle='#cfd9e6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,3);ctx.lineTo(-6,3);ctx.moveTo(6,3);ctx.lineTo(24,3);ctx.stroke();
      ctx.fillStyle=color;rr2(-19,-32,14,25,4);rr2(5,-32,14,25,4);
      ctx.fillStyle='#fff';ctx.fillRect(-19,-24,14,4);ctx.fillRect(5,-24,14,4);
      ctx.fillStyle='#141a2e';rr2(-24,-54,48,24,9);
      ctx.fillStyle=color;
      ctx.beginPath();ctx.moveTo(-32,-92);ctx.lineTo(32,-92);ctx.lineTo(25,-52);ctx.lineTo(-25,-52);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(-29,-88,9,0,7);ctx.fill();
      ctx.beginPath();ctx.arc(29,-88,9,0,7);ctx.fill();
      ctx.fillStyle=look.dark;ctx.fillRect(-32,-92,64,9);
      ctx.fillStyle=look.stripe||'rgba(255,255,255,.9)';ctx.fillRect(-26,-60,52,5);
      if(!(pose.jersey>0)){
        ctx.fillStyle=look.numCol||'#fff';ctx.font="bold 17px 'Russo One'";ctx.textAlign='center';
        ctx.fillText(look.num!=null?look.num:'',0,-66);
      }
      if(pose.jersey>0){
        const fl=Math.sin(Date.now()/90)*10;
        ctx.strokeStyle=color;ctx.lineWidth=11;
        ctx.beginPath();ctx.moveTo(-20,-84);ctx.lineTo(-34,-112-fl);ctx.stroke();
        ctx.beginPath();ctx.moveTo(20,-84);ctx.lineTo(36,-108+fl);ctx.stroke();
        ctx.fillStyle=skin;
        ctx.beginPath();ctx.arc(-36,-116-fl,9,0,7);ctx.fill();
        ctx.beginPath();ctx.arc(38,-112+fl,9,0,7);ctx.fill();
        ctx.fillStyle=color;
        ctx.beginPath();ctx.ellipse(0,-112,22,20,0,0,7);ctx.fill();
        ctx.fillStyle=look.dark;ctx.fillRect(-22,-104,44,6);
        ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(-10,-124);ctx.lineTo(-6,-100);ctx.stroke();
        ctx.beginPath();ctx.moveTo(8,-126);ctx.lineTo(10,-102);ctx.stroke();
      }else{
        ctx.strokeStyle=color;ctx.lineWidth=11;
        if(d<130&&pose.down<=0){
          const gx=dir*Math.min(70,Math.max(34,d-44));
          ctx.beginPath();ctx.moveTo(dir*-6,-84);ctx.lineTo(dir*Math.abs(gx*.5),-86);ctx.lineTo(gx,-84);ctx.stroke();
          ctx.fillStyle=skin;ctx.beginPath();ctx.arc(gx,-84,9,0,7);ctx.fill();
        }else{
          ctx.beginPath();ctx.moveTo(-dir*20,-84);ctx.lineTo(-dir*34,-102);ctx.stroke();
          ctx.fillStyle=skin;ctx.beginPath();ctx.arc(-dir*36,-106,9,0,7);ctx.fill();
        }
        const ext=pose.ext||0,wind=pose.wind;
        const reach=26+ext*Math.max(30,Math.min(d-30,96));
        const fx=dir*(wind?10:reach),fy=-96+(wind?12:ext*-2);
        ctx.strokeStyle=color;ctx.lineWidth=11;
        ctx.beginPath();ctx.moveTo(dir*18,-86);ctx.lineTo(dir*(wind?-2:reach*.6),(wind?-72:fy+4));ctx.lineTo(fx,fy);ctx.stroke();
        ctx.fillStyle=skin;ctx.beginPath();ctx.arc(fx,fy,10,0,7);ctx.fill();
        const hy=-120+(pose.hurt>0?5:0), hx=(pose.hurt>0?-dir*6:0);
        if(look.p&&typeof SPR!=='undefined'){ // v0.19.0: the new faces in the fights too
          SPR.fightHead(ctx,hx,hy,look.p,Object.assign(helmOf(look.p),{col:color,dark:look.dark,stripe:look.stripe,numCol:look.numCol}),pose.hurt>0);
          if(pose.hurt>0){ctx.fillStyle='#ffde59';ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText('✶',hx+dir*24,hy-30);}
          if(wind){ctx.strokeStyle='#fff';ctx.globalAlpha=.5+.5*Math.sin(Date.now()/50);ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-86,54,0,7);ctx.stroke();ctx.globalAlpha=1;}
        }else{
        ctx.fillStyle=skin;ctx.fillRect(-6,-98,12,8);
        ctx.beginPath();ctx.arc(hx,hy,23,0,7);ctx.fill();
        rr2(hx-10,hy+15,20,9,4);
        ctx.fillStyle=look.dark;ctx.beginPath();ctx.arc(hx,hy-4,23.5,Math.PI,0);ctx.fill();
        ctx.fillRect(hx-23.5,hy-6,47,5);
        ctx.fillStyle=color;ctx.fillRect(hx-23.5,hy-10,47,4);
        ctx.fillStyle='#17202e';
        ctx.beginPath();ctx.arc(hx+dir*6,hy,3.2,0,7);ctx.fill();
        ctx.beginPath();ctx.arc(hx+dir*15,hy,3.2,0,7);ctx.fill();
        ctx.strokeStyle='#17202e';ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(hx+dir*2,hy-7);ctx.lineTo(hx+dir*10,hy-4);ctx.stroke();
        ctx.beginPath();ctx.moveTo(hx+dir*19,hy-5);ctx.lineTo(hx+dir*11,hy-4);ctx.stroke();
        if(pose.hurt>0){ctx.fillStyle='#fff';rr2(hx+dir*5,hy+10,11,6,2);}
        else{ctx.strokeStyle='#17202e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hx+dir*4,hy+12);ctx.lineTo(hx+dir*14,hy+11);ctx.stroke();}
        if(look.fh===1){ctx.fillStyle='#3d2a16';rr2(hx+dir*3,hy+6,13,4,2);}
        if(look.fh===2){ctx.fillStyle='#3d2a16';ctx.beginPath();ctx.arc(hx+dir*4,hy+11,12,0,Math.PI);ctx.fill();}
        if(pose.hurt>0){ctx.fillStyle='#ffde59';ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText('✶',hx+dir*24,hy-22);}
        if(wind){ctx.strokeStyle='#fff';ctx.globalAlpha=.5+.5*Math.sin(Date.now()/50);ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-86,54,0,7);ctx.stroke();ctx.globalAlpha=1;}
        }
      }
      ctx.restore();
    }
  });
}

