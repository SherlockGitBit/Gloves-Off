'use strict';
/* ============ helpers ============ */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=Math.random;
const pick=a=>a[(rnd()*a.length)|0];
const chance=p=>rnd()<p;
const lerp=(a,b,t)=>a+(b-a)*t;
const dist2=(x1,y1,x2,y2)=>{const dx=x1-x2,dy=y1-y2;return Math.sqrt(dx*dx+dy*dy)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const other=s=>s==='you'?'cpu':'you';
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};

/* ============ roster (Super Mega style: real names with nicknames) ============ */
/* look: skin 0-2, fh facial hair 0 none / 1 stache / 2 beard, num jersey number
   every superstar has all 12 stats (1-10). The list shows the 4 for their role; double tap a card for all 12.
   spd  speed (accel, top speed, side to side, all in one)       dek  deke (shakes defenders, survives stick checks, dodges hits)
   sht  shot (velocity, accuracy, release, all in one)            grt  grit (fights through checks and pokes, eats punches)
   chk  checking (body and stick)                                 rch  reach (stick checks, shot angles, slap shot power, punch range)
   fst  fists (all things punching)                               chn  chin (how big a chunk the big punches take)
   rfx  reflexes   red  read   oo  1ON1 (aura: drains a shooter who got past the enforcer)   pok  poke checks
   ooType: where a goalie's 1ON1 aura is strongest: all, close, clutch, far (far out and hugging the pipes) */
const ST=(spd,dek,sht,grt,chk,rch,fst,chn,rfx,red,oo,pok)=>({spd,dek,sht,grt,chk,rch,fst,chn,rfx,red,oo,pok});
/* stat caps by type: Finishers top out at 7 in enforcer stats and 3 in goalie stats; Enforcers at 7 in finisher stats
   and 4 in goalie stats. Buck is the only Finisher with real enforcer value; Rip and Morty are the least bad goalie fill-ins
   among the Enforcers; Sal is the only Goalie who is even slightly useful as an Enforcer.
   face: portrait details (eyes, brow, mouth, hair color, extras) for the headshot thumbnails
   SIGNATURE RULE (v0.11.0): in their 4 role stats every superstar has one 10, or a 9-9, or an 8-8-8, and the rest sit at 7 or under.
   Per role, four players own a 10 and one is the balanced pick. Finishers: Dash SPD, Felix DEKE, Paddy SHOT (plus 9 DEKE), Buck GRIT,
   Tommy 8-8-8. Enforcers: Wall CHECK, Gus REACH, Deacon FISTS, Mort CHIN, Rip 8-8-8. Goalies: Maxi RFLX, Sal READ, Octavio 1ON1
   (plus 9 RFLX), Frida POKE, Johnny 9 READ 8 RFLX 8 1ON1.
   town + bio: hometown and blurb on the player cards
   club: regional crew (v0.12.3), one finisher, enforcer and goalie each: Eastern Bloc (Novak, Crozcek, Ivanov),
   North Atlantic Gales (Hatricks, Callahan, Frostlund), St. Lawrence Tide (Silkmitts, Vachon, Flamingeau),
   Great Lakes Freighters (Touffknuks, Brickhouse, Boardwalker), Plains Stallions (Clapperton, Longreach, Zero),
   Left Coast Lackeys (Puktuk, Hackerson, Valcárcel), Low Country Swamprats (McGee, Steelhanger, Pike), Via Ferrata (Brunner, Braznuccio, Vogt) (v0.14.1) */
