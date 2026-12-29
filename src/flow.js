/* ============ match flow ============ */
function statLine(p){return `FISTS ${p.fst} · CHIN ${p.chn} · GRIT ${p.grt}`}
function look(p,dark){return {p,skin:p.skin,fh:p.fh,num:p.num,dark:dark};}
function fightPower(p){const k=fightKit(p);return k.pow*k.fast*1.2+k.chn+k.grt*.6+k.rch*.3;}
function enfList(side){return [teams[side].enf,teams[side].enf2].filter(Boolean);}
function bestFighter(side){return enfList(side).sort((a,b)=>fightPower(b)-fightPower(a))[0];}
function cpuWantsChallenge(enf,scorer){
  const edge=fightPower(enf)-fightPower(scorer);
  const desperate=score.you>=3&&score.cpu<score.you;
  // losing now hands you a point, so the CPU won't gamble a fight that could end the game for you
  const loseEndsIt=score.you+1>=5&&score.you+1-score.cpu>=2;
  if(loseEndsIt&&edge<2)return false;
  return edge>=5||(desperate&&edge>=1)||(edge>=3&&chance(.5));
}
/* you pick which goon answers when you carry two */
async function pickGoon(title,body,side,yesLabel,noLabel){
  const list=enfList(side);
  const btns=list.map((e,i)=>({label:(list.length>1?'SEND ':'')+(list.length>1?shortName(e).toUpperCase():yesLabel),value:e,cls:i===0?'red':''}));
  btns.push({label:noLabel,value:null,cls:'ghost'});
  return ask(title,body,btns);
}
function fightOpts(pP,pIsYou,cP,label,pBuff,cBuff){
  const pk=fightKit(pP),ck=fightKit(cP);
  if(pBuff)pk.fast*=1.1;if(cBuff)ck.fast*=1.1;  // an enforcer fighting twice in a row is warmed up: 1.1x punch speed
  const pj=sideKit(pP,'you'),cj=sideKit(cP,'cpu');
  return {pName:shortName(pP),pKit:pk,pColor:C.you,pJersey:pj.col,pLook:Object.assign(look(pP,pj.dark),{numCol:pj.numCol,stripe:pj.stripe}),cName:shortName(cP),cKit:ck,cColor:C.riv,cJersey:cj.col,cLook:Object.assign(look(cP,cj.dark),{numCol:cj.numCol,stripe:cj.stripe}),label};
}
async function runAttempt(att,goon,which){
  const def=other(att);
  const youAtt=att==='you';
  const atkP=goon?(teams[att][which]||teams[att].enf):teams[att].fin;
  await banner(youAtt?'YOU ATTACK':'DEFEND YOUR NET',shortName(atkP)+' takes the puck'+(onFire[att]?' · ON FIRE':''),1200);
  const r=await playRush(att,goon,which);
  onFire[att]=0;
  const D=teams[def], netName=D.gol?shortName(D.gol):shortName(D.enf2||D.enf);
  if(r.out==='flat'){sfx.cheer();await banner(youAtt?'FLATTENED!':'BIG HIT!',shortName(D.enf)+' ends the rush',1500);return;}
  if(r.out==='poke'){await banner('POKE CHECK!','The puck gets stripped',1400);return;}
  if(r.out==='smother'){await banner(youAtt?'COVERED UP!':'FROZEN!',netName+' shuts it down in the crease',1400);return;}
  if(r.out==='clock'){await banner('SHOT CLOCK!','Took too long. Whistle.',1300);return;}
  if(r.out==='miss'){await banner(youAtt?'NO GOAL':'OFF TARGET','It stays '+score.you+' : '+score.cpu,1300);return;}
  if(r.out==='save'&&!youAtt&&!practice){career.saves++;saveCareer();}
  if(r.out==='save'){await banner(youAtt?(D.gol?'SAVED!':'BLOCKED!'):(D.gol?'WHAT A SAVE!':'BLOCKED!'),netName+' shuts the door',1400);return;}
  score[att]+=2;
  if(!practice){if(youAtt){career.gf++;mGF++;if(goon)mGoonG++;}else{career.ga++;mGA++;}saveCareer();}
  const tag=(r.extra.tags&&r.extra.tags[0])?(' · '+r.extra.tags[0]):'';
  await banner('GOAL!','+2 · '+shortName(atkP)+' buries it'+tag,1600);
  if(challenges[def]<=0)return;
  /* ---- challenge: the scored-on team sends a goon after the scorer ---- */
  let enf;
  if(def==='you'){
    enf=await pickGoon('ANSWER THE BELL?',
      `They scored. Go after <b>${shortName(atkP)}</b>?<br><b>KO him</b>: +1 for you. No KO: <b>+1 for them</b> and he skates away ON FIRE.<br><i>Challenges left: ${challenges.you}.</i>
      <div class="vs">${enfList('you').map(e=>`<div><b>${shortName(e)}</b>${statLine(e)}</div>`).join('')}<div><b>${shortName(atkP)}</b>${statLine(atkP)}</div></div>`,
      'you','DROP THE GLOVES','LET IT GO');
  }else{
    const e=bestFighter('cpu');
    enf=cpuWantsChallenge(e,atkP)?e:null;
    if(enf)await banner('CHALLENGE!',shortName(enf)+' wants a word with '+shortName(atkP),1400);
  }
  if(!enf)return;
  challenges[def]--;
  const pIsDef=def==='you';
  const fr=await playFight(pIsDef?fightOpts(enf,true,atkP,'CHALLENGE FIGHT · KO HIM = +1'):fightOpts(atkP,true,enf,'ANSWER THE BELL · SURVIVE = +1'));
  trackFight(fr);
  // the challenger has to KO the scorer. Anything short of a KO (clock runs out) is a lost challenge.
  const defWon=fr.how==='ko'&&(pIsDef?(fr.winner==='p'):(fr.winner==='c'));
  if(!defWon){
    // the scorer survives (or KOs the goon): +1 for his team and he goes ON FIRE. No third man in.
    score[att]+=1;onFire[att]=1;
    await banner(fr.how==='ko'?'DOWN GOES THE GOON!':'NO KNOCKOUT!','+1 · '+shortName(atkP)+' is ON FIRE next attempt',1600);
    return;
  }
  score[def]+=1;
  await banner('KNOCKOUT!','+1 · the goal gets answered',1600);
  /* ---- third man in: only an enforcer avenging his KO'd Finisher. Win = his team gets the point back (same margin
     the goal made). Lose = the champ's team gets another. Once per game. The champ is warmed up: 1.1x punch speed. ---- */
  if(goon||fr.how!=='ko'||thirdMan[att]<=0)return;
  let avenger;
  if(att==='you'){
    avenger=await pickGoon('THIRD MAN IN?',
      `${shortName(enf)} knocked out <b>${shortName(atkP)}</b>. Send your goon in?<br><b>KO him</b>: +1 for you, the goal's margin is back. No KO: <b>+1 for them</b>. Once per game. ${shortName(enf)} is warmed up and punches a bit faster.
      <div class="vs">${enfList('you').map(e=>`<div><b>${shortName(e)}</b>${statLine(e)}</div>`).join('')}<div><b>${shortName(enf)}</b>${statLine(enf)}</div></div>`,
      'you','THIRD MAN IN','LET IT STAND');
  }else{
    const av=bestFighter('cpu');
    const edge=fightPower(av)-fightPower(enf)*1.05;
    const winsIt=score.cpu+1>=5&&score.cpu+1-score.you>=2;     // one more point ends it
    const go=winsIt?chance(.7):(edge>=3||(score.cpu>score.you&&edge>=-2)||chance(.25));
    avenger=go?av:null;
    if(avenger)await banner('THIRD MAN IN!',shortName(avenger)+' comes for '+shortName(enf),1600);
  }
  if(!avenger)return;
  thirdMan[att]--;
  const pIsAv=att==='you';
  const fr2=await playFight(pIsAv?fightOpts(avenger,true,enf,'THIRD MAN IN · KO HIM',false,true):fightOpts(enf,true,avenger,'THIRD MAN IN · SURVIVE',true,false));
  trackFight(fr2);
  const avWon=fr2.how==='ko'&&(pIsAv?(fr2.winner==='p'):(fr2.winner==='c'));
  if(avWon){score[att]+=1;await banner('POINT BACK!','+1 · '+shortName(avenger)+' evens the ledger',1600);}
  else{score[def]+=1;await banner('DOUBLED UP!','+1 · '+shortName(enf)+' answers again',1600);}
}
/* every way one attempt can swing the score, as [attacker gets, defender gets]: nothing, a goal, a goal answered by a
   challenge fight, a goal plus a third man in win, a goal plus a third man in loss */
const ATTEMPT_SWINGS=[[0,0],[2,0],[3,0],[2,1],[3,1],[2,2]]; // [3,0]: the scorer also wins the challenge fight
function cantCatchUp(nextAtt){const d=other(nextAtt);
  return ATTEMPT_SWINGS.every(([a,b])=>{const s={you:score.you,cpu:score.cpu};s[nextAtt]+=a;s[d]+=b;return Math.max(s.you,s.cpu)>=5&&Math.abs(s.you-s.cpu)>=2;});}
function matchOver(){const a=score.you,b=score.cpu;return Math.max(a,b)>=5&&Math.abs(a-b)>=2;}
async function runMatch(opts){
  opts=opts||{};
  const g=++matchGen;inMatch=true;paused=false;
  goalieBook.clear();
  mGF=0;mGA=0;mKO=0;mFW=0;mGoonG=0;adSeed=Math.floor(Math.random()*ADS.length); // new mix of board ads every game
  score={you:0,cpu:0};challenges={you:2,cpu:2};onFire={you:0,cpu:0};thirdMan={you:1,cpu:1};roundNum=1;matchNote='';practice=false;otMode=false;
  $('exitBtn').classList.remove('show');
  show('screen-match');resize();startMusic('menu');
  await sleep(200);guard(g);
  const go=await playPregame();guard(g);
  if(go==='menu'){quitMatch();show('screen-title');$('record').textContent=recordLine();checkRotate();startMusic('menu');return null;}
  if(opts.cup)await banner(opts.cup,'vs '+opts.oppName,1700);
  startMusic('game');
  const first=await playCoinToss();guard(g);
  let goonN=0;
  for(roundNum=1;;roundNum++){
    const goon=roundNum>=4&&roundNum%2===0;
    let which='enf';
    if(goon){goonN++;which=goonN%2===0?'enf2':'enf';}
    const close=Math.max(score.you,score.cpu)>=3;
    await banner('ROUND '+roundNum,goon?(roundNum===4?'GOON ROUND · the heavyweights take this one':'GOON ROUND'):(roundNum===1?'First to 5 · win by 2 · goons take the even rounds from 4':(roundNum>=5?(close?'Finishers are back · win by 2':'Finishers are back'):(close?'Win by 2':''))),1200);
    const order=roundNum%2===1?[first,other(first)]:[other(first),first];
    let mercy=false;
    for(let oi=0;oi<order.length;oi++){
      const side=order[oi];
      await runAttempt(side,goon,teams[side][which]?which:'enf');
      // mercy (v0.18.3): after the first attempt of a round, if nothing the other side can do on its attempt changes the result, the game ends now
      if(oi===0&&cantCatchUp(order[1])){mercy=true;break;}
    }
    if(mercy){const lead=score.you>score.cpu;await banner("THAT'S THE GAME",lead?'They cannot catch up. No need to play it out.':'You cannot catch up from here.',1700);break;}
    if(matchOver())break;
    if(roundNum>=15)break;  // safety valve: leader takes it, a tie goes to the overtime fight
  }
  if(score.you===score.cpu){
    otMode=true;
    await banner('TIED UP','The enforcers settle it. Winner takes the game.',1900);
    const pe=bestFighter('you'),ce=bestFighter('cpu');
    const r=await playFight(fightOpts(pe,true,ce,'OVERTIME · WINNER TAKES IT'));
    trackFight(r);
    if(r.winner==='p'){score.you+=1;matchNote='Settled in the overtime fight. '+shortName(pe)+(r.how==='ko'?' ended it with a knockout.':' took it on the cards.');}
    else{score.cpu+=1;matchNote='Lost the overtime fight. '+shortName(ce)+(r.how==='ko'?' ended it with a knockout.':' took it on the cards.');}
    await banner(r.winner==='p'?'YOUR GUY WINS':'THEIR GUY WINS','',1500);
  }
  guard(g);inMatch=false;
  startMusic('menu');
  const won=score.you>score.cpu;
  if(won)record.w++;else record.l++;saveRecord();
  career.gp++;if(mGA===0)career.shutouts++;
  career.streak=won?Math.max(1,career.streak+1):Math.min(-1,career.streak-1);career.best=Math.max(career.best,career.streak);
  if(opts.cup&&bracketKind==='Cup')career.cupG++;else if(opts.cup&&bracketKind==='Turf')career.turfG++;else if(crewMode)career.turfG++;else career.qp++;
  saveCareer();
  if(opts.cup)return {won,you:score.you,cpu:score.cpu,note:matchNote};
  $('resHead').textContent=won?'YOU WIN':'RIVALS WIN';
  $('resHead').style.color=won?C.you:C.riv;
  $('resScore').textContent=score.you+' : '+score.cpu;
  $('resNote').textContent=matchNote||(won?'Clean night at the office. Goals 2, fights 1, no arguments.':'They had your number tonight. Deke more, shoot from the slot, or drop the CPU to Rookie.');
  $('record2').textContent=recordLine();
  const extra=[];
  if(activeWager&&activeWager.kind==='turf'){
    if(won){addCreds(activeWager.pay);extra.push(`+${activeWager.pay} creds on your ${activeWager.stake} stake.`);}
    else extra.push(`Lost your ${activeWager.stake} creds stake.`);
    activeWager=null;
  }
  if(!crewMode&&!opts.cup){const dm=dailyCheck({won,you:score.you,cpu:score.cpu,gf:mGF,ga:mGA,kos:mKO,fw:mFW,goonG:mGoonG});if(dm)extra.push(dm);}
  if(extra.length)$('resNote').textContent+=' '+extra.join(' ');
  show('screen-result');checkRotate();
}

