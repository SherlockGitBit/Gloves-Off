/* ============ audio: SFX ============ */
let ac=null,muted=false;
/* iOS: 'playback' keeps sound on with the silent switch; any non-running state (suspended, or 'interrupted'
   when a screen recording, call or other app grabs audio) gets resumed on the next touch or tick */
let acLastResume=0;
function ensureAC(){
  if(!ac){ try{ if(navigator.audioSession)navigator.audioSession.type='playback'; }catch(e){}
    try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}
    if(ac){try{ac.addEventListener('statechange',()=>{if(ac.state==='running'&&musicInt)musicNext=ac.currentTime+.05;});}catch(e){}} }
  if(ac&&ac.state!=='running'&&!document.hidden){acLastResume=Date.now();try{ac.resume().catch(()=>{})}catch(e){}}
}
/* v0.11.2 music fixes: hidden page (phone locked, app switched, tab hidden) = hard silence and the context suspends.
   Nothing resumes on its own any more except coming back to the page; the lock screen pause button stays paused. */
function audioHide(){if(!ac)return;mMasterSet(false,true);try{ac.suspend().catch(()=>{})}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)audioHide();else if(ac){ensureAC();mMasterSet(musicAudible(),false);}});
window.addEventListener('pagehide',audioHide);
window.addEventListener('pointerdown',()=>{if(ac&&ac.state!=='running')ensureAC();
  // music starts on the first touch of the start screen (browsers need a tap before any sound)
  if(!musicInt&&!inMatch&&!practice)startMusic('menu');},true);
function tone(freq,dur,type,vol,delay){ if(!ac||muted)return; try{
  const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.value=freq;
  const t=ac.currentTime+(delay||0);g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur);}catch(e){} }
function noiseHit(dur,vol,fq,type,delay){ if(!ac||muted)return; try{
  const len=Math.max(1,Math.floor(ac.sampleRate*dur));
  const n=ac.createBufferSource(),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(rnd()*2-1)*(1-i/d.length);
  n.buffer=buf;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=fq||600;
  const g=ac.createGain();g.gain.value=vol||.3;n.connect(f);f.connect(g);g.connect(ac.destination);n.start(ac.currentTime+(delay||0));}catch(e){} }
function hornTone(f,t0,dur,vol){ if(!ac||muted)return; try{
  const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.value=f;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.04);
  g.gain.setValueAtTime(vol,t0+dur*.7);g.gain.exponentialRampToValueAtTime(.001,t0+dur);
  o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+dur);}catch(e){} }
const sfx={
 horn(){ if(!ac||muted)return; const t=ac.currentTime;
   [92.5,138.6,185,277.2].forEach(f=>hornTone(f,t,1.7,.085));
   noiseHit(1.6,.1,2200,'bandpass',.1); }, // crowd roar under it
 thud(){noiseHit(.22,.42,300);tone(52,.26,'sine',.42);tone(40,.3,'sawtooth',.1);},
 boards(){noiseHit(.3,.3,220);tone(60,.22,'sine',.3);},
 punch(){tone(90,.1,'sine',.4);noiseHit(.09,.34,900,'bandpass');},
 whoosh(){noiseHit(.12,.13,1800,'highpass');},
 skate(){noiseHit(.2,.035,700,'lowpass');}, // burst push: a soft low swish (the sharp whoosh read like a hit marker)
 shot(){noiseHit(.1,.2,2400,'highpass');tone(140,.08,'sine',.22);},
 ding(){tone(880,.15,'triangle',.18);tone(1320,.2,'triangle',.1,.05);},
 bell(){tone(660,.4,'triangle',.25);tone(660,.4,'triangle',.22,.45);},
 buzz(){tone(90,.5,'sawtooth',.15);},
 ping(){tone(1865,.55,'sine',.22);tone(2489,.4,'sine',.12);tone(1244,.3,'sine',.08);noiseHit(.03,.15,4000,'highpass');},
 whistle(){tone(2300,.28,'square',.08);tone(2300,.22,'square',.07,.33);},
 cheer(){noiseHit(1.1,.12,1800,'bandpass');},
 light(){tone(587,.16,'square',.1);},
 lightRed(){tone(784,.2,'square',.11);},
 go(){tone(1175,.5,'square',.12);tone(587,.5,'square',.06);noiseHit(.8,.09,1800,'bandpass',.05);},
 flip(){tone(1500,.05,'triangle',.12);tone(2100,.05,'triangle',.08,.06);},
 tick(){tone(2600,.03,'triangle',.06);},
 clank(){tone(1400,.12,'triangle',.14);tone(2200,.16,'triangle',.08,.03);noiseHit(.05,.12,3000,'highpass');},
};
$('muteBtn').addEventListener('click',e=>{e.stopPropagation();muted=!muted;$('muteBtn').textContent=muted?'🔇':'🔊';mMasterSet(musicAudible(),!musicAudible());if(musicAudible()&&ac)musicNext=ac.currentTime+.05;});