const FINISHERS=[
 {id:'dash',  name:"Dash Novak",          ...ST(10,7,6,6,3,5,5,5,1,2,1,2),  visor:'clear', num:9, skin:0,fh:0, club:'Eastern Bloc', town:'Kladno, Czechia', bio:'They used to call him the Flash, but because he blew up a Soviet munitions depot. He did escape quickly though.',
   flavor:'First three strides are criminal.',
   face:{eyes:'wide',brow:'raised',mouth:'grin',hair:'#e3c063',extra:['eyeblack']}},
 {id:'buck',  name:"Bucky 'Buckin' Clapperton",   ...ST(5,4,9,10,5,5,7,7,1,2,1,1),  slapper:true, num:44,skin:1,fh:2, club:'Plains Stallions', town:'Warroad, Minnesota', bio:'His shooting practice always attracts Revolutionary War reenactors bringing him cannon balls.',
   flavor:"The 'Clapshot' heard round the world.",
   face:{eyes:'narrow',brow:'angry',mouth:'flat',hair:'#3d2a16',extra:['bandage']}},
 {id:'silk',  name:"Felix 'Feline' Silkmitts",    ...ST(6,10,6,5,2,4,5,5,2,3,2,3),   num:13,skin:0,fh:1, club:'St. Lawrence Tide', town:'Montréal, Québec', bio:'Sells signed ankle braces to every goon he has ever dangled. Business is good.',
   flavor:'Ankles for sale. Inquire within. No refunds.',
   face:{eyes:'lidded',brow:'one',mouth:'smirk',hair:'#1c1612',extra:[]}},
 {id:'tommy', name:"Tommy 'Topshelf' Touffknuks", ...ST(8,6,8,8,3,5,5,5,1,2,1,1),   num:21,skin:2,fh:0, club:'Great Lakes Freighters', town:'Thunder Bay, Ontario', bio:'5-Time Arctic Pipeline Champion and a 4-a-game cookie eater.',
   flavor:'Lives where mama hides the cookies.',
   face:{eyes:'wide',brow:'raised',mouth:'gap',hair:'#141010',extra:['freckles']}},
 {id:'paddy', name:"Paddy 'Thrice' Hatricks",     ...ST(7,9,10,6,1,3,2,2,1,1,1,1), visor:'dark', num:19,skin:0,fh:0, club:'North Atlantic Gales', town:'Dún Laoghaire, Ireland', bio:'Learned to shoot on a frozen bog. Scored three in a game three games running, so everyone calls him Thrice.',
   flavor:'The Puck goeth where Patrick sayeth.',
   face:{eyes:'wink',brow:'one',mouth:'smirk',hair:'#c2602a',extra:['freckles','stubble']}},
 {id:'kai',   name:"Kai 'Gaffer' Puktuk",      ...ST(7,9,7,9,6,7,3,4,1,2,1,1),  num:18,skin:0,fh:0, club:'Left Coast Lackeys', town:'Vancouver, British Columbia', bio:'Commercial fisherman. Works a gaff hook all summer and works defensemen all winter.',
   flavor:'Hooks the puck like a halibut and never lets go.',
   face:{eyes:'intense',brow:'flat',mouth:'smirk',hair:'#111',extra:[]}},
 {id:'ricky', name:"Gristle 'Tweaks' McGee",  ...ST(7,9,7,9,3,3,7,6,1,1,1,2),  num:11,skin:1,fh:1, club:'Low Country Swamprats', town:'Charleston, South Carolina', bio:'Learned the game on rollerblades in a mall parking lot, eating scraps from strangers.',
   flavor:'Small, mean and never quits.',
   face:{eyes:'wide',brow:'raised',mouth:'grin',hair:'#2a1a10',extra:['eyeblack']}},
 {id:'luca',  name:"Luca 'The Chalet' Brunner",    ...ST(8,8,8,6,3,4,4,4,1,2,1,1),  visor:'dark', num:23,skin:0,fh:0, club:'Via Ferrata', town:'Davos, Switzerland', bio:"Swiss precision on skates. A pro's pro.",
   flavor:'Never early, never late, never misses.',
   face:{eyes:'small',brow:'flat',mouth:'smirk',hair:'#3a2a1a',extra:[]}},
];
const ENFORCERS=[
 {id:'wall',  name:"Wallace 'WallMan' Vachon",    ...ST(4,2,5,6,10,6,7,7,1,2,1,2), num:4, skin:0,fh:2, club:'St. Lawrence Tide', town:'Rimouski, Québec', bio:'The local zoning board officially classifies him as a structure.',
   flavor:'No Admittance. This is a wall.',
   face:{eyes:'narrow',brow:'uni',mouth:'flat',hair:'#4a3420',extra:['scar']}},
 {id:'reach', name:"Gus 'SchoolBus' Longreach",   ...ST(4,3,7,6,7,10,6,7,2,2,1,3),  num:71,skin:1,fh:0, club:'Plains Stallions', town:'Fargo, North Dakota', bio:'Former school bus driver. Can poke a puck loose from the next stop.',
   flavor:'He reaches, he teaches. The SchoolBus gets its way.',
   face:{eyes:'small',brow:'flat',mouth:'gap',hair:'#202020',extra:['bald']}},
 {id:'rip',   name:"Rip 'n Dip' Callahan",        ...ST(7,4,6,5,8,5,9,8,4,4,3,4),   num:26,skin:0,fh:1, club:'North Atlantic Gales', town:'South Boston, Massachusetts', bio:'Owes three bookies. Pays every one of them in penalty minutes.',
   flavor:'Furious hands. Skates and checks to settle his debts.',
   face:{eyes:'narrow',brow:'angry',mouth:'snarl',hair:'#5a3b1e',extra:['blackeye']}},
 {id:'deacon',name:'Deacon Boardwalker',          ...ST(5,3,6,7,7,6,10,7,1,2,2,2),  visor:'dark', num:8, skin:2,fh:2, club:'Great Lakes Freighters', town:'Ottawa, Ontario', bio:'Ordained minister. Officiates the wedding, then the fight at the reception.',
   flavor:"Will politely walk you down the boards. 'Hands of Justice' show no mercy.",
   face:{eyes:'closed',brow:'flat',mouth:'serene',hair:'#111',extra:[]}},
 {id:'mort',  name:"Morty 'The Mortician' Crozcek",...ST(5,2,7,6,7,7,6,10,4,3,4,4),  num:55,skin:0,fh:1, club:'Eastern Bloc', town:'Trenčín, Slovakia', bio:'Runs the family funeral home in the offseason. Measures opponents on sight.',
   flavor:'No expression. He finishes every play, twice.',
   face:{eyes:'lidded',brow:'flat',mouth:'flat',hair:'#2a2a2a',extra:['darkcircles','pale']}},
 {id:'bo',    name:"Goldy 'Cleaver' Hackerson",      ...ST(1,1,2,2,7,4,9,9,4,2,4,5),  num:6, skin:0,fh:2, club:'Left Coast Lackeys', town:'Juneau, Alaska', bio:'Son of a gold miner who won the famous Fort Knox Battle Royale boxing event.',
   flavor:'Swings the stick like his father swung the pickaxe.',
   face:{eyes:'small',brow:'uni',mouth:'snarl',hair:'#8a4a22',extra:['scar']}},
 {id:'hank',  name:"Hank Steelhanger",     ...ST(5,3,5,6,6,5,10,7,1,1,1,1), visor:'clear', num:92,skin:0,fh:2, club:'Low Country Swamprats', town:'Houston, Texas', bio:'Hung steel on Houston high rises before he started hanging guys on the boards.',
   flavor:'Ever been punched by an industrial port crane?',
   face:{eyes:'narrow',brow:'angry',mouth:'gap',hair:'#6b4a2a',extra:['stubble','blackeye']}},
 {id:'fritz', name:"Rocco Braznuccio",      ...ST(4,2,4,6,7,7,10,6,1,1,1,1), visor:'dark', num:77,skin:1,fh:1, club:'Via Ferrata', town:"Cortina d'Ampezzo, Italy", bio:'Generations of rock climbers in his little alpine village bred him a pair of natural brass knuckles.',
   flavor:"If you score somethin', you better not say nothin'.",
   face:{eyes:'lidded',brow:'angry',mouth:'flat',hair:'#140e0a',extra:['stubble']}},
];
const GOALIES=[
 {id:'octo', name:"Octavio 'OcNova' Ivanov",      ...ST(2,1,1,3,2,4,2,3,9,6,10,6), ooType:'all',   num:31,skin:1,fh:1, club:'Eastern Bloc', town:'Vladivostok, Russia', bio:'Built a sub-level into his house for the octopus pools.',
   flavor:'Eight limbs. Allegedly. Undisputed king one on one.',
   face:{eyes:'intense',brow:'angry',mouth:'flat',hair:'#2a1a10',extra:[]}},
 {id:'brick',name:"Sally Brickhouse",       ...ST(2,1,2,6,5,6,5,4,7,10,8,4),  ooType:'close', num:35,skin:0,fh:2, club:'Great Lakes Freighters', town:'Syracuse, New York', bio:'Stonemason by trade. Has never once been late to the crease.',
   flavor:'Already there before you shoot. Brick wall up close.',
   face:{eyes:'narrow',brow:'flat',mouth:'smirk',hair:'#3a2a1a',extra:['gum']}},
 {id:'frida',name:"Frida Frostlund", ...ST(3,2,1,3,1,4,1,2,7,7,7,10), ooType:'all',   visor:'clear', num:29,skin:0,fh:0, braid:'#eef3ff', club:'North Atlantic Gales', town:'Tromsø, Norway', bio:'Mother of 7 decorated Olympians. None of them have ever scored on her.',
   flavor:'Lone Mother Wolf. Icy poker from Niflheim.',
   face:{eyes:'icy',brow:'angry',mouth:'flat',hair:'#eef3ff',extra:['warpaint','braids','lashes']}},
 {id:'zero', name:"Johnny 'No Chance' Zero",      ...ST(2,1,1,3,2,4,2,3,8,9,8,4),  ooType:'clutch',visor:'dark', num:1, skin:2,fh:0, club:'Plains Stallions', town:'Flagstaff, Arizona', bio:'Resting heart rate of 31. Took number 1 because 0 felt too flashy.',
   flavor:'Heart rate of a cactus. There when you need him the most.',
   face:{eyes:'lidded',brow:'flat',mouth:'flat',hair:'#111',extra:['toothpick']}},
 {id:'flam', name:"Maxi 'The Wing' Flamingeau",   ...ST(3,1,1,2,1,6,1,2,10,7,7,6),  ooType:'far',   num:30,skin:0,fh:0, club:'St. Lawrence Tide', town:'Halifax, Nova Scotia', bio:'Raised on a flamingo sanctuary. Sleeps standing on one leg, saves the same way.',
   flavor:'Naturally chicken winged. Strong poultry signal in DNA test.',
   face:{eyes:'wide',brow:'wing',mouth:'grin',hair:'#d9a24e',nose:'beak',extra:[]}},
 {id:'mari',  name:"Marisol 'Arisol' Valcárcel",      ...ST(2,3,2,4,3,4,3,5,6,10,7,6), num:39,skin:1,fh:0, club:'Left Coast Lackeys', town:'Seattle, Washington', bio:'She knows your thoughts. Often accused of witchcraft. League investigations found nothing.',
   flavor:'Reads the shot before you have thought of it.',
   face:{eyes:'lidded',brow:'wing',mouth:'serene',hair:'#1a1010',extra:['lashes','braids']}},
 {id:'lonnie',name:"Lonnie 'Gator' Pike",          ...ST(3,2,3,5,4,5,4,6,7,7,5,10), num:40,skin:0,fh:0, club:'Low Country Swamprats', town:'Tampa, Florida', bio:'Spent summers wrestling alligators on the Gulf. Pucks bite less.',
   flavor:'Poke check like a gator snap.',
   face:{eyes:'wide',brow:'flat',mouth:'grin',hair:'#d9a24e',extra:['freckles']}},
 {id:'anne',  name:"Anneliese Vogt", ...ST(2,3,2,4,3,4,3,4,9,7,9,5), num:33,skin:0,fh:0, club:'Via Ferrata', town:'Garmisch, Germany', bio:'Daughter of a chicken farmer. Her mother would throw eggs at her. She learned to catch them.',
   flavor:'Stare compared to Medusa. Players report paralysis, even hypnosis, when trying to place the puck.',
   face:{eyes:'intense',brow:'wing',mouth:'flat',hair:'#f0d58a',extra:['lashes','braids']}},
];
const ALLSTARS=[...FINISHERS,...ENFORCERS,...GOALIES];
FINISHERS.forEach(p=>p.role='fin');ENFORCERS.forEach(p=>p.role='enf');GOALIES.forEach(p=>p.role='gol');
const STAT_LABELS=[['spd','SPD'],['dek','DEKE'],['sht','SHOT'],['grt','GRIT'],['chk','CHECK'],['rch','REACH'],['fst','FISTS'],['chn','CHIN'],['rfx','RFLX'],['red','READ'],['oo','1ON1'],['pok','POKE']];
const ROLE_STATS={fin:['spd','dek','sht','grt'],enf:['chk','rch','fst','chn'],gol:['rfx','red','oo','pok']};
/* fight kit: Finishers hit at 60% of an Enforcer's power but punch 1.25x faster. Speed comes from SPD (Rip is fast-handed).
   reach stretches punch range (Gus gets a couple inches on everyone), grit shrinks every punch taken and shrugs off spam,
   chin shrinks the big ones (counters, haymakers, clean shots). */
function fightKit(p){
  const fin=p.role==='fin';
  return {pow:p.fst*(fin?.6:1),chn:p.chn,spd:p.spd,grt:p.grt,rch:p.rch,fin,fast:fin?1.25:1,name:p.name};
}
const shortName=p=>p.name.split(' ').pop();
const SKINS=['#e8c39a','#c68e5f','#8a5a3b'];

/* ============ difficulty ============ */
let diff='rookie';
try{if(localStorage.getItem('go_diff')==='pro')diff='pro';}catch(e){}
const DIFFS={
  rookie:{tele:1.45,chase:.75,lungeP:.45,biteP:.5, gTrack:.5, gRead:-2,atkV:.78,smart:.65},
  pro:   {tele:1.0, chase:.95,lungeP:.7, biteP:.22,gTrack:.8, gRead:0, atkV:1,  smart:1},
};
function setDiff(d){diff=d;try{localStorage.setItem('go_diff',d)}catch(e){}
  $('segRookie').classList.toggle('on',d==='rookie');$('segPro').classList.toggle('on',d==='pro');}
$('segRookie').onclick=()=>setDiff('rookie');
$('segPro').onclick=()=>setDiff('pro');