/* ============ CREDITS: daily challenges, stakes, odds (v0.17.0). Creds never cash out. ============ */
let activeWager=null;
const DAILY_ROOKIE=[{txt:'Win a Quickplay game',chk:m=>m.won},{txt:'Score 3 goals in one game',chk:m=>m.gf>=3},
  {txt:'Land a knockout',chk:m=>m.kos>=1},{txt:'Score a goal with your goon',chk:m=>m.goonG>=1},{txt:'Win a fight',chk:m=>m.fw>=1}];
const DAILY_PRO=[{txt:'Win by 3 or more points',chk:m=>m.won&&m.you-m.cpu>=3},{txt:'Win without allowing a goal',chk:m=>m.won&&m.ga===0},
  {txt:'Land 2 knockouts in one game',chk:m=>m.kos>=2},{txt:'Score with your goon and win',chk:m=>m.won&&m.goonG>=1},{txt:'Win a fight and the game',chk:m=>m.won&&m.fw>=1}];
function dailyToday(){
  const d=new Date(),key=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
  if(!wallet.daily||wallet.daily.key!==key){let h=7;for(const ch of key)h=(h*31+ch.charCodeAt(0))>>>0;
    wallet.daily={key,r:h%DAILY_ROOKIE.length,p:(h>>>5)%DAILY_PRO.length,rd:false,pd:false};saveWallet();}
  return wallet.daily;
}
function dailyCheck(m){
  const D=dailyToday();const msgs=[];
  if(diff==='rookie'&&!D.rd&&DAILY_ROOKIE[D.r].chk(m)){D.rd=true;addCreds(10);msgs.push('Daily Rookie challenge done: +10 creds.');}
  if(diff==='pro'&&!D.pd&&DAILY_PRO[D.p].chk(m)){D.pd=true;addCreds(20);msgs.push('Daily Pro challenge done: +20 creds.');}
  saveWallet();return msgs.join(' ');
}
function walletHTML(){
  const D=dailyToday();
  const row=(lbl,txt,done,rw)=>`<div class="dailyRow${done?' done':''}"><b style="color:${lbl==='PRO'?'var(--riv)':'var(--you)'}">${lbl}</b><span>${txt}</span><i>${done?'DONE':'+'+rw}</i></div>`;
  return `<div style="text-align:center;font-family:'Russo One';font-size:34px;color:var(--gold)">${wallet.creds}<span style="font-size:13px;color:var(--dim);letter-spacing:1px"> CREDS</span></div>
   <div class="careerHead">TODAY'S CHALLENGES · QUICKPLAY</div>
   ${row('ROOKIE',DAILY_ROOKIE[D.r].txt+' on Rookie',D.rd,10)}${row('PRO',DAILY_PRO[D.p].txt+' on Pro',D.pd,20)}
   <div class="careerHead">WHERE CREDS GO</div>
   <div style="font-size:12px;line-height:1.5;text-align:left;color:#c3d3ee">Quickplay is free.<br><b>Turf War:</b> stake 50, 75 or 100. Beat a better crew and it pays more.<br><b>Turf War Playoffs:</b> one stake. Semis = stake back, final = 2x, champions = 4x.<br><b>Code of the Cup:</b> 25 to enter. Each squad you beat adds 10 to the pot, clear #1 for +50. Retry a loss for 10, restart free, or cash out the pot.</div>
   <div class="tapClose">Creds are for bragging rights only and never cash out. TAP ANYWHERE TO CLOSE</div>`;
}
$('walletChip').onclick=e=>{e.stopPropagation();ensureAC();ask('YOUR CREDS',walletHTML(),[],{dismiss:true});};
async function broke(need){await ask('NOT ENOUGH CREDS',`<div style="text-align:center">You need <b>${need}</b> creds and have <b>${wallet.creds}</b>.<br>Quickplay is always free, and today's Rookie and Pro challenges pay 10 and 20 creds.</div>`,[{label:'OK',value:1}]);}
function turfOdds(){const a=CREWS[crewSel.you],b=CREWS[crewSel.cpu];return clamp(2+.1*(b.ovr-a.ovr),1.5,3)+(diff==='pro'?.25:0);}
let turfStake=50;
function renderStake(){
  const el=$('crewStake');if(!el)return;const m=turfOdds();
  el.innerHTML=`STAKE ${[50,75,100].map(v=>`<button data-v="${v}" class="${v===turfStake?'on':''}">${v}</button>`).join('')}<span class="pays">WIN PAYS ${Math.round(turfStake*m)} (${m.toFixed(2)}x)</span>`;
  el.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();turfStake=+b.dataset.v;renderStake();});
}

/* ============ tutorial: both sides of the puck ============ */
let tutorialOn=false;
const P=(phone,pad)=>()=>padOn?pad:phone;
const TUT_OFF=[
  {title:'SKATE',text:'You have the puck. Push the left stick to skate up the ice toward their net.',freezeE:true,check:s=>s.ay<RB.b-34-90},
  {title:'BURST',text:P('Hold the left stick in one direction. After a beat you BURST. Keep it pinned until the gas meter above the stick runs completely dry so you can see how long it lasts.','Squeeze either trigger while you skate to BURST. Keep it held until the gas meter above the stick runs completely dry so you can see how long it lasts.'),freezeE:true,check:s=>s.tutDrained},
  {title:'DEKE THE GOALIE',text:'Skate at least halfway up to the cage, then wiggle the right stick left and right. Every change of direction is a deke. Make the goalie move twice, then take your shot.',freezeE:true,markOnly:true,check:s=>s.tutDeep>=2},
  {title:'SCORE ON THE GOALIE',text:'Just you and the keeper. Get into the slot and FLICK the right stick UP to shoot, up and to one side for a corner. You move on once you bury one.',freezeE:true,requireGoal:true},
  {title:'BEAT THE GOON',text:"He's live now. When he flashes he's about to hit you: deke right then and he bites, or burst around him. Get past him, then the goalie's 1ON1 kicks in, so shoot quick.",live:true},
];
const TUT_DEF=[
  {title:'MOVE YOUR GOON',text:'Now you defend. Your net is at the bottom. The left stick moves your goon.',freezeA:true,check:s=>Math.hypot(s.ex-RX.cx,s.ey-(RB.b-78-96))>60},
  {title:'BODY CHECK',text:P('FLICK the right stick at him to throw the hit. Lead him a little: the hit goes where you flick, so a bad read whiffs.','Pull the right stick ALL the way back until it says LOADED, then snap it through at him. The hit goes where you snap, so line it up.'),slowA:.4,noShootA:true,endOk:true,check:s=>s.eState==='lunge'},
  {title:'POKE CHECK',text:P('Skate up close and tap POKE. The safe play: you strip the puck, or he fights through it.','Skate up close and press X / Square to POKE. The safe play: you strip the puck, or he fights through it.'),slowA:.4,noShootA:true,endOk:true,check:s=>s.tutPoke},
  {title:'SWITCH TO THE GOALIE',text:P('Tap SWITCH to take the goalie, then slide side to side with the left stick to square up to the shooter.','Press B / Circle to SWITCH to the goalie, then slide side to side with the left stick to square up to the shooter.'),slowA:.35,noShootA:true,check:s=>s.controlled==='gol'&&Math.abs(s.gx-RX.cx)>25},
  {title:'GLOVE SAVE',text:P('You start in net. Square up with the left stick, then tap GLOVE right as the puck gets to you. Better RFLX and READ give you a bigger window.','You start in net. Square up with the left stick, then press Y / Triangle (or RB) for GLOVE right as the puck gets to you. Better RFLX and READ give you a bigger window.'),startGoalie:true,slowA:.6,cpuPlan:'snipe',requireSave:true},
  {title:'STOP HIM',text:'Live rep, real game. He mixes it up every time: wraparounds, dangles, wide drives. Hit him, poke him, or make the save. SWITCH whenever you want.',live:true,plans:['wrap','dangle','wide','snipe']},
];
const TUT_MSG={goal:'GOAL!',save:'SAVED',miss:'OFF TARGET',flat:'FLATTENED',poke:'POKED',smother:'COVERED UP',clock:'SHOT CLOCK'};
/* after every step: NEXT or RETRY. Steps with a goal (score, save, deke) repeat until you get it, with a skip offered after 4 misses */
async function tutChoice(title,sub,canNext){
  const btns=[{label:'NEXT',value:'next'},{label:'RETRY',value:'retry',cls:'ghost'}];
  return ask(title,`<div style="text-align:center">${sub}</div>`,canNext?btns:[{label:'RETRY',value:'retry'},{label:'SKIP AHEAD',value:'next',cls:'ghost'}]);
}
async function tutFight(){
  await ask('FIGHT','<div style="text-align:left">Gloves off. The left stick moves you around the circle.<br><b>DODGE</b> is safe and sets up a counter.<br><b>PARRY</b> right at the end of his windup pulls his jersey over his head.<br><b>PUNCH</b> when he is open. Mashing on a big man gets shrugged off.<br><br>Win or lose, this one is just for practice.</div>',[{label:'DROP THE GLOVES',value:true}]);
  const fr=await playFight(fightOpts(teams.you.enf,true,teams.cpu.enf,'TUTORIAL FIGHT · NO SCORE'));
  return fr&&fr.winner==='p'?(fr.how==='ko'?'KNOCKOUT!':'YOU WON THE FIGHT'):(fr&&fr.how==='ko'?'YOU GOT DROPPED':'HE GOT THE BETTER OF YOU');
}
async function runTutorial(){
  practice=true;practiceExit=false;tutorialOn=true;inMatch=false;
  const keepDiff=diff;diff='rookie';
  teams.you=squadValid()?squadTeam():{fin:FINISHERS[0],enf:ENFORCERS[0],enf2:null,gol:GOALIES[0]};
  teams.cpu={fin:FINISHERS[2],enf:ENFORCERS[1],enf2:null,gol:GOALIES[1]};
  score={you:0,cpu:0};challenges={you:0,cpu:0};onFire={you:0,cpu:0};roundNum=1;otMode=false;
  show('screen-match');resize();startMusic('game');
  $('exitBtn').textContent='EXIT TUTORIAL';$('exitBtn').classList.add('show');
  try{
    for(const [part,att,steps] of [['OFFENSE','you',TUT_OFF],['DEFENSE','cpu',TUT_DEF]]){
      await banner(part,part==='OFFENSE'?'Your side of the puck. Five steps.':'Their puck, your net. Six steps.',1500);
      for(let i=0;i<steps.length;i++){
        let fails=0,rep=0;
        while(true){
          const base=steps[i];
          const st=Object.assign({},base,{step:part+' '+(i+1)+'/'+steps.length});
          if(base.plans)st.cpuPlan=base.plans[rep%base.plans.length];
          rep++;
          const r=await playRush(att,false,null,st);
          if(r.out==='exit'||practiceExit)throw 'EXIT';
          const ok=r.out==='tut'||(base.requireGoal?r.out==='goal':base.requireSave?r.out==='save':base.markOnly?r.marked:(base.live||base.endOk));
          if(!ok){
            fails++;
            if(fails<4){await banner(TUT_MSG[r.out]||'RUN IT BACK',base.markOnly&&!r.marked?'Get halfway up and make the goalie move twice':base.requireGoal?'Bury one to move on':base.requireSave?'Tap GLOVE as the puck arrives':st.title,1000);continue;}
          }
          const head=ok?'✓ '+base.title:base.title;
          const sub=(base.live?(TUT_MSG[r.out]||'')+'. ':ok?'':'Tough one. ')+(i<steps.length-1?'Next: '+steps[i+1].title:(part==='OFFENSE'?'Next: defense':'Next: the fight'));
          const c=await tutChoice(head,sub,ok);
          if(practiceExit)throw 'EXIT';
          if(c==='retry'){fails=0;continue;}
          break;
        }
      }
    }
    while(true){
      await banner('GLOVES OFF','Last lesson: the fight',1300);
      const msg=await tutFight();
      if(practiceExit)throw 'EXIT';
      const c=await ask(msg,'<div style="text-align:center">That is every piece of the game.</div>',[{label:'FINISH',value:'next'},{label:'RETRY FIGHT',value:'retry',cls:'ghost'}]);
      if(c!=='retry')break;
    }
    await banner('TUTORIAL DONE','Both sides of the puck and the fight. Go build a squad.',2200);
  }catch(e){if(e!=='EXIT')throw e;}
  diff=keepDiff;tutorialOn=false;practice=false;practiceExit=false;
  $('exitBtn').textContent='EXIT PRACTICE';$('exitBtn').classList.remove('show');
  startMusic('menu');show('screen-title');checkRotate();
}
$('tutBtn').onclick=()=>{ensureAC();runTutorial().catch(reportErr);};
/* ============ practice ============ */
/* practice pickers: attack = any finisher or enforcer (#num + last name), defense = your goon and your keeper.
   A change ends the current rep and the next one starts with the new pick. */