/* ============ audio: music (three tunes: rock, rink organ, boom-bap) ============ */
let musicOn=true,musicInt=null,musicNext=0,musicStep=0,musicTrack=0,musicMode='menu';
try{if(localStorage.getItem('go_music')==='off')musicOn=false;}catch(e){}
$('musicBtn').classList.toggle('off',!musicOn);
const E2=82.41,E1=41.2;
const TRACKS=[
 {style:'rock',  bpm:94, prog:[0,0,3,3,5,5,7,10]},
 {style:'pulse', bpm:98, prog:[0,0,8,8,5,5,3,3]},
 {style:'boom',  bpm:88, prog:[0,0,3,5,0,0,10,7]},
];
/* menus: lofi arena groove. dusty electric piano, swung hats, round bass, a whisper of rink organ, vinyl crackle.
   games pick up: brighter bus, full drums, but the keys and swing stay so it all feels like one record */
const MENU_TRACK={style:'soft',bpm:80,prog:[0,0,5,5,3,3,7,5]};
/* music bus (v0.11.0): everything musical runs through a warm lowpass (darker and floatier on menus, opens up in games)
   plus a soft dotted-eighth echo that the keys and claps send into. That is most of the lofi feel. */
let mBusIn=null,mBusLP=null,mEcho=null,mMaster=null;
function musicAudible(){return musicOn&&!muted&&!document.hidden;}
/* hard gate on everything musical: off = instant silence, so notes already scheduled and echo tails die with it */
function mMasterSet(on,instant){if(!ac||!mMaster)return;const t=ac.currentTime,g=mMaster.gain;g.cancelScheduledValues(t);
  if(instant||!on){g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(on?1:0,t+.03);}else{g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(1,t+.25);}}
function mBus(){
  if(mBusIn&&mBusIn.context===ac)return mBusIn;
  mBusIn=ac.createGain();mBusIn.gain.value=1;
  mBusLP=ac.createBiquadFilter();mBusLP.type='lowpass';mBusLP.frequency.value=2400;mBusLP.Q.value=.5;
  const out=ac.createGain();out.gain.value=.95;
  mMaster=ac.createGain();mMaster.gain.value=musicAudible()?1:0;
  mBusIn.connect(mBusLP);mBusLP.connect(out);out.connect(mMaster);mMaster.connect(ac.destination);
  mEcho=ac.createGain();mEcho.gain.value=1;
  const dl=ac.createDelay(1.5);dl.delayTime.value=.5;
  const fb=ac.createGain();fb.gain.value=.32;
  const ef=ac.createBiquadFilter();ef.type='lowpass';ef.frequency.value=1600;
  mEcho.connect(dl);dl.connect(ef);ef.connect(fb);fb.connect(dl);ef.connect(mBusIn);
  return mBusIn;
}
function mSetMood(mode){
  if(!ac)return;mBus();
  const t=ac.currentTime,menu=mode==='menu';
  mBusLP.frequency.cancelScheduledValues(t);mBusLP.frequency.setTargetAtTime(menu?2300:5200,t,.6);
}
function mSend(node,amt){try{const g=ac.createGain();g.gain.value=amt;node.connect(g);g.connect(mEcho);}catch(e){}}
function mGain(v,t,a,d){const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.001,t+d);g.connect(mBus());return g;}
function mKick(t,v){try{
  const o=ac.createOscillator();o.type='sine';
  o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(40,t+.14);
  const g=mGain(v||.5,t,.003,.26);o.connect(g);o.start(t);o.stop(t+.28);
  const c=ac.createOscillator();c.type='square';c.frequency.value=900;
  const g2=mGain((v||.5)*.09,t,.001,.03);c.connect(g2);c.start(t);c.stop(t+.04);
}catch(e){}}
function mClap(t){try{
  for(let i=0;i<3;i++){
    const tt=t+i*.014;
    const len=Math.max(1,(ac.sampleRate*.09)|0);
    const n=ac.createBufferSource(),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
    for(let j=0;j<d.length;j++)d[j]=(rnd()*2-1)*(1-j/d.length);
    n.buffer=buf;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1300;f.Q.value=1.2;
    const g=mGain(i===2?.15:.07,tt,.001,.1);n.connect(f);f.connect(g);if(i===2)mSend(g,.35);n.start(tt);
  }
}catch(e){}}
function mSnare(t){try{
  const len=Math.max(1,(ac.sampleRate*.12)|0);
  const n=ac.createBufferSource(),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
  for(let j=0;j<d.length;j++)d[j]=(rnd()*2-1)*(1-j/d.length);
  n.buffer=buf;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1750;
  const g=mGain(.16,t,.001,.11);n.connect(f);f.connect(g);n.start(t);
  const o=ac.createOscillator();o.type='triangle';o.frequency.value=185;
  const g2=mGain(.1,t,.001,.07);o.connect(g2);o.start(t);o.stop(t+.08);
}catch(e){}}
function mHat(t,open){try{
  const len=Math.max(1,(ac.sampleRate*(open?.12:.035))|0);
  const n=ac.createBufferSource(),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
  for(let j=0;j<d.length;j++)d[j]=(rnd()*2-1)*(1-j/d.length);
  n.buffer=buf;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=6500;
  const g=mGain(open?.05:.04,t,.001,open?.12:.04);n.connect(f);f.connect(g);n.start(t);
}catch(e){}}
function mTom(t,f){try{
  const o=ac.createOscillator();o.type='sine';
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+.18);
  const g=mGain(.28,t,.004,.22);o.connect(g);o.start(t);o.stop(t+.24);
}catch(e){}}
function mChord(t,semi,dur,vol,cut){try{
  const root=E2*Math.pow(2,semi/12);
  const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut||750;
  const g=ac.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);
  g.gain.setValueAtTime(vol*.8,t+Math.max(.05,dur*.6));g.gain.exponentialRampToValueAtTime(.001,t+dur);
  fl.connect(g);g.connect(mBus());
  [root*.5,root,root*.996,root*1.5,root*1.497].forEach(f=>{
    const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;
    o.connect(fl);o.start(t);o.stop(t+dur+.02);
  });
}catch(e){}}
function mOrgan(t,semi,dur,vol){try{
  const root=E2*2*Math.pow(2,semi/12);
  const g=ac.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);
  g.gain.setValueAtTime(vol*.85,t+dur*.55);g.gain.linearRampToValueAtTime(.001,t+dur);
  g.connect(mBus());
  [[root,'square'],[root*1.5,'square'],[root*2,'triangle'],[root*3,'triangle']].forEach(p=>{
    const o=ac.createOscillator();o.type=p[1];o.frequency.value=p[0];
    const gg=ac.createGain();gg.gain.value=p[1]==='square'?.5:.3;
    o.connect(gg);gg.connect(g);o.start(t);o.stop(t+dur+.02);
  });
}catch(e){}}
function mSub(t,semi,dur,vol){try{
  const o=ac.createOscillator();o.type='sine';o.frequency.value=E1*Math.pow(2,semi/12);
  const g=ac.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);
  g.gain.setValueAtTime(vol*.9,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(mBus());o.start(t);o.stop(t+dur+.02);
}catch(e){}}
/* lofi keys: soft electric piano, minor 9 voicing, slow tremolo and a little tape wobble, echo send */
function mKeys(t,semi,dur,vol,echo){try{
  const root=E2*2*Math.pow(2,semi/12);
  const g=ac.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.03);
  g.gain.exponentialRampToValueAtTime(vol*.35,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  const trem=ac.createGain();trem.gain.value=1;
  const lfo=ac.createOscillator();lfo.frequency.value=4.2;const lg=ac.createGain();lg.gain.value=.18;
  lfo.connect(lg);lg.connect(trem.gain);lfo.start(t);lfo.stop(t+dur+.05);
  const wob=ac.createOscillator();wob.frequency.value=.45;const wg=ac.createGain();wg.gain.value=7;
  wob.connect(wg);wob.start(t);wob.stop(t+dur+.05);
  trem.connect(g);g.connect(mBus());if(echo)mSend(g,echo);
  [0,3,7,10,14].forEach((iv,n)=>{
    const f=root*Math.pow(2,iv/12);
    const o=ac.createOscillator();o.type='sine';o.frequency.value=f;wg.connect(o.detune);
    const o2=ac.createOscillator();o2.type='triangle';o2.frequency.value=f*2.003;wg.connect(o2.detune);
    const a=ac.createGain();a.gain.value=n===0?.32:.22;const b=ac.createGain();b.gain.value=.05;
    o.connect(a);a.connect(trem);o2.connect(b);b.connect(trem);
    o.start(t+n*.012);o.stop(t+dur+.05);o2.start(t+n*.012);o2.stop(t+dur+.05);
  });
}catch(e){}}
function mCrackle(t){try{
  if(!chance(.55))return;
  const len=Math.max(1,(ac.sampleRate*.006)|0);
  const n=ac.createBufferSource(),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
  for(let j=0;j<d.length;j++)d[j]=(rnd()*2-1)*(1-j/d.length);
  n.buffer=buf;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=2500;
  const g=ac.createGain();g.gain.value=.012+rnd()*.02;n.connect(f);f.connect(g);g.connect(mBus());n.start(t+rnd()*.05);
}catch(e){}}
function musicTick(){
  if(!ac||!musicAudible())return;
  if(ac.state!=='running')return; // only a tap, key or returning to the page resumes audio
  try{
    if(musicNext<ac.currentTime)musicNext=ac.currentTime+.05;
    const ahead=ac.currentTime+.35;
    while(musicNext<ahead){
      const tr=musicMode==='menu'?MENU_TRACK:TRACKS[musicTrack%TRACKS.length];
      const SPB=60/tr.bpm/4;
      const s16=musicStep%16,bar=((musicStep/16)|0)%8;
      const semi=tr.prog[bar];
      const t=musicNext;
      const sw=(s16%2===1)?SPB*.22:0; // lazy swing on the off 16ths
      if(s16%4===0)mCrackle(t);
      if(tr.style==='soft'){
        if(s16===0)mKeys(t,semi,SPB*15,.05,.32);
        if(s16===10&&bar%2===1)mKeys(t,semi+12,SPB*5,.022,.4);
        if(s16===0&&bar%4===0)mOrgan(t,semi,SPB*14,.009);
        if(s16===0||s16===7||s16===10)mKick(t,s16===7?.16:.24);
        if(s16===4||s16===12)mClap(t);
        if(s16%2===0||s16===7)mHat(t+sw,false);
        if(s16===14&&bar%2===0)mHat(t+sw,true);
        if(s16===0)mSub(t,semi,SPB*7,.13);
        if(s16===10)mSub(t,semi+7,SPB*3,.08);
      }else{
        // game tracks keep a quiet keys layer so they sit in the same world
        if(s16===0)mKeys(t,semi,SPB*14,.022,.2);
      }
      if(tr.style==='soft'){
      }else if(tr.style==='rock'){
        if(s16===0)mChord(t,semi,SPB*6,.062,800);
        if(s16===8||s16===10)mChord(t,semi,SPB*1.6,.048,700);
        if(s16===12||s16===14)mChord(t,semi,SPB*.8,.04,520);
        if(s16===0||s16===10)mKick(t,.5);
        if(s16===4||s16===12)mClap(t);
        if(bar%4===3){if(s16===13)mTom(t,170);if(s16===14)mTom(t,140);if(s16===15)mTom(t,110);}
      }else if(tr.style==='pulse'){
        if(s16%2===0)mSub(t,semi+12,SPB*.9,.14);
        if(s16===0)mChord(t,semi,SPB*7,.038,560);
        if(s16===8)mChord(t,semi,SPB*3,.03,760);
        if(s16===0||s16===8)mKick(t,.45);
        if(s16===4||s16===12)mClap(t);
        if(s16%2===1)mHat(t+sw,false);
        if(bar%4===3&&s16===14)mTom(t,150);
      }else{
        if(s16===0||s16===7||s16===10)mKick(t,.52);
        if(s16===4||s16===12)mSnare(t);
        if(s16%2===0)mHat(t,false);
        if(s16===15)mHat(t+sw,true);
        if(s16===0)mSub(t,semi,SPB*5,.19);
        if(s16===6)mSub(t,semi+3,SPB*1.6,.16);
        if(s16===10)mSub(t,semi,SPB*1.6,.16);
        if(s16===14)mSub(t,semi+5,SPB*1.6,.15);
      }
      musicStep++;
      if(musicMode!=='menu'&&musicStep%256===0)musicTrack=(musicTrack+1)%TRACKS.length;
      musicNext+=SPB;
    }
  }catch(e){}
}
function startMusic(mode){
  mode=mode||'game';
  if(musicInt&&musicMode===mode)return;
  ensureAC();if(!ac)return;
  musicMode=mode;musicTrack=(rnd()*TRACKS.length)|0;musicStep=0;musicNext=ac.currentTime+.1;mSetMood(mode);
  mBus();mMasterSet(musicAudible(),false);
  if(!musicInt)musicInt=setInterval(musicTick,100);
}
function stopMusic(){if(musicInt){clearInterval(musicInt);musicInt=null;}if(ac&&mMaster){mMasterSet(false,true);setTimeout(()=>{if(musicInt)mMasterSet(musicAudible(),false);},400);}}
$('musicBtn').addEventListener('click',e=>{e.stopPropagation();musicOn=!musicOn;
  $('musicBtn').classList.toggle('off',!musicOn);
  if(ac){mBus();mMasterSet(musicAudible(),!musicOn);}
  if(musicOn&&musicInt&&ac){ensureAC();musicNext=ac.currentTime+.05;}
  try{localStorage.setItem('go_music',musicOn?'on':'off')}catch(err){}});