const lastName=p=>p.name.split(' ').pop();
function pickOpt(p){return `<option value="${p.id}">#${p.num} ${lastName(p)}</option>`;}
function practicePickers(kind){
  const box=$('practicePick');box.innerHTML='';
  const mk=(label,list,cur,on)=>{const w=document.createElement('label');w.innerHTML=`<span>${label}</span>`;
    const sel=document.createElement('select');
    sel.innerHTML=list.map(([g,ps])=>`<optgroup label="${g}">${ps.map(pickOpt).join('')}</optgroup>`).join('');
    sel.value=cur.id;sel.onchange=()=>{const p=[...FINISHERS,...ENFORCERS,...GOALIES].find(x=>x.id===sel.value);on(p);practiceSwap=true;sel.blur();};
    sel.addEventListener('pointerdown',e=>e.stopPropagation());
    w.appendChild(sel);box.appendChild(w);};
  if(kind==='atk'){
    mk('SHOOTER',[['FINISHERS',FINISHERS],['ENFORCERS',ENFORCERS]],practiceState.shooter,p=>practiceState.shooter=p);
  }else{
    mk('GOON',[['ENFORCERS',ENFORCERS]],practiceState.goon,p=>practiceState.goon=p);
    mk('KEEPER',[['GOALIES',GOALIES]],practiceState.keeper,p=>practiceState.keeper=p);
  }
  box.classList.add('show');
}
const practiceState={shooter:null,goon:null,keeper:null};
async function runPractice(kind){
  practice=true;practiceExit=false;practiceSwap=false;inMatch=false;
  if(!squadValid())randomSquad();
  teams.you=squadTeam();
  practiceState.shooter=practiceState.shooter||teams.you.fin;
  practiceState.goon=practiceState.goon||teams.you.enf;
  practiceState.keeper=practiceState.keeper||teams.you.gol;
  score={you:0,cpu:0};challenges={you:0,cpu:0};onFire={you:0,cpu:0};roundNum=1;otMode=false;
  show('screen-match');resize();startMusic('game');$('exitBtn').classList.add('show');
  practicePickers(kind);
  await banner(kind==='atk'?'ATTACK REPS':'DEFENSE REPS','Pick who you play up top. EXIT any time.',1500);
  while(!practiceExit){
    practiceSwap=false;
    let goonRep=false;
    if(kind==='atk'){goonRep=practiceState.shooter.role==='enf';
      teams.you=Object.assign({},teams.you,goonRep?{enf:practiceState.shooter}:{fin:practiceState.shooter});}
    else teams.you=Object.assign({},teams.you,{enf:practiceState.goon,gol:practiceState.keeper});
    teams.cpu=cpuSquad(teams.you);
    const r=await playRush(kind==='atk'?'you':'cpu',goonRep,goonRep?'enf':null);
    if(practiceExit)break;
    if(r.out==='exit'){if(practiceSwap){await banner('SWAP','New rep',600);continue;}break;}
    const msg={goal:kind==='atk'?'GOAL!':'GOAL AGAINST',save:kind==='atk'?'SAVED':'YOUR SAVE!',miss:'OFF TARGET',flat:kind==='atk'?'FLATTENED':'BIG HIT!',poke:kind==='atk'?'POKED':'PUCK STRIPPED!',smother:kind==='atk'?'COVERED UP':'FROZEN!',clock:'SHOT CLOCK'}[r.out]||'';
    await banner(msg,'Run it back.',900);
  }
  $('practicePick').classList.remove('show');
  startMusic('menu');
  $('exitBtn').classList.remove('show');practice=false;practiceExit=false;practiceSwap=false;
  show('screen-title');checkRotate();
}

/* ============ roster UI: choose any three ============ */
/* any three superstars. Slots fill automatically: NET = best goalie stats, GOON = best enforcer stats of the other two,
   SHOOTER = the last one. So F+F+G puts Buck (or whoever has the enforcer stats) on goon duty, and F+E+E puts the
   enforcer with the best goalie stats in net. */
const sel={picks:[]};
const gSum=p=>p.rfx+p.red+p.oo+p.pok, eSum=p=>p.chk+p.rch+p.fst+p.chn;
function squadValid(){return sel.picks.length===3;}
function lineup(list){
  const rest=list.slice();
  const net=rest.sort((a,b)=>gSum(b)-gSum(a)||(b.role==='gol')-(a.role==='gol'))[0];rest.splice(0,1);
  rest.sort((a,b)=>eSum(b)-eSum(a));const goon=rest[0],shooter=rest[1];
  return {fin:shooter,enf:goon,enf2:null,gol:net};
}
function squadTeam(){return lineup(sel.picks);}
function isSel(p){return sel.picks.includes(p);}
function tapPick(p){
  if(isSel(p))sel.picks=sel.picks.filter(x=>x!==p);
  else{if(sel.picks.length>=3)sel.picks.shift();sel.picks.push(p);}
}
/* card helpers: signature line (one 10, a 9-9, or an 8-8-8), headshot canvas, card markup */
const ROLE_NAME={fin:'FINISHER',enf:'ENFORCER',gol:'GOALIE'};
const statLbl=k=>STAT_LABELS.find(x=>x[0]===k)[1];
function signature(p){
  const ks=ROLE_STATS[p.role],tens=ks.filter(k=>p[k]>=10),nines=ks.filter(k=>p[k]===9),eights=ks.filter(k=>p[k]===8);
  if(tens.length)return{txt:[...tens.map(k=>'10 '+statLbl(k)),...nines.map(k=>'9 '+statLbl(k))].join(' · '),bal:false,top:[...tens,...nines]};
  if(nines.length>=2)return{txt:nines.map(k=>'9 '+statLbl(k)).join(' · ')+(eights.length?' · '+eights.map(k=>'8 '+statLbl(k)).join(' · '):''),bal:true,top:[...nines,...eights]};
  if(nines.length)return{txt:[...nines.map(k=>'9 '+statLbl(k)),...eights.map(k=>'8 '+statLbl(k))].join(' · '),bal:true,top:[...nines,...eights]};
  return{txt:'BALANCED 8 · 8 · 8',bal:true,top:eights};
}
function headCanvas(p,w,h,padB){
  const c=document.createElement('canvas');c.className='cHead';
  const dpr=Math.min(2,window.devicePixelRatio||1),Wc=w||208,Hc=h||118;
  c.width=Wc*dpr;c.height=Hc*dpr;
  const x=c.getContext('2d');x.scale(dpr,dpr);
  const k=Hc/74; // chin sits just above the signature banner
  drawPortraitOn.noNum=true; // the card already shows the number big in the corner
  // cards show each guy in his crew's home sweater
  try{drawPortrait(Wc/2,Hc-(padB==null?22:padB)-22*k,p,homeKit(crewKit(p)),null,k,x);}catch(e){}
  drawPortraitOn.noNum=false;
  return c;
}
function statRows(p,keys,top){
  return keys.map(k=>`<div class="st${top.includes(k)?' top':''}"><span>${statLbl(k)}</span><div class="track"><i style="width:${p[k]*10}%"></i></div><b>${p[k]}</b></div>`).join('');
}
function cardTopHTML(p){
  const sg=signature(p);
  return `<div class="cNum">#${p.num}</div><div class="cRole">${ROLE_NAME[p.role]}</div><div class="cSig${sg.bal?' bal':''}">${sg.txt}</div>`;
}
function statGrid(p){
  const mine=ROLE_STATS[p.role];
  return `<div class="sgrid">${STAT_LABELS.map(([k,l])=>`<div class="sg${mine.includes(k)?' on':''}"><span>${l}</span><div class="track"><i style="width:${p[k]*10}%"></i></div><b>${p[k]}</b></div>`).join('')}</div>`;
}
function openCard(p){
  const body=`<div class="bigCard"><div class="cTop r-${p.role}" id="bigTop">${cardTopHTML(p)}</div>
    <div class="cname">${p.name}</div><div class="ctown">📍 ${p.town||''}${p.club?` · <span style="color:#9fe3ff">${p.club}</span>`:''}</div><div class="cbio">${p.bio||''}</div>
    <div class="cflav">“${p.flavor}”</div>${statGrid(p)}<div class="tapClose">TAP ANYWHERE TO CLOSE</div></div>`;
  const pr=ask(ROLE_NAME[p.role]+' CARD',body,
    pickup?(pickTaken(p)?[]:[{label:pickup.turn==='you'&&pickup.you.length<3?'DRAFT HIM':'NOT YOUR PICK',value:'add'}])
      :[{label:isSel(p)?'ON YOUR SQUAD':'ADD TO SQUAD',value:'add'}],{dismiss:true});
  const top=$('bigTop');if(top)top.prepend(headCanvas(p,top.clientWidth,top.clientHeight));
  pr.then(v=>{if(v!=='add')return;if(pickup){draftTap(p);return;}if(!isSel(p)){tapPick(p);refreshRoster();}});
}
const cardEls=new Map();
function buildRow(rowEl,list){
  rowEl.innerHTML='';
  list.forEach(p=>{
    const d=document.createElement('div');d.className='card r-'+p.role;
    const sg=signature(p);
    d.innerHTML=`<div class="cTop">${cardTopHTML(p)}</div><div class="cname">${p.name}</div><div class="ctown">📍 ${p.town||''}</div><div class="cbio">${p.flavor}</div>${statRows(p,ROLE_STATS[p.role],sg.top)}`;
    const top=d.querySelector('.cTop');
    top.prepend(headCanvas(p,208,118));
    let lastTap=0,snap=null,tmr=0;
    d.onclick=()=>{
      const now=Date.now();
      if(pickup){ // draft: single tap drafts (after a beat, so a double tap can open the card instead)
        if(now-lastTap<330){clearTimeout(tmr);lastTap=0;openCard(p);return;}
        lastTap=now;tmr=setTimeout(()=>draftTap(p),300);return;}
      if(now-lastTap<330&&snap){sel.picks=snap;snap=null;lastTap=0;refreshRoster();openCard(p);return;}
      lastTap=now;snap=sel.picks.slice();
      tapPick(p);refreshRoster();
    };
    cardEls.set(p,d);rowEl.appendChild(d);
  });
}
function refreshRoster(){
  if(pickup){refreshDraft();return;}
  cardEls.forEach((d,p)=>d.classList.toggle('sel',isSel(p)));
  const n=sel.picks.length;
  let note='PICK '+(3-n)+' MORE';
  if(squadValid()){const L=squadTeam(),sn=q=>shortName(q).toUpperCase();note='SHOOTER '+sn(L.fin)+' · GOON '+sn(L.enf)+' · NET '+sn(L.gol);}
  $('squadNote').textContent=n+'/3 · '+note;
  $('squadNote').classList.toggle('ok',squadValid());
  $('startBtn').disabled=!squadValid();
}
/* big arrow on the far side of each row: pages the row over; at the end it flips to the other side and points back */
function addRowArrow(rowEl){
  // two arrows: › on the right pages forward, ‹ on the left appears as soon as you've scrolled and pages back
  const wrap=document.createElement('div');wrap.className='rowWrap';
  rowEl.parentNode.insertBefore(wrap,rowEl);wrap.appendChild(rowEl);
  const mk=(cls,txt,dir)=>{const b=document.createElement('button');b.className='rowArrow '+cls;b.textContent=txt;b.setAttribute('aria-label',dir>0?'scroll right':'scroll left');
    b.onclick=e=>{e.stopPropagation();ensureAC();rowEl.scrollBy({left:dir*Math.max(200,rowEl.clientWidth*.8),behavior:'smooth'});};wrap.appendChild(b);return b;};
  const fwd=mk('','›',1),back=mk('back','‹',-1);
  const upd=()=>{const max=rowEl.scrollWidth-rowEl.clientWidth;
    fwd.style.display=rowEl.scrollLeft<max-8?'':'none';back.style.display=rowEl.scrollLeft>8?'':'none';};
  rowEl.addEventListener('scroll',upd,{passive:true});window.addEventListener('resize',upd);
  rowEl._arrowUpd=upd;
}
buildRow($('rowFin'),FINISHERS);
buildRow($('rowEnf'),ENFORCERS);
buildRow($('rowGol'),GOALIES);
['rowFin','rowEnf','rowGol'].forEach(id=>addRowArrow($(id)));
function randomSquad(){sel.picks=[pick(FINISHERS),pick(ENFORCERS),pick(GOALIES)];}
$('randBtn').onclick=()=>{if(pickup){redraft();return;}randomSquad();refreshRoster();};
$('rosterMenu').onclick=()=>{cupMode=false;show('screen-title');$('record').textContent=recordLine();checkRotate();};
function cpuSquad(you){
  const avoid=p=>chance(.8)?p:null;
  const f=pick(FINISHERS.filter(p=>p!==avoid(you.fin)));
  const e1=pick(ENFORCERS.filter(p=>p!==avoid(you.enf)));
  // the CPU always plays it straight: one of each, never doubles up
  return {fin:f,enf:e1,enf2:null,gol:pick(GOALIES.filter(p=>p!==avoid(you.gol)))};
}
/* ============ QUICKPLAY = PICKUP GAME (v0.20.0), NFL Street style schoolyard draft.
   A random pool: every position gets a random number of options (2 to 6 of the 8). Coin flip for first pick, then you and
   the CPU alternate until each side has three. Take anybody: steal both goalies if you want. One RE-DRAFT each, before the
   first pick. Code of the Cup still uses the full board. ============ */
let pickup=null;
const rosterHeadTxt={h:$('rosterHead').querySelector('h2').textContent,sub:$('rosterHead').querySelector('.hsub').textContent};
const roleLbls=[...document.querySelectorAll('#rosterScroll .roleLbl')].map(el=>({el,html:el.innerHTML}));
function rollPool(){const n=()=>2+((rnd()*5)|0);return{fin:shuffle(FINISHERS).slice(0,n()),enf:shuffle(ENFORCERS).slice(0,n()),gol:shuffle(GOALIES).slice(0,n())};}
function showRows(fin,enf,gol){
  cardEls.clear();buildRow($('rowFin'),fin);buildRow($('rowEnf'),enf);buildRow($('rowGol'),gol);
  requestAnimationFrame(()=>['rowFin','rowEnf','rowGol'].forEach(id=>{$(id).scrollLeft=0;$(id)._arrowUpd&&$(id)._arrowUpd();}));
}
function fullBoard(){
  pickup=null;showRows(FINISHERS,ENFORCERS,GOALIES);
  $('rosterHead').querySelector('h2').textContent=rosterHeadTxt.h;$('rosterHead').querySelector('.hsub').textContent=rosterHeadTxt.sub;
  roleLbls.forEach(r=>r.el.innerHTML=r.html);$('randBtn').textContent='RANDOM';$('randBtn').disabled=false;refreshRoster();
}
const pickTaken=p=>pickup&&(pickup.you.includes(p)||pickup.cpu.includes(p));
function newDraft(keepRe){
  const re=keepRe||{you:1,cpu:1};
  pickup={pool:rollPool(),you:[],cpu:[],turn:chance(.5)?'you':'cpu',re,busy:false};
  sel.picks=[];
  showRows(pickup.pool.fin,pickup.pool.enf,pickup.pool.gol);
  $('rosterHead').querySelector('h2').textContent='PICKUP GAME';
  $('rosterHead').querySelector('.hsub').textContent='Coin flip for first pick, then take turns. Tap to draft · double tap for the full card';
  const k=['fin','enf','gol'];
  roleLbls.forEach((r,i)=>r.el.innerHTML=r.html.replace(/<small>[\s\S]*<\/small>/,`<small>${pickup.pool[k[i]].length} in the pool</small>`));
  refreshDraft();
  if(pickup.turn==='cpu')cpuDraftSoon();
}
function startPickup(){newDraft();}
function redraft(){
  if(!pickup||pickup.you.length||pickup.cpu.length||pickup.re.you<=0||pickup.busy)return;
  pickup.re.you--;newDraft(pickup.re);
}
function refreshDraft(){
  const P=pickup;
  cardEls.forEach((d,p)=>{d.classList.toggle('sel',P.you.includes(p));d.classList.toggle('cpuTook',P.cpu.includes(p));});
  const done=P.you.length>=3&&P.cpu.length>=3;
  const sn=q=>shortName(q).toUpperCase();
  let note;
  if(done){const L=lineup(P.you);note='SHOOTER '+sn(L.fin)+' · GOON '+sn(L.enf)+' · NET '+sn(L.gol);}
  else note=(P.you.length+P.cpu.length===0?(P.turn==='you'?'YOU WON THE FLIP · ':'CPU WON THE FLIP · '):'')+(P.turn==='you'?'YOUR PICK':'CPU IS PICKING...');
  $('squadNote').textContent=P.you.length+'/3 · '+note;
  $('squadNote').classList.toggle('ok',done||P.turn==='you');
  $('startBtn').disabled=!done;
  const canRe=!P.you.length&&!P.cpu.length&&P.re.you>0;
  $('randBtn').textContent=P.re.you>0?'RE-DRAFT':'NO RE LEFT';$('randBtn').disabled=!canRe;
}
function draftTap(p){
  const P=pickup;if(!P||P.turn!=='you'||P.busy||pickTaken(p)||P.you.length>=3)return;
  P.you.push(p);sel.picks=P.you.slice();sfx.ding&&sfx.ding();
  P.turn=P.cpu.length<3?'cpu':'you';refreshDraft();
  if(P.turn==='cpu')cpuDraftSoon();
}
// CPU drafts like a captain: fill a position it still needs with the best one left, and grab a position early when the pool is thin
const roleVal=p=>ROLE_STATS[p.role].reduce((a,k)=>a+p[k],0);
function cpuDraftPick(){
  const P=pickup,left=[...P.pool.fin,...P.pool.enf,...P.pool.gol].filter(p=>!pickTaken(p));
  const has=new Set(P.cpu.map(p=>p.role));
  const need=left.filter(p=>!has.has(p.role));
  const list=need.length?need:left;
  const score=p=>{const sameLeft=left.filter(q=>q.role===p.role).length;return roleVal(p)+(sameLeft<=2?4:0)+rnd()*3;};
  return list.sort((a,b)=>score(b)-score(a))[0];
}
function cpuDraftSoon(){
  const P=pickup;P.busy=true;
  // the CPU burns its RE on a pool with no star anywhere (nobody over 30 at their position)
  if(!P.you.length&&!P.cpu.length&&P.re.cpu>0){
    const all=[...P.pool.fin,...P.pool.enf,...P.pool.gol];
    if(Math.max(...all.map(roleVal))<31){P.re.cpu--;setTimeout(()=>{if(pickup===P){$('squadNote').textContent='CPU CALLS RE-DRAFT';setTimeout(()=>{if(pickup===P)newDraft(P.re);},700);}},600);return;}
  }
  setTimeout(()=>{
    if(pickup!==P)return;
    const p=cpuDraftPick();P.cpu.push(p);P.busy=false;
    const el=cardEls.get(p);if(el)el.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
    P.turn=P.you.length<3?'you':'cpu';refreshDraft();
    if(P.turn==='cpu'&&P.cpu.length<3)cpuDraftSoon();
  },750);
}
/* ============ CODE OF THE CUP: four-team knockout. You plus three CPU squads built from everyone you didn't pick.
   Semifinal (you vs a seed), the other semi is simmed, then the final. ============ */
let cupMode=false;
let mGF=0,mGA=0;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=(rnd()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const startLabel=$('startBtn').textContent;
/* seven rival squads from the 21 players you didn't pick. Each squad gets a finisher, enforcer and goalie when the
   pool allows it; any role left over fills the gaps, and lineup() slots who plays where (same as your own squad). */
function cupTeams(){
  const used=new Set(sel.picks);
  const pools=[FINISHERS,ENFORCERS,GOALIES].map(l=>shuffle(l.filter(p=>!used.has(p))));
  const teams=Array.from({length:7},()=>[]);
  pools.forEach(pl=>{for(let i=0;i<7&&pl.length;i++)teams[i].push(pl.shift());});
  const rest=shuffle([].concat(...pools));
  teams.forEach(t=>{while(t.length<3&&rest.length)t.push(rest.shift());});
  const cols=shuffle(TEAM_COLORS.slice());
  return teams.map((ps,i)=>{const t=lineup(ps);t.color=cols[i][1];t.name='Team '+cols[i][0];return t;});
}
const TEAM_COLORS=[['Crimson','#e04a5a'],['Cobalt','#3a7bff'],['Emerald','#2fbf71'],['Gold','#f2c03a'],['Violet','#a066f5'],['Orange','#f2873a'],['Silver','#b8c4d6']];
function teamPower(t){const f=t.fin,e=t.enf,g=t.gol;return f.spd+f.dek+f.sht+f.grt+e.chk+e.fst+e.chn+(g.rfx+g.red+g.oo+g.pok)*1.4;}
function simGame(a,b){
  const pa=teamPower(a)+rnd()*30,pb=teamPower(b)+rnd()*30, aw=pa>=pb;
  const lo=pick([1,2,3]);const hi=Math.max(5,lo+2);
  return {a,b,winner:aw?a:b,loser:aw?b:a,score:aw?[hi,lo]:[lo,hi]};
}
/* team rows (v0.18.1): name on top, then G- F- E- on the line below, each player kept whole on one line */
function rosterLine(t){const c=(k,p)=>`<span style="white-space:nowrap">${k}-#${p.num} ${lastName(p)}</span>`;
  return `<div class="rLine">${c('G',t.gol)}${c('F',t.fin)}${c('E',t.enf)}</div>`;}
function teamLine(t){return `<div class="tName">${t.color?`<i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${t.color};margin-right:5px"></i>`:''}${t.name}</div>${rosterLine(t)}`;}
/* bracket: rounds = [[{a,b,res}x4],[{a,b,res}x2],[{a,b,res}]]. Drawn as a real bracket: QF -> SF -> FINAL -> champion */
function bracketHTML(you,rounds){
  const logo=t=>CREW_LOGO[t.name]?`<span class="bkL">${crewLogoSVG(t.name)}</span>`:'';
  const slot=(t,g,full)=>{
    if(!t)return `<div class="bkT tbd"><div class="bkN">TBD</div></div>`;
    const res=g&&g.res,mark=res?(res.winner===t?' w':' l'):'',sc=res&&res.score?(g.a===t?res.score[0]:res.score[1]):'';
    const nm=t===you?`YOU · ${t.name}`:t.name;
    return `<div class="bkT${full?' full':''}${t===you?' you':''}${mark}">${logo(t)}<div class="bkN"><div class="tName">${nm}</div>${full?rosterLine(t):''}</div>${sc!==''?`<b class="bkS">${sc}</b>`:''}</div>`;};
  const names=['QUARTERFINALS','SEMIS','FINAL'];
  const cols=[4,2,1].map((n,i)=>{let gs='';for(let k=0;k<n;k++){const g=rounds[i][k];
      gs+=`<div class="bkG"><div class="bkP">${slot(g&&g.a,g,i===0)}${slot(g&&g.b,g,i===0)}${i<2?'<i class="bkJ"></i>':''}</div></div>`;}
    return `<div class="bkC"><div class="bkH">${names[i]}</div><div class="bkGs">${gs}</div></div>`;}).join('');
  const f=rounds[2][0],champ=f&&f.res?f.res.winner:null;
  const cup=`<div class="bkC"><div class="bkH">CHAMPS</div><div class="bkGs"><div class="bkG"><div class="bkCup${champ?' on':''}">🏆${champ?`${logo(champ)}<div class="tName">${champ===you?'YOU':champ.name}</div>`:'<div class="tName">?</div>'}</div></div></div></div>`;
  return `<div class="bk">${cols}${cup}</div>`;
}
const cupState={stage:null};
/* ============ CODE OF THE CUP: THE GAUNTLET. The 7 squads built from your leftovers are power ranked and you climb
   from #7 to #1. Progress saves after every game (localStorage go_gauntlet). A loss means you run that rung back. ============ */
const ALLP=()=>[...FINISHERS,...ENFORCERS,...GOALIES];
const byId=id=>ALLP().find(p=>p.id===id);
function gauntletLoad(){try{const g=JSON.parse(localStorage.getItem('go_gauntlet'));
  if(!g||!g.picks||!g.rivals)return null;
  const picks=g.picks.map(byId);if(picks.some(x=>!x))return null;
  const rivals=g.rivals.map(r=>{const t=lineup(r.ids.map(byId));t.name=r.name;t.color=r.color;return t;});
  if(rivals.some(t=>!t.fin||!t.enf||!t.gol))return null;
  return {picks,rivals,rung:g.rung|0,losses:g.losses|0,pot:g.pot|0};}catch(e){return null;}}
function gauntletSave(G){try{localStorage.setItem('go_gauntlet',JSON.stringify({picks:G.picks.map(p=>p.id),
  rivals:G.rivals.map(t=>({name:t.name,color:t.color,ids:[t.fin.id,t.enf.id,t.gol.id]})),rung:G.rung,losses:G.losses,pot:G.pot|0}));}catch(e){}}
function gauntletClear(){try{localStorage.removeItem('go_gauntlet');}catch(e){}}
function powerRating(t){return Math.round(clamp(80+(teamPower(t)-96)*1.3,65,99));}
function cupFace(p){ // little headshot in the Cup kit (away whites, or the Golds)
  const c=document.createElement('canvas'),d=2,w=84,h=74;c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#24365e');g.addColorStop(1,'#0c1428');x.fillStyle=g;x.fillRect(0,0,w,h);
  const gp=goldPick(),kit=Object.assign(gp?(gp==='away'?KIT_GOLD_AWAY:KIT_GOLD_HOME):awayKit(crewKit(p)),gp?{visor:p.visor||null}:helmOf(p));
  drawPortraitOn.noNum=true;try{drawPortrait(w/2,h-36,p,kit,null,1,x);}catch(e){}drawPortraitOn.noNum=false;
  return c.toDataURL();
}
function ladderHTML(G){
  // rivals are stored strongest first: rank 1 is the top of the ladder, you start at the bottom
  const rows=G.rivals.map((t,i)=>{const rank=i+1,idx=G.rivals.length-1-G.rung,done=i>idx,cur=i===idx;
    return `<div class="ladR${cur?' cur':''}${done?' done':''}">
      <b class="ladK">#${rank}</b>
      <div style="flex:1;min-width:0">${teamLine(t)}</div><b class="ladP">PWR ${powerRating(t)}</b>
      <span class="ladS">${done?'BEATEN':cur?'NEXT UP':''}</span></div>`;}).join('');
  const me=lineup(G.picks);
  const side=`<div class="cupSide"><div class="bkH">YOUR SQUAD</div>${[['G',me.gol],['F',me.fin],['E',me.enf]].map(([k,p])=>
    `<div class="cupFace"><img src="${cupFace(p)}" alt=""><div>${k}-#${p.num}<br>${lastName(p)}</div></div>`).join('')}
    <div class="cupVs">VS</div></div>`;
  return `<div class="cupWrap">${side}<div style="flex:1;min-width:0;text-align:left">${rows}<div style="font-family:'Russo One';font-size:12px;color:var(--gold);margin-top:6px">POT ${G.pot|0} CREDS · beat #1 for +50 more</div>${G.losses?`<div style="font-size:11px;color:var(--dim);margin-top:2px">${G.losses} loss${G.losses>1?'es':''} so far</div>`:''}</div></div>`;
}
let gauntlet=null;
const CUP_ENTRY=25,CUP_RUNG=10,CUP_CLEAR=50,CUP_RETRY=10;
async function runCup(){   // new run from the squad screen: costs the entry
  if(!canPay(CUP_ENTRY)){await broke(CUP_ENTRY);show('screen-title');checkRotate();return;}
  addCreds(-CUP_ENTRY);
  const used=sel.picks.slice();
  const rivals=cupTeams().sort((a,b)=>teamPower(b)-teamPower(a));
  gauntlet={picks:used,rivals,rung:0,losses:0,pot:0};gauntletSave(gauntlet);
  return gauntletLoop();
}
function cupCashOut(G,why){
  const pot=G.pot|0;if(pot)addCreds(pot);gauntletClear();
  cupResult('cash',`${why} Banked ${pot} creds from the pot.`);
}
async function gauntletLoop(){
  bracketKind='Cup';
  const G=gauntlet,N=G.rivals.length;G.pot=G.pot|0;
  const you=lineup(G.picks);you.name='Your Squad';
  let first=true;
  while(G.rung<N){
    const opp=G.rivals[N-1-G.rung], rank=N-G.rung;
    const btns=[{label:'DROP THE PUCK',value:'go'},{label:'SAVE & QUIT',value:'quit',cls:'ghost'}];
    if(G.pot>0)btns.push({label:`CASH OUT ${G.pot}`,value:'cash',cls:'ghost'});
    const go=await ask(first&&G.rung===0?'CODE OF THE CUP':`RUNG ${G.rung+1} OF ${N}`,
      `<div style="text-align:center;margin-bottom:6px">${first&&G.rung===0?`Welcome to the Pro Pugilist &amp; Puck Circuit. Seven squads, power ranked. Start at the bottom and fight your way to #1. Each win adds ${CUP_RUNG} to the pot.`:`Next up: <b>${opp.name}</b>, ranked #${rank}.`}</div>`+ladderHTML(G),btns,{wide:true});
    first=false;
    if(go==='cash'){cupCashOut(G,`Walked away at rung ${G.rung+1}.`);return;}
    if(go!=='go'){gauntletSave(G);show('screen-title');$('record').textContent=recordLine();checkRotate();startMusic('menu');return;}
    teams.you=you;teams.cpu=opp;opp.rank=rank; // #1 wears gold, the rest of the ladder wears black
    const res=await runMatch({cup:`GAUNTLET · #${rank}`,oppName:opp.name});
    if(!res){gauntletSave(G);return;}
    show('screen-match');
    if(res.won){G.rung++;G.pot+=CUP_RUNG;gauntletSave(G);
      if(G.rung<N)await banner(`#${rank} DOWN`,`+${CUP_RUNG} to the pot (${G.pot}) · progress saved`,1500);}
    else{
      G.losses++;gauntletSave(G);
      const opts=[];
      if(canPay(CUP_RETRY))opts.push({label:`RETRY #${rank} (${CUP_RETRY})`,value:'retry'});
      opts.push({label:'RESTART FREE',value:'restart',cls:'ghost'});
      if(G.pot>0)opts.push({label:`CASH OUT ${G.pot}`,value:'cash',cls:'ghost'});
      opts.push({label:'SAVE & QUIT',value:'quit',cls:'ghost'});
      const c=await ask(`${opp.name.toUpperCase()} HOLDS #${rank}`,`<div style="text-align:center">Pot: <b>${G.pot}</b> creds · you have <b>${wallet.creds}</b>.<br>Retry keeps your rung and pot for ${CUP_RETRY} creds. Restart is free, back to #7 with an empty pot.${canPay(CUP_RETRY)?'':'<br><i>Not enough creds to retry right now.</i>'}</div>`,opts);
      if(c==='retry'){addCreds(-CUP_RETRY);gauntletSave(G);continue;}
      if(c==='restart'){G.rung=0;G.pot=0;gauntletSave(G);continue;}
      if(c==='cash'){cupCashOut(G,`Lost to ${opp.name} at #${rank}.`);return;}
      gauntletSave(G);show('screen-title');$('record').textContent=recordLine();checkRotate();startMusic('menu');return;
    }
  }
  const total=G.pot+CUP_CLEAR;addCreds(total);
  gauntletClear();career.cups++;saveCareer();
  cupResult('champ',`Gauntlet cleared${G.losses?` with ${G.losses} loss${G.losses>1?'es':''} along the way`:' without a single loss'}. +${total} creds (pot ${G.pot} + ${CUP_CLEAR} bonus). The code was kept.`);
}
/* Turf War playoffs: your crew against the other seven, same bracket */
let playoffStake=0;
async function runTurfPlayoffs(){
  if(!canPay(turfStake)){await broke(turfStake);return;}
  playoffStake=turfStake;addCreds(-playoffStake);
  const mine=CREWS[crewSel.you];
  const you={fin:mine.fin,enf:mine.enf,enf2:null,gol:mine.gol,name:mine.name};
  const rivals=CREWS.filter(c=>c!==mine).map(c=>({fin:c.fin,enf:c.enf,enf2:null,gol:c.gol,name:c.name}));
  return runBracket(you,rivals,'TURF WAR PLAYOFFS',`Welcome to the Pro Pugilist &amp; Puck Circuit.<br>Eight crews. Three rounds. Defend your turf.<br><b>${playoffStake} creds staked</b> · semis = stake back · final = 2x · champions = 4x`,'Turf');
}
let bracketKind=null;
function playoffPay(roundLost){ // roundLost: 0 qf, 1 sf, 2 final, 3 = champions
  if(bracketKind!=='Turf'||!playoffStake)return '';
  const mult=[0,1,2,4][roundLost],pay=playoffStake*mult;playoffStake=0;
  if(pay)addCreds(pay);return pay?` +${pay} creds.`:' Stake lost.';
}
async function runBracket(you,rivals,title,sub,kind){
  bracketKind=kind;
  const field=[you,...shuffle(rivals)];
  const R=[[0,1,2,3].map(i=>({a:field[i*2],b:field[i*2+1],res:null})),[],[]];
  await ask(title,`<div style="text-align:center;margin-bottom:6px">${sub}</div>`+bracketHTML(you,R),[{label:'DROP THE PUCK',value:true}],{wide:true});
  const labels=['QUARTERFINAL','SEMIFINAL','THE FINAL'];
  for(let r=0;r<3;r++){
    const mine=R[r][0];                           // your game is always the first slot
    teams.you=you;teams.cpu=mine.b;
    const res=await runMatch({cup:labels[r],oppName:mine.b.name});
    if(!res)return;
    mine.res={a:you,b:mine.b,winner:res.won?you:mine.b,loser:res.won?mine.b:you,score:[res.you,res.cpu]};
    for(let i=1;i<R[r].length;i++){const g=R[r][i];g.res=simGame(g.a,g.b);}
    show('screen-match');
    if(!res.won){
      // finish the bracket so you can see who lifted it
      let alive=R[r].map(g=>g.res.winner);
      for(let k=r+1;k<3;k++){const pairs=[];for(let i=0;i<alive.length;i+=2){const g={a:alive[i],b:alive[i+1]};g.res=simGame(g.a,g.b);pairs.push(g);}R[k]=pairs;alive=pairs.map(g=>g.res.winner);}
      const champ=alive[0];
      await ask('KNOCKED OUT',`<div style="text-align:center;margin-bottom:6px">${mine.b.name} ends your run ${res.cpu} to ${res.you}.<br>${champ.name} ${bracketKind==='Turf'?'takes the turf':'lifts the Cup'}.</div>`+bracketHTML(you,R),[{label:'OK',value:true}],{wide:true});
      cupResult(r===2?'final':r===1?'semi':'qf',(r===2?`Lost the final to ${mine.b.name} ${res.cpu} to ${res.you}.`:`Out in the ${r===0?'quarterfinals':'semifinals'} to ${mine.b.name}. ${champ.name} ${bracketKind==='Turf'?'won the playoffs':'won the Cup'}.`)+playoffPay(r));
      return;
    }
    if(r===2){if(bracketKind==='Turf'){career.turfs++;saveCareer();}cupResult('champ',`Champions. Went through ${R[0][0].b.name}, ${R[1][0].b.name} and ${R[2][0].b.name}. The code was kept.`+playoffPay(3));return;}
    const winners=R[r].map(g=>g.res.winner);
    R[r+1]=[];for(let i=0;i<winners.length;i+=2)R[r+1].push({a:winners[i],b:winners[i+1],res:null});
    const others=R[r].slice(1).map(g=>`${g.res.winner.name} beat ${g.res.loser.name} ${g.res.score[0]} to ${g.res.score[1]}`).join('<br>');
    await ask(r===0?'ON TO THE SEMIS':'ON TO THE FINAL',`<div style="text-align:center;margin-bottom:6px">${others}</div>`+bracketHTML(you,R),[{label:r===0?'PLAY THE SEMIFINAL':'PLAY THE FINAL',value:true}],{wide:true});
  }
}
function cupResult(stage,note){
  startMusic('menu');
  if(stage==='champ'&&bracketKind==='Cup'){let first=true;try{first=localStorage.getItem('go_golds')!=='1';localStorage.setItem('go_golds','1');}catch(e){}renderKitRow();
    if(first)note+=' You earned the Golds: wear them home or away in any mode (KIT on the title screen).';}
  $('resHead').textContent=stage==='champ'?(bracketKind==='Turf'?'TURF WAR CHAMPIONS':'CUP CHAMPIONS'):stage==='cash'?'CASHED OUT':stage==='final'?'RUNNERS UP':'KNOCKED OUT';
  $('resHead').style.color=stage==='champ'||stage==='cash'?C.gold:C.riv;
  $('resScore').textContent=stage==='champ'?'🏆':stage==='cash'?'POT BANKED':stage==='final'?'LOST THE FINAL':stage==='semi'?'OUT IN THE SEMIS':'OUT IN THE QUARTERS';
  $('resNote').textContent=note;
  $('rematchBtn').textContent=bracketKind==='Turf'?'NEW PLAYOFF RUN':'NEW CUP RUN';
  $('record2').textContent=recordLine();
  show('screen-result');checkRotate();
}
$('startBtn').onclick=()=>{
  ensureAC();
  if(cupMode){runCup().catch(ignoreAbort);return;}
  if(pickup){teams.you=lineup(pickup.you);teams.cpu=lineup(pickup.cpu);}
  else{teams.you=squadTeam();teams.cpu=cpuSquad(teams.you);}
  runMatch().catch(ignoreAbort);
};
refreshRoster();
/* ============ TURF WAR: the eight regional crews as set teams. Cycle through them Madden style for your side and theirs.
   Ratings (scaled across the five crews so the gaps show: ICE 81-95, FIGHTS 78-96, GOALIE 87-94, OVR 86-92 from the average of the three):
   ICE = finisher's 4 skating/scoring stats (60%) plus the enforcer's CHECK and REACH (40%)
   FIGHTS = enforcer FISTS, CHIN, CHECK plus the finisher's FISTS and CHIN
   GOALIE = the goalie's RFLX, READ (x1.5), 1ON1 (x1.25), POKE
   ============ */
const CREW_INFO={'Great Lakes Freighters':'THUNDER BAY · OTTAWA · SYRACUSE','Plains Stallions':'WARROAD · FARGO · FLAGSTAFF',
  'St. Lawrence Tide':'MONTRÉAL · RIMOUSKI · HALIFAX','North Atlantic Gales':'DÚN LAOGHAIRE · SOUTH BOSTON · TROMSØ',
  'Eastern Bloc':'KLADNO · TRENČÍN · VLADIVOSTOK','Left Coast Lackeys':'VANCOUVER · JUNEAU · SEATTLE',
  'Low Country Swamprats':'CHARLESTON · HOUSTON · TAMPA','Via Ferrata':"DAVOS · CORTINA D'AMPEZZO · GARMISCH"};
/* scouting report shown under each crew's ratings: how they play, what they're best at, where to attack them */
const CREW_SCOUT={
 'Great Lakes Freighters':{style:'Lunch pail crew. Boardwalker drops the gloves with anybody and Brickhouse reads every shooter before he shoots.',
   best:'Best fighters in the league. Lose a goal to them and you are probably losing the fight too.',
   beat:'Slowest crew on the ice. Get a step on Touffknuks and the Freighters never catch up.'},
 'Eastern Bloc':{style:'Old school and stubborn. Novak opens the ice with pure speed, Crozcek finishes every play twice.',
   best:'Ivanov in net. Best goalie rating in the league and a 10 in 1ON1, so walking in alone rarely works.',
   beat:'Scoring is mostly Novak. Take away his lane and they run out of ideas.'},
 'Plains Stallions':{style:'Long strides and long sticks. Clapperton grinds through traffic, Longreach pokes pucks loose from the next stop.',
   best:'Solid everywhere. Good on the ice, hold their own in a fight, and Zero rarely bites on a fake.',
   beat:'Zero barely poke checks. Get in tight on him and he has to make the save the hard way.'},
 'North Atlantic Gales':{style:'Fastest crew on the ice. Hatricks buries anything from the slot and Callahan makes sure nobody touches him.',
   best:'95 ICE and Frostlund in net. Her 10 POKE strips you before you ever get a shot off.',
   beat:'Hatricks cannot fight, so the challenge looks free. Knock him out, though, and Callahan comes in to answer for him.'},
 'St. Lawrence Tide':{style:'Silk and steel. Silkmitts dangles defenders out of their skates, Vachon hits like a building.',
   best:'The best one on one move in the league with a 10 DEKE, backed by a 10 CHECK on defense.',
   beat:'Flamingeau is all reflexes. Make him guess with a deke and the angle opens up.'},
 'Left Coast Lackeys':{style:'Workhorses from the wet side. Puktuk grinds and dangles, Hackerson swings like he is still working the claim.',
   best:'A finisher who can play the body, a 9-9 goon in a fight, and Valcárcel reading every play before it happens.',
   beat:'Hackerson has no reach. Skate wide around him instead of through him.'},
 'Low Country Swamprats':{style:'Scrappers out of the swamp. McGee fights for every inch and Steelhanger hangs people on the boards.',
   best:'The toughest crew in the league. Even their finisher throws hands, and Steelhanger has 10 FISTS and a chin to match.',
   beat:'They pay for it on the ice and in net. Beat them to the puck, test Pike early, and never drop the gloves if you can help it.'},
 'Via Ferrata':{style:'Mountain people. Brunner does everything well and Braznuccio was born with brass knuckles.',
   best:'Vogt is elite on reflexes and in tight, and nobody hits harder than Braznuccio.',
   beat:'Braznuccio has an ordinary chin. Drag him into a long fight.'},
};
/* crew badges (v0.17.1): ring color, inner color, a simple emblem drawn in a 100x100 box, and a short tag on the ring */
const CREW_LOGO={
 'Great Lakes Freighters':{ring:'#1d3c78',fill:'#0d1a33',ink:'#ff8a3d',tag:'GLF',
   art:'<circle cx="50" cy="28" r="7" fill="none" stroke="INK" stroke-width="5"/><line x1="50" y1="35" x2="50" y2="74" stroke="INK" stroke-width="6" stroke-linecap="round"/><line x1="36" y1="44" x2="64" y2="44" stroke="INK" stroke-width="5" stroke-linecap="round"/><path d="M28 60 Q32 78 50 78 Q68 78 72 60" fill="none" stroke="INK" stroke-width="6" stroke-linecap="round"/><path d="M24 62 l6 -8 l4 9z M76 62 l-6 -8 l-4 9z" fill="INK"/>'},
 'Eastern Bloc':{ring:'#8e1f2c',fill:'#2a0d12',ink:'#f2c03a',tag:'EBL',
   art:'<g transform="translate(0 -3)"><path d="M24 34 V20 H32 V26 H38 V20 H46 V26 H54 V20 H62 V26 H68 V20 H76 V34 H72 V78 H78 V86 H22 V78 H28 V34 Z" fill="INK"/><g stroke="FILL" stroke-width="1.4" opacity=".5"><line x1="28" y1="34" x2="72" y2="34"/><line x1="33.5" y1="34" x2="33.5" y2="41"/><line x1="44.5" y1="34" x2="44.5" y2="41"/><line x1="55.5" y1="34" x2="55.5" y2="41"/><line x1="66.5" y1="34" x2="66.5" y2="41"/><line x1="28" y1="41" x2="72" y2="41"/><line x1="39.0" y1="41" x2="39.0" y2="48"/><line x1="50.0" y1="41" x2="50.0" y2="48"/><line x1="61.0" y1="41" x2="61.0" y2="48"/><line x1="28" y1="48" x2="72" y2="48"/><line x1="33.5" y1="48" x2="33.5" y2="55"/><line x1="44.5" y1="48" x2="44.5" y2="55"/><line x1="55.5" y1="48" x2="55.5" y2="55"/><line x1="66.5" y1="48" x2="66.5" y2="55"/><line x1="28" y1="55" x2="72" y2="55"/><line x1="39.0" y1="55" x2="39.0" y2="62"/><line x1="50.0" y1="55" x2="50.0" y2="62"/><line x1="61.0" y1="55" x2="61.0" y2="62"/><line x1="28" y1="62" x2="72" y2="62"/><line x1="33.5" y1="62" x2="33.5" y2="69"/><line x1="44.5" y1="62" x2="44.5" y2="69"/><line x1="55.5" y1="62" x2="55.5" y2="69"/><line x1="66.5" y1="62" x2="66.5" y2="69"/><line x1="28" y1="69" x2="72" y2="69"/><line x1="39.0" y1="69" x2="39.0" y2="76"/><line x1="50.0" y1="69" x2="50.0" y2="76"/><line x1="61.0" y1="69" x2="61.0" y2="76"/><line x1="28" y1="76" x2="72" y2="76"/><line x1="33.5" y1="76" x2="33.5" y2="78"/><line x1="44.5" y1="76" x2="44.5" y2="78"/><line x1="55.5" y1="76" x2="55.5" y2="78"/><line x1="66.5" y1="76" x2="66.5" y2="78"/></g><line x1="24" y1="34" x2="76" y2="34" stroke="FILL" stroke-width="2.4"/><line x1="22" y1="78" x2="78" y2="78" stroke="FILL" stroke-width="2"/><path d="M44 58 v-10 a6 6 0 0 1 12 0 v10z" fill="FILL"/><path d="M45.6 57 v-8.6 a4.4 4.4 0 0 1 8.8 0 v8.6z" fill="#ff9a3c" opacity=".85"/><line x1="50" y1="44" x2="50" y2="57" stroke="FILL" stroke-width="1.4"/><path d="M43 86 v-9 a7 7 0 0 1 14 0 v9z" fill="FILL"/></g>'},
 'Plains Stallions':{ring:'#b5872f',fill:'#2b2012',ink:'#f6deaa',tag:'PLS',
   art:'<g transform="translate(10 4.8) scale(.8)"><path d="M33 31 L24 6 L44 24z M67 31 L76 6 L56 24z" fill="INK"/><path d="M33 27 L28 13 L39 24z M67 27 L72 13 L61 24z" fill="#c9963a"/><path d="M50 17 C64 17 71 25 71 37 C71 47 67 55 65 65 C64 73 65 79 61 85 C57 92 43 92 39 85 C35 79 36 73 35 65 C33 55 29 47 29 37 C29 25 36 17 50 17z" fill="INK"/><path d="M47 30 L50 74 L53 30 Q50 27 47 30z" fill="#fff8e6" opacity=".9"/><path d="M40 22 L45 35 L48 25 L50 37 L52 25 L55 35 L60 22 Q50 14 40 22z" fill="#c9963a"/><ellipse cx="50" cy="81" rx="14" ry="10" fill="#e3c487"/><path d="M25 34 L43 41" stroke="FILL" stroke-width="5.5" stroke-linecap="round"/><path d="M75 34 L57 41" stroke="FILL" stroke-width="5.5" stroke-linecap="round"/><path d="M28 40 Q34 36.5 40 42.5 Q34 47 28 40z" fill="#1a0505"/><path d="M72 40 Q66 36.5 60 42.5 Q66 47 72 40z" fill="#1a0505"/><path d="M30 40.6 Q34 38.4 38.2 42.4 Q34 44.8 30 40.6z" fill="#ff2a2a"/><path d="M70 40.6 Q66 38.4 61.8 42.4 Q66 44.8 70 40.6z" fill="#ff2a2a"/><circle cx="34.3" cy="41.4" r="1.2" fill="#fff"/><circle cx="65.7" cy="41.4" r="1.2" fill="#fff"/><ellipse cx="44" cy="80" rx="3.4" ry="4.8" fill="FILL" transform="rotate(20 44 80)"/><ellipse cx="56" cy="80" rx="3.4" ry="4.8" fill="FILL" transform="rotate(-20 56 80)"/><path d="M42 88 Q50 85 58 88" fill="none" stroke="FILL" stroke-width="2.2" stroke-linecap="round"/><g fill="#ffffff"><path d="M40 84 Q36 88 32 89" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/><path d="M60 84 Q64 88 68 89" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/><g opacity=".85"><circle cx="30" cy="90" r="4.5"/><circle cx="24" cy="92" r="5.5"/><circle cx="17" cy="90" r="4.2"/><circle cx="20" cy="86" r="3.6"/><circle cx="12" cy="94" r="3"/></g><g opacity=".85"><circle cx="70" cy="90" r="4.5"/><circle cx="76" cy="92" r="5.5"/><circle cx="83" cy="90" r="4.2"/><circle cx="80" cy="86" r="3.6"/><circle cx="88" cy="94" r="3"/></g></g></g>'},
 'North Atlantic Gales':{ring:'#0f7d86',fill:'#08262b',ink:'#e8fbff',tag:'NAG',
   art:'<path d="M20 66 Q32 54 44 62 Q54 70 64 58 Q72 48 66 38 Q60 30 50 34 Q58 38 56 46 Q52 56 42 50 Q30 42 20 56z" fill="INK"/><path d="M22 76 Q36 68 50 76 Q64 84 78 74" fill="none" stroke="INK" stroke-width="4" stroke-linecap="round"/>'},
 'St. Lawrence Tide':{ring:'#2a5fd0',fill:'#0b1838',ink:'#ffffff',tag:'SLT',
   art:'<path d="M48 22 L48 66 L24 66z" fill="INK"/><path d="M53 30 L53 66 L72 66z" fill="INK" opacity=".8"/><path d="M22 70 h56 l-8 9 h-40z" fill="INK"/>'},
 'Left Coast Lackeys':{ring:'#2e7d4f',fill:'#0b2416',ink:'#d7e6dd',tag:'LCL',
   art:'<path d="M58 22 v36 a12 12 0 1 1 -24 0 v-6" fill="none" stroke="INK" stroke-width="6" stroke-linecap="round"/><path d="M34 46 l-6 10 h12z" fill="INK"/><circle cx="58" cy="22" r="5" fill="none" stroke="INK" stroke-width="4"/>'},
 'Low Country Swamprats':{ring:'#5f6b2a',fill:'#1c200c',ink:'#d9e08a',tag:'LCS',
   art:'<path d="M18 46 Q50 30 82 46 L82 52 Q50 44 18 52z" fill="INK"/><path d="M18 56 Q50 70 82 56 L82 62 Q50 78 18 62z" fill="INK"/><path d="M24 50 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6" fill="none" stroke="INK" stroke-width="2.5"/><circle cx="68" cy="40" r="3" fill="FILL"/>'},
 'Via Ferrata':{ring:'#6b7280',fill:'#1a1d23',ink:'#ff9a3c',tag:'VFR',
   art:'<path d="M14 74 L38 34 L50 52 L62 30 L86 74z" fill="INK"/><path d="M33 42 L38 34 L43 42z M57 38 L62 30 L67 38z" fill="#ffffff"/>'},
};
function crewLogoSVG(name){
  const L=CREW_LOGO[name];if(!L)return '';
  const art=L.art.replace(/INK/g,L.ink).replace(/FILL/g,L.fill);
  const id='cl'+L.tag;
  return `<svg viewBox="0 0 100 100" aria-label="${name}"><defs><path id="${id}" d="M16 50 A34 34 0 0 0 84 50"/></defs>
    <circle cx="50" cy="50" r="48" fill="${L.ring}"/><circle cx="50" cy="50" r="48" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.5"/>
    <circle cx="50" cy="50" r="37" fill="${L.fill}"/><g transform="translate(50 46) scale(.8) translate(-50 -50)">${art}</g>
    <text font-family="'Russo One',Impact,sans-serif" font-size="10" letter-spacing="2" fill="#fff" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${L.tag}</textPath></text></svg>`;
}
function renderCrewLogos(){
  const el=$('crewLogos');if(!el)return;
  const names=Object.keys(CREW_LOGO);
  el.innerHTML=names.slice(0,4).map(n=>`<button data-n="${n}">${crewLogoSVG(n)}</button>`).join('')+'<span class="mid"></span>'+
               names.slice(4).map(n=>`<button data-n="${n}">${crewLogoSVG(n)}</button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();ensureAC();const n=b.dataset.n,sc=CREW_SCOUT[n],c=CREWS.find(x=>x.name===n);if(!sc||!c)return;
    ask(n.toUpperCase(),`<div style="width:84px;height:84px;margin:0 auto 6px">${crewLogoSVG(n)}</div><div class="crewScout pop"><div class="csHead">${CREW_INFO[n]||''} · ${c.ice} ICE · ${c.fights} FIGHTS · ${c.goalie} GOALIE · ${c.ovr} OVR</div><p>${sc.style}</p><p><b>BEST AT</b> ${sc.best}</p><p><b>HOW TO BEAT THEM</b> ${sc.beat}</p><div class="tapClose">TAP ANYWHERE TO CLOSE</div></div>`,[],{dismiss:true});});
}
const CREWS=(()=>{const m=new Map();[...FINISHERS,...ENFORCERS,...GOALIES].forEach(p=>{if(!p.club)return;
  if(!m.has(p.club))m.set(p.club,{name:p.club});m.get(p.club)[p.role]=p;});
  const list=[...m.values()].filter(c=>c.fin&&c.enf&&c.gol);
  const raw=c=>{const f=c.fin,e=c.enf,g=c.gol;return{
    ice:(f.spd+f.dek+f.sht+f.grt)/4*.6+(e.chk+e.rch)/2*.4,
    fights:(e.fst+e.chn*.8+e.chk*.3+f.fst*.5+f.chn*.4)/3,
    goalie:(g.rfx+g.red*1.5+g.oo*1.25+g.pok)/4.75};}; // READ counts most, then 1ON1
  list.forEach(c=>c.raw=raw(c));
  // fixed scales (v0.13.2), anchored so the v0.13.1 crews kept their numbers: a stat change now moves only that crew.
  // rating = lo + (raw - rawLo) / (rawHi - rawLo) * (hi - lo), clamped 60 to 99
  const SC={ice:[7.10,7.40,81,95],fights:[6.233333,7.40,78,96],goalie:[7.421053,7.684211,87,94],ovr:[20.904386,22.078947,86,92]};
  const sc=(k,v)=>{const[r0,r1,a,b]=SC[k];return Math.round(clamp(a+(v-r0)/(r1-r0)*(b-a),60,99));};
  // OVR (v0.15.2) = the average of the three ratings you see, on a fixed 86-92 band, so it always matches the numbers shown
  list.forEach(c=>{c.ice=sc('ice',c.raw.ice);c.fights=sc('fights',c.raw.fights);c.goalie=sc('goalie',c.raw.goalie);
    const avg=(c.ice+c.fights+c.goalie)/3;c.ovr=Math.round(clamp(86+(avg-84.667)/(90.333-84.667)*6,60,99));});
  return list;})();
const crewSel={you:0,cpu:1};
function crewPanelHTML(side){
  const c=CREWS[crewSel[side]];
  return `<div class="crewSide">${side==='you'?'YOUR CREW':'THEIR CREW'}</div>
   <div class="crewTop"><button class="crewArrow" data-s="${side}" data-d="-1">‹</button>
     <div class="crewName"><b>${c.name}<button class="crewInfo" data-s="${side}" aria-label="scouting report">i</button></b><i>${CREW_INFO[c.name]||''}</i></div>
     <button class="crewArrow" data-s="${side}" data-d="1">›</button></div>
   <div class="crewMen">${['fin','enf','gol'].map(r=>`<div class="crewMan" data-r="${r}"><em>${ROLE_NAME[r]}</em><div>#${c[r].num} ${lastName(c[r])}</div></div>`).join('')}</div>
   <div class="crewRates">${[['ICE',c.ice],['FIGHTS',c.fights],['GOALIE',c.goalie],['OVR',c.ovr]].map(([l,v])=>`<div class="crewRate${l==='OVR'?' ovr':''}"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
   ${CREW_SCOUT[c.name]?`<div class="crewScout"><div class="csHead">SCOUTING REPORT</div><p>${CREW_SCOUT[c.name].style}</p>
     <p><b>BEST AT</b> ${CREW_SCOUT[c.name].best}</p><p><b>HOW TO BEAT THEM</b> ${CREW_SCOUT[c.name].beat}</p></div>`:''}`;
}
function renderCrew(side){
  setTimeout(renderStake,0);
  const el=$(side==='you'?'crewYou':'crewCpu');el.innerHTML=crewPanelHTML(side);
  const c=CREWS[crewSel[side]];
  el.querySelectorAll('.crewMan').forEach(m=>{const p=c[m.dataset.r];m.prepend(headCanvas(p,112,96,12));m.onclick=()=>openCrewCard(p);});
  const ib=el.querySelector('.crewInfo');
  if(ib)ib.onclick=e=>{e.stopPropagation();ensureAC();const sc=CREW_SCOUT[c.name];if(!sc)return;
    ask(c.name.toUpperCase(),`<div class="crewScout pop"><div class="csHead">SCOUTING REPORT · ${c.ice} ICE · ${c.fights} FIGHTS · ${c.goalie} GOALIE</div><p>${sc.style}</p><p><b>BEST AT</b> ${sc.best}</p><p><b>HOW TO BEAT THEM</b> ${sc.beat}</p><div class="tapClose">TAP ANYWHERE TO CLOSE</div></div>`,[],{dismiss:true});};
  el.querySelectorAll('.crewArrow').forEach(b=>b.onclick=e=>{e.stopPropagation();ensureAC();sfx.ding();
    const s=b.dataset.s,n=CREWS.length;let i=(crewSel[s]+(+b.dataset.d)+n)%n;
    if(i===crewSel[other(s)])i=(i+(+b.dataset.d)+n)%n; // crews can't play themselves
    crewSel[s]=i;renderCrew(s);});
}
function openCrewCard(p){
  const body=`<div class="bigCard"><div class="cTop r-${p.role}" id="bigTop">${cardTopHTML(p)}</div>
    <div class="cname">${p.name}</div><div class="ctown">📍 ${p.town||''}${p.club?` · <span style="color:#9fe3ff">${p.club}</span>`:''}</div><div class="cbio">${p.bio||''}</div>
    <div class="cflav">“${p.flavor}”</div>${statGrid(p)}<div class="tapClose">TAP ANYWHERE TO CLOSE</div></div>`;
  ask(ROLE_NAME[p.role]+' CARD',body,[],{dismiss:true});
  const top=$('bigTop');if(top)top.prepend(headCanvas(p,top.clientWidth,top.clientHeight));
}
let crewMode=false;
$('crewBtn').onclick=()=>{ensureAC();startMusic('menu');crewMode=true;cupMode=false;
  if(crewSel.you===crewSel.cpu)crewSel.cpu=(crewSel.you+1)%CREWS.length;
  show('screen-crew');renderCrew('you');renderCrew('cpu');checkRotate();};
$('crewBack').onclick=()=>{crewMode=false;show('screen-title');checkRotate();};
$('crewPlayoffs').onclick=()=>{ensureAC();runTurfPlayoffs().catch(ignoreAbort);};
async function startTurfGame(){
  if(!canPay(turfStake)){await broke(turfStake);return false;}
  const pay=Math.round(turfStake*turfOdds());
  addCreds(-turfStake);activeWager={kind:'turf',stake:turfStake,pay};
  return true;
}
$('crewGo').onclick=async()=>{
  ensureAC();bracketKind=null;
  if(!await startTurfGame())return;
  const a=CREWS[crewSel.you],b=CREWS[crewSel.cpu];
  teams.you={fin:a.fin,enf:a.enf,enf2:null,gol:a.gol,name:a.name};
  teams.cpu={fin:b.fin,enf:b.enf,enf2:null,gol:b.gol,name:b.name};
  $('rematchBtn').textContent='REMATCH';
  runMatch().catch(ignoreAbort);
};
$('cupBtn').onclick=async()=>{ensureAC();
  const saved=gauntletLoad();
  if(saved){const c=await ask('CODE OF THE CUP',`<div style="text-align:center;margin-bottom:6px">You have a gauntlet in progress: rung ${saved.rung+1} of ${saved.rivals.length}.</div>`+ladderHTML(saved),
      [{label:'CONTINUE',value:'go'},{label:'NEW RUN',value:'new',cls:'ghost'}],{wide:true});
    if(c==='go'){cupMode=true;crewMode=false;gauntlet=saved;sel.picks=saved.picks.slice();$('rematchBtn').textContent='NEW CUP RUN';gauntletLoop().catch(ignoreAbort);return;}
    if(c!=='new')return;gauntletClear();}
  openCupRoster();};
function openCupRoster(){fullBoard();cupMode=true;crewMode=false;$('rematchBtn').textContent='NEW CUP RUN';$('startBtn').textContent='START THE CUP';startMusic('menu');show('screen-roster');checkRotate();requestAnimationFrame(()=>['rowFin','rowEnf','rowGol'].forEach(id=>$(id)._arrowUpd&&$(id)._arrowUpd()));};
$('playBtn').onclick=()=>{ensureAC();cupMode=false;crewMode=false;startPickup();$('rematchBtn').textContent='REMATCH';$('startBtn').textContent=startLabel;startMusic('menu');show('screen-roster');checkRotate();requestAnimationFrame(()=>['rowFin','rowEnf','rowGol'].forEach(id=>$(id)._arrowUpd&&$(id)._arrowUpd()));};
function careerHTML(){
  const c=career,pct=c.gp?Math.round(record.w/Math.max(1,record.w+record.l)*1000)/10:0,diff=c.gf-c.ga;
  const cell=(v,l,hl)=>`<div class="${hl?'hl':''}"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="careerHead">RECORD</div><div class="careerGrid">${cell(record.w+'-'+record.l,'W-L',1)}${cell(c.gp?pct+'%':'-','WIN %')}${cell(c.streak>0?'W'+c.streak:c.streak<0?'L'+(-c.streak):'-','STREAK')}${cell(c.best||'-','BEST STREAK')}</div>
   <div class="careerHead">ON THE ICE</div><div class="careerGrid">${cell(c.gf,'GOALS FOR',1)}${cell(c.ga,'GOALS AGAINST')}${cell((diff>0?'+':'')+diff,'GOAL DIFF')}${cell(c.saves,'SAVES')}</div>
   <div class="careerHead">GLOVES OFF</div><div class="careerGrid">${cell(c.kos,"KO'S",1)}${cell(c.kod,"KO'D")}${cell(c.fw+'-'+c.fl,'FIGHTS W-L')}${cell(c.shutouts,'SHUTOUTS')}</div>
   <div class="careerHead">TROPHIES</div><div class="careerGrid">${cell(c.cups,'CUPS',1)}${cell(c.turfs,'TURF TITLES',1)}${cell(c.qp,'QUICKPLAY GP')}${cell(c.cupG+c.turfG,'CUP + TURF GP')}</div>
   <div class="tapClose">Practice and the tutorial don't count. TAP ANYWHERE TO CLOSE</div>`;
}
$('statsBtn').onclick=()=>{ensureAC();ask('CAREER',careerHTML(),[],{dismiss:true});};
$('practiceBtn').onclick=async()=>{
  ensureAC();startMusic('menu');
  const kind=await ask('PRACTICE RINK','Learn the sticks with no score on the board.',
    [{label:'ATTACK REPS',value:'atk'},{label:'DEFENSE REPS',value:'def',cls:'red'},{label:'BACK',value:null,cls:'ghost'}]);
  if(kind)runPractice(kind).catch(reportErr);
};
const RULES_HTML=`<div style="text-align:left">
    <div style="text-align:center;margin-bottom:8px"><span class="w3pc"><b>3</b>PC</span><br>Welcome to the <b>Professional Pugilist &amp; Puck Circuit</b> (3PC).</div>
    <b>The game.</b> Choose any 3 superstars. The classic squad is a Goalie, a Finisher and an Enforcer, but it's your call: the best goalie stats go in net, the best enforcer stats take goon duty, and the other one shoots. An Enforcer in net is a bad idea, a Finisher in net is worse. First to <b>5</b>, <b>win by 2</b>. A goal is <b>2 points</b>. If the trailing side can't catch up even with its next attempt, the game ends right there. A coin drops from the scoreboard: the <b>comet</b> means you shoot first, the <b>goalie mask</b> means you defend first. Every attempt starts on the light tree.<br><br>
    <b>Gloves off.</b> Give up a goal and you can send a goon after the scorer, <b>twice per game</b>: <b>knock him out</b> for <b>+1</b>. If he's still standing when the clock runs out, the scorer's team gets the <b>+1</b> and he goes <b>ON FIRE</b>: his speed, deke, shot and grit double next attempt (10 is still the max). If your goon <b>knocks out</b> their Finisher, their goon can come in as the <b>THIRD MAN IN</b>, once per game: he has to <b>KO</b> your goon to get <b>+1</b> back, otherwise yours gets another. A Finisher who beats your goon can't be avenged. Rounds <b>4, 6 and on are GOON ROUNDS</b>: the enforcers take the attempts. Goons score with <b>slap shots from distance</b>, longer reach means a harder clapper.<br><br>
    <b>Attacking:</b> left stick skates. Hold one direction and you hit a <b>BURST</b> (on a controller, squeeze a trigger to burst any time). The meter above the stick is your gas: it refills when you ease off. Right stick dekes, <b>flick it up to shoot</b>. Good dekers make goons bite, dangle mid-hit, and slip stick checks. Get past the goon and the goalie's <b>1ON1</b> aura starts working on you.<br><br>
    <b>Defending:</b> your net is at the bottom. <b>SWITCH</b> swaps goon and goalie. <b>BODY CHECK</b> is a flick at the man: right read lays him out. On a controller, pull the right stick all the way back until it says LOADED, then snap it through at him. <b>POKE</b> is the safe jab up close.<br><br>
    <b>Fighting:</b> left stick moves you. DODGE is safe and sets up a counter. PARRY at the last instant of his windup pulls his jersey over his head. Finishers hit softer but punch faster. Mashing punch on a big man gets shrugged off.<br><br>
    <b>Code of the Cup:</b> pick your 3, and the other 21 players become seven color-coded squads, power ranked. Start at #7 and fight your way up to #1. 25 creds to enter, each win adds 10 to the pot and clearing #1 adds 50. After a loss, retry for 10 creds, restart free from #7, or cash out the pot. Progress saves after every game.<br><br>
    <b>Turf War:</b> the eight regional crews as set teams. Flip through them for your side and theirs and drop the puck, or hit PLAYOFFS to take your crew through a quarterfinal, semifinal and final against the other seven.<br><br>
    <b>Cards:</b> double tap any superstar for all 12 stats. <b>CPU difficulty</b> is on the title screen.</div>`;
function showRules(){return ask('RULES & CONTROLS',RULES_HTML,[{label:'GOT IT',value:true}]);}
$('rulesBtn').onclick=()=>{startMusic('menu');showRules();};
$('rematchBtn').onclick=()=>{
  if(cupMode){runCup().catch(ignoreAbort);return;}
  if(crewMode&&bracketKind==='Turf'){runTurfPlayoffs().catch(ignoreAbort);return;}
  if(crewMode){startTurfGame().then(ok=>{if(ok)runMatch().catch(ignoreAbort);});return;}
  if(!pickup)teams.cpu=cpuSquad(teams.you); // pickup rematch: same two drafted squads run it back
  runMatch().catch(ignoreAbort);
};
$('newBtn').onclick=()=>{if(crewMode){show('screen-crew');renderCrew('you');renderCrew('cpu');checkRotate();return;}if(pickup)startPickup();show('screen-roster');checkRotate();};
/* Golds (v0.18.0): unlocked by clearing the Code of the Cup, picked on the title screen */
function renderKitRow(){
  const row=$('kitRow');if(!row)return;row.style.display=goldsUnlocked()?'flex':'none';
  const v=goldPick();row.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.kit===v));
}
$('kitRow').querySelectorAll('button').forEach(b=>b.onclick=()=>{try{localStorage.setItem('go_gold',b.dataset.kit);}catch(e){}renderKitRow();});
renderKitRow();
setDiff(diff);
renderCrewLogos();
resize();

/* ============ desktop title hero (v0.17.7) ============
   Paddy driving up the ice at Deacon, Frida waiting in the far net, the crowd losing it.
   Uses the real game drawers: ctx is pointed at the hero canvas for one frame, the camera is set
   lower and swung to the side, then everything is put back exactly as it was. */
const HERO={cv:$('hero'),last:0,mq:matchMedia('(hover:hover) and (pointer:fine) and (min-width:900px) and (min-height:780px), (max-width:600px) and (orientation:portrait) and (min-height:600px)')};
// the circled i on the league line opens the how-it-works bubble; tapping anywhere else closes it
$('infoBtn').onclick=e=>{e.stopPropagation();const b=$('infoBubble'),open=b.hidden;b.hidden=!open;$('infoBtn').setAttribute('aria-expanded',open?'true':'false');};
document.addEventListener('click',e=>{const b=$('infoBubble');if(!b.hidden&&!b.contains(e.target)){b.hidden=true;$('infoBtn').setAttribute('aria-expanded','false');}});
function heroFrame(t){
  const c=HERO.cv;
  // keep the shot from getting letterbox thin on wide short windows: width tops out at 2.6x the height
  if(innerWidth>700){const want=Math.round(Math.min(c.parentNode.clientWidth-40,1500,c.clientHeight*2.6))+'px';if(c.style.width!==want)c.style.width=want;}else if(c.style.width)c.style.width='';
  const r=c.getBoundingClientRect();if(r.width<50||r.height<50)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),pw=Math.round(r.width*dpr),ph=Math.round(r.height*dpr);
  if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph;}
  const hc=c.getContext('2d'),s=Math.max(pw/W,ph/H),ox=(pw/s-W)/2,oy=(ph/s-H)*.7; // cover, cropping more off the top crowd than the near ice: fill the box, crop the overflow evenly
  const keep=ctx,cam={...CAMV},hype=crowdHype;
  try{
    ctx=hc;hc.setTransform(1,0,0,1,0,0);hc.clearRect(0,0,pw,ph);hc.setTransform(s,0,0,s,ox*s,oy*s);
    heroReel(t,hc,s,ox,oy,pw,ph);
  }finally{ctx=keep;Object.assign(CAMV,cam);crowdHype=hype;}
}
/* ---------- 3PC highlight reel (v0.18.4): the title banner cycles made-up plays from around the league ----------
   Goals, big hits, glove saves, wraparounds and jersey-pull fights. Each clip re-casts real players from two crews in their
   home and away kits, plays about 5 seconds, and a broadcast stinger wipes to the next. */
const REEL={i:-1,t0:0,cast:null,order:[]};
const REEL_LEN=5200,REEL_KINDS=['goal','hit','save','fight','wrap'];
function reelCast(kind){
  const crews=CREWS.slice().sort(()=>rnd()-.5),A=crews[0],B=crews[1];
  const fin=kind==='fight'?(chance(.5)?A.enf:A.fin):A.fin;
  return {kind,a:fin,aK:homeKit(crewKit(fin)),e:B.enf,eK:awayKit(crewKit(B.enf)),g:B.gol,gK:awayKit(crewKit(B.gol)),
    side:chance(.5)?1:-1,top:chance(.5)};
}
function reelCaption(c){
  const a=lastName(c.a).toUpperCase(),e=lastName(c.e).toUpperCase(),g=lastName(c.g).toUpperCase();
  const pick=arr=>arr[(c.a.num+c.e.num)%arr.length];
  return {goal:pick([`${a} goes bar down on ${g}`,`${a} picks the corner on ${g}`,`${a} snipes it past ${g}`]),
    hit:pick([`${e} lays out ${a} at center ice`,`${e} sends ${a} into next week`,`${e} with the open ice hit on ${a}`]),
    save:pick([`${g} robs ${a} with the glove`,`${g} flashes the leather on ${a}`,`${g} says no to ${a}`]),
    fight:pick([`${a} and ${e} drop the mitts`,`${e} grabs a fistful of ${a}'s sweater`,`Jersey over the head: ${a} vs ${e}`]),
    wrap:pick([`${a} wraps it around on ${g}`,`${a} beats ${g} to the post`,`${a} goes around the cage and tucks it`])}[c.kind];
}
function heroReel(t,hc,s,ox,oy,pw,ph){
  if(REEL.i<0||t-REEL.t0>REEL_LEN){
    if(!REEL.order.length)REEL.order=REEL_KINDS.slice().sort(()=>rnd()-.5);
    REEL.i++;REEL.t0=t;REEL.cast=reelCast(REEL.order.shift());REEL.cap=reelCaption(REEL.cast);
  }
  const ck=REEL.cast&&REEL.cast.kind,near=ck==='goal'||ck==='save'||ck==='wrap';
  const CAMR={x:-160,rise:-.42,zoom:near?1.6:1.62,fx:RX.cx+10,fy:RB.t+(near?160:240),tx:W/2,ty:near?225:240,k:1};
  camFollow(CAMR,0,true);
  const c=REEL.cast,lt=(t-REEL.t0)/REEL_LEN,u=x=>clamp(x,0,1),ease=x=>x*x*(3-2*x);
  const netY=RB.t+78,cx=RX.cx,sd=c.side,sph=t/26;
  const sk=(p,k,x,y,o)=>drawSkater3D(x,y,{...k,...helmOf(p),p,visor:p.visor||null,skin:p.skin,fh:p.fh,num:p.num,flip:1,vx:0,ph:0,...o});
  let hype=.45,flash=0;const E=[];
  // goalie position and mood, overridden per clip
  let gx=cx+Math.sin(t/700)*6,gFlash=false;
  if(c.kind==='goal'||c.kind==='save'){
    const sh=.55; // shot moment
    const k=ease(u(lt/sh)),ax=cx+sd*(100-70*k),ay=netY+300-(180)*k;
    const aim=cx+(c.kind==='goal'?-sd*42:-sd*30);
    gx=cx+sd*12*k+(lt>sh?(c.kind==='goal'?sd*16:-sd*30)*ease(u((lt-sh)/.08)):0);
    const pf=u((lt-sh)/.1),pxx=lt<sh?ax-sd*26:lerp(ax-sd*26,aim,pf),pyy=lt<sh?ay+2:lerp(ay+2,netY+(c.kind==='goal'?-4:16),pf),pz=lt<sh?0:Math.sin(pf*Math.PI*.8)*24+pf*10;
    E.push({y:ay,d:()=>sk(c.a,c.aK,ax,ay,{view:'back',vx:-sd*80*(1-k),ph:sph,lean:-sd*.3*(1-k)})});
    E.push({y:pyy,d:()=>{if(!(c.kind==='save'&&lt>sh+.1))drawPuck3D(pxx,pyy,pz);}});
    E.push({y:netY+215,d:()=>sk(c.e,c.eK,cx-sd*130+lt*sd*50,netY+215,{view:'front',ph:sph*.6})});
    if(lt>sh+.1){hype=c.kind==='goal'?1:.85;flash=c.kind==='goal'?1-u((lt-sh-.1)/.5):0;gFlash=c.kind==='save'&&lt<sh+.45;}
  }else if(c.kind==='hit'){
    const hitAt=.5,y0=netY+215,k=u(lt/hitAt);
    const ax=lt<hitAt?cx-sd*170+sd*170*ease(k):cx+sd*(18+60*ease(u((lt-hitAt)/.3))),ay=y0+(lt<hitAt?0:-10*ease(u((lt-hitAt)/.3)));
    const ex=lt<hitAt?cx+sd*170-sd*162*ease(k):cx+sd*(8+10*u((lt-hitAt)/.4)),ey=y0+8;
    const spin=lt<hitAt?0:Math.min(1.5,(lt-hitAt)*9)*sd;
    E.push({y:ay,d:()=>sk(c.a,c.aK,ax,ay,{view:'front',flip:-sd,vx:sd*120,ph:sph,spin})});
    E.push({y:ey,d:()=>sk(c.e,c.eK,ex,ey,{view:'front',flip:sd,vx:-sd*120,ph:sph,lean:lt<hitAt?sd*.4:0})});
    if(lt<hitAt)E.push({y:ay+2,d:()=>drawPuck3D(ax+sd*22,ay+2,0)});
    else{const pf=u((lt-hitAt)/.4);E.push({y:ay,d:()=>drawPuck3D(cx+sd*(20+140*pf),y0-40*pf,0)});
      if(lt<hitAt+.18){const q=proj(cx+sd*10,y0,26),r=(20+(lt-hitAt)*500)*q.s;E.push({y:y0+20,d:()=>{ctx.save();ctx.globalAlpha=1-u((lt-hitAt)/.18);ctx.fillStyle='#fff3b0';ctx.beginPath();
        for(let i=0;i<16;i++){const a=i*Math.PI/8,rr=i%2?r*.45:r;ctx.lineTo(q.x+Math.cos(a)*rr,q.y+Math.sin(a)*rr*.8);}ctx.closePath();ctx.fill();ctx.restore();}});}
      hype=1;}
  }else if(c.kind==='fight'){
    const y0=netY+220,lunge=Math.sin(t/180),who=Math.sin(t/900)>0;
    const ax=cx-17+(who?lunge*5:0),ex=cx+17-(!who?lunge*5:0);
    // gloves and a stick on the ice
    E.push({y:y0+30,d:()=>{[[-60,40],[52,46],[-30,58]].forEach(([dx,dy],i)=>{const q=proj(cx+dx,y0+dy);ctx.fillStyle=i===2?'#2a2a2a':(i?c.eK.col:c.aK.col);ctx.beginPath();ctx.ellipse(q.x,q.y,9*q.s,5*q.s,.3*i,0,7);ctx.fill();});
      const a=proj(cx+70,y0+20),b=proj(cx+10,y0+60);ctx.strokeStyle='#8a5a2b';ctx.lineWidth=4*a.s;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}});
    E.push({y:y0,d:()=>sk(c.a,c.aK,ax,y0,{view:'front',flip:1,stick:false,pose:who&&lunge>.6?'fightRp':'fightR',lean:who?.35*lunge:-.15})});
    E.push({y:y0+1,d:()=>sk(c.e,c.eK,ex,y0,{view:'front',flip:1,stick:false,pose:!who&&lunge>.6?'fightLp':'fightL',lean:who?.15:-.35*lunge})});
    if(lunge>.85){const q=proj(who?ex-4:ax+4,y0,40);E.push({y:y0+3,d:()=>{ctx.fillStyle='#fff3b0';ctx.font=`${Math.round(14*q.s)}px 'Russo One'`;ctx.textAlign='center';ctx.fillText(chance(.5)?'POW':'WHAM',q.x,q.y);}});}
    hype=1;
  }else{ // wrap
    const sdw=sd,hw=MOUTH_HALF+40,back=netY-60;
    const P=[[cx+sdw*170,netY+250],[cx+sdw*(hw+20),netY+60],[cx+sdw*(hw+12),back],[cx-sdw*(hw+12),back],[cx-sdw*(MOUTH_HALF+26),netY+28]];
    const tt=u(lt/.7)*(P.length-1),i=Math.min(P.length-2,Math.floor(tt)),f=ease(tt-i);
    const ax=lerp(P[i][0],P[i+1][0],f),ay=lerp(P[i][1],P[i+1][1],f);
    gx=cx+clamp((ax-cx)*.7,-MOUTH_HALF+10,MOUTH_HALF-10)*(lt<.7?1:1)+(lt>.72?sdw*0:0);
    if(lt<.6)gx=cx+sdw*Math.min(MOUTH_HALF-12,40); // goalie hugs the near post, a beat late across
    else gx=lerp(cx+sdw*(MOUTH_HALF-12),cx-sdw*(MOUTH_HALF-20),u((lt-.6)/.25));
    E.push({y:ay,d:()=>sk(c.a,c.aK,ax,ay,{view:ay<netY?'front':'back',vx:(P[i+1][0]-P[i][0])>0?80:-80,ph:sph,lean:i>=2?-sdw*.45:0})});
    const tuck=u((lt-.72)/.08);
    E.push({y:ay+2,d:()=>drawPuck3D(lt<.72?ax-sdw*14:lerp(ax,cx-sdw*20,tuck),lt<.72?ay+2:lerp(ay,netY-4,tuck),0)});
    if(lt>.8){hype=1;flash=1-u((lt-.8)/.4);}
  }
  E.push({y:netY,d:()=>drawNet3D(netY,false)});
  E.push({y:netY+16,d:()=>drawGoalie3D(gx,netY+16,{...c.gK,...helmOf(c.g),p:c.g,visor:c.g.visor||null,skin:c.g.skin,num:c.g.num,braid:c.g.braid,view:'front',flash:gFlash})});
  camFollow(CAMR,0,true);
  crowdHype=hype;
  drawArena3D();drawBoards3D();drawIce3D(netY,false);
  // red goal light glow behind the net
  if(flash>0){const q=proj(cx,netY-30,60);const g=ctx.createRadialGradient(q.x,q.y,2,q.x,q.y,120*q.s);g.addColorStop(0,`rgba(255,60,60,${.55*flash})`);g.addColorStop(1,'rgba(255,60,60,0)');ctx.fillStyle=g;ctx.fillRect(q.x-130*q.s,q.y-130*q.s,260*q.s,260*q.s);}
  E.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
  // broadcast lower third and the stinger between clips, in screen pixels
  hc.setTransform(1,0,0,1,0,0);
  const k=Math.max(Math.min(pw/1000,ph/420),(window.devicePixelRatio||1)*.55),by=ph*.86, /* readable on a phone too */inA=u((t-REEL.t0)/350),outA=u((REEL.t0+REEL_LEN-t)/300),al=Math.min(inA,outA);
  hc.save();hc.globalAlpha=al;hc.font=`${Math.round(13*k)}px 'Russo One'`;
  const tag='3PC HIGHLIGHTS',cap=REEL.cap.toUpperCase();
  hc.font=`${Math.round(20*k)}px 'Russo One'`;const cw=hc.measureText(cap).width;hc.font=`${Math.round(13*k)}px 'Russo One'`;const tw=hc.measureText(tag).width;
  const w=Math.max(cw,tw)+60*k,x0=pw*.07+(1-inA)*-40*k;
  hc.fillStyle='rgba(7,11,22,.78)';hc.fillRect(x0,by-30*k,w,58*k);
  hc.fillStyle='#f2c03a';hc.fillRect(x0,by-30*k,6*k,58*k);hc.fillRect(x0,by+26*k,w,2*k);
  hc.textAlign='left';hc.fillStyle='#f2c03a';hc.fillText(tag,x0+22*k,by-10*k);
  hc.fillStyle='#e9fbff';hc.font=`${Math.round(20*k)}px 'Russo One'`;hc.fillText(cap,x0+22*k,by+16*k);
  hc.restore();
  const st=(t-REEL.t0)/220;
  if(st<1){hc.save();hc.fillStyle='#f2c03a';hc.globalAlpha=.9;const xx=pw*(st*1.4-.3);hc.beginPath();hc.moveTo(xx,0);hc.lineTo(xx+pw*.25,0);hc.lineTo(xx+pw*.15,ph);hc.lineTo(xx-pw*.1,ph);hc.closePath();hc.fill();hc.restore();}
}
function heroLoop(t){
  requestAnimationFrame(heroLoop);
  if(!HERO.mq.matches||!$('screen-title').classList.contains('active')||document.hidden)return;
  if(t-HERO.last<33)return; // about 30fps is plenty for a banner
  HERO.last=t;
  try{heroFrame(t);}catch(e){}
}
requestAnimationFrame(heroLoop);
