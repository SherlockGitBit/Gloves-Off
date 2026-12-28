from playwright.sync_api import sync_playwright
import json
JAW={'wall':'square','reach':'long','rip':'square','deacon':'square','mort':'long','bo':'wide','hank':'square','fritz':'wide',
     'dash':'pointy','buck':'square','silk':'pointy','tommy':'round','paddy':'round','kai':'square','ricky':'pointy','luca':'long',
     'octo':'wide','brick':'wide','frida':'long','zero':'round','flam':'long','mari':'pointy','lonnie':'round','anne':'pointy'}
NOSE={'wall':'bulb','reach':'long','rip':'crooked','deacon':'wide','mort':'long','bo':'bulb','hank':'crooked','fritz':'bulb','buck':'crooked',
      'dash':'button','silk':'straight','tommy':'button','paddy':'button','kai':'wide','ricky':'button','luca':'long','octo':'wide','brick':'bulb','zero':'straight','mari':'button','lonnie':'button','anne':'straight','frida':'straight'}
HD={
 'dash':dict(sk=.95,fw=.8,cw=.82,jw=.55,cl=2,chw=.18,brow=.2,eye=1.15,gap=1,nose='button',ns=.9,mw=.9,ear=1,cheek=0,mouth='cocky'),
 'buck':dict(tough=1,tape=1,neck=1.2,knit=1,sk=1.05,fw=.9,cw=.95,jw=.9,cl=4,chw=.45,brow=.7,eye=.85,gap=1.05,nose='crooked',ns=1.2,mw=1.1,ear=1.1,cheek=0,mouth='grimace'),
 'silk':dict(sk=.95,fw=.84,cw=.82,jw=.55,cl=3,chw=.2,brow=.3,eye=1,gap=.95,nose='straight',ns=.95,mw=.85,ear=.9,cheek=-1,mouth='smirk'),
 'tommy':dict(sk=1.14,fw=.95,cw=.98,jw=.78,cl=-2,chw=.35,brow=.2,eye=1.25,gap=1.05,nose='button',ns=1,mw=1.15,ear=1.2,cheek=1,mouth='gap'),
 'paddy':dict(sk=1,fw=.86,cw=.88,jw=.66,cl=0,chw=.28,brow=.3,eye=1,gap=1,nose='button',ns=.85,mw=.9,ear=1.05,cheek=.5,mouth='lopsided'),
 'kai':dict(neck=1.1,sk=1.02,fw=.9,cw=.96,jw=.85,cl=2,chw=.4,brow=.6,eye=.9,gap=1,nose='wide',ns=1.1,mw=1,ear=1,cheek=0,mouth='tongue'),
 'ricky':dict(sk=.92,fw=.78,cw=.8,jw=.52,cl=5,chw=.15,brow=.2,eye=1.35,gap=1.1,nose='long',ns=1.2,mw=1.2,ear=1.3,cheek=-1,mouth='manic'),
 'luca':dict(sk=1.05,fw=.9,cw=.86,jw=.62,cl=3,chw=.3,brow=.4,eye=.8,gap=.95,nose='long',ns=1.15,mw=.8,ear=.95,cheek=0,mouth='whistle'),
 'wall':dict(tough=1,neck=1.35,knit=1,sk=1.16,fw=1.0,cw=1.05,jw=1.0,cl=3,chw=.55,brow=1,eye=.75,gap=1.1,nose='bulb',ns=1.3,mw=1,ear=1,cheek=0,mouth='frown'),
 'reach':dict(tough=1,neck=1.0,sk=.9,fw=.78,cw=.8,jw=.62,cl=9,chw=.3,brow=.5,eye=.85,gap=.9,nose='long',ns=1.4,mw=1,ear=1.35,cheek=-1,mouth='buck'),
 'rip':dict(tough=1,stitches=1,neck=1.15,sk=1,fw=.88,cw=.9,jw=.8,cl=2,chw=.35,brow=.8,eye=.9,gap=1,nose='crooked',ns=1.1,mw=1,ear=1.1,cheek=-1,mouth='snarl'),
 'deacon':dict(tough=1,neck=1.3,sk=1.08,fw=.92,cw=.96,jw=.8,cl=1,chw=.4,brow=.4,eye=1,gap=1,nose='wide',ns=1.2,mw=1,ear=1,cheek=.5,mouth='serene'),
 'mort':dict(tough=1,neck=1.1,knit=1,sk=1.1,fw=.8,cw=.78,jw=.6,cl=7,chw=.28,brow=.6,eye=.9,gap=.95,nose='long',ns=1.3,mw=.9,ear=1,cheek=-1,mouth='deadpan'),
 'bo':dict(tough=1,cauli=1,neck=1.45,knit=1,sk=.95,fw=.95,cw=1.12,jw=1.1,cl=2,chw=.6,brow=.9,eye=.7,gap=1.05,nose='bulb',ns=1.5,mw=1.2,ear=.9,cheek=1.2,mouth='roar'),
 'hank':dict(tough=1,cauli=1,tape=1,stitches=-1,neck=1.3,knit=1,sk=1.05,fw=.9,cw=.98,jw=.95,cl=5,chw=.5,brow=.9,eye=.85,gap=1,nose='crooked',ns=1.4,mw=1.05,ear=1.25,cheek=0,mouth='busted'),
 'fritz':dict(tough=1,cauli=1,neck=1.4,knit=1,sk=1.0,fw=.9,cw=1.0,jw=1.0,cl=0,chw=.55,brow=1.0,eye=.8,gap=1.05,nose='bulb',ns=1.2,mw=.9,ear=1,cheek=.4,mouth='scowl'),
 'octo':dict(neck=1.15,sk=1.12,fw=.95,cw=.95,jw=.8,cl=1,chw=.38,brow=.7,eye=1.0,gap=1,nose='wide',ns=1.15,mw=.9,ear=1,cheek=.6,mouth='pout'),
 'brick':dict(neck=1.15,sk=1.08,fw=.9,cw=1.0,jw=.9,cl=2,chw=.45,brow=.4,eye=.85,gap=1.05,nose='bulb',ns=1.1,mw=1,ear=1,cheek=1,mouth='chew'),
 'frida':dict(sk=.98,fw=.84,cw=.84,jw=.6,cl=4,chw=.25,brow=.5,eye=1.0,gap=1,nose='straight',ns=1,mw=.9,ear=.9,cheek=-1,mouth='stern'),
 'zero':dict(sk=1.05,fw=.9,cw=.92,jw=.78,cl=3,chw=.4,brow=.4,eye=.9,gap=1,nose='straight',ns=1.1,mw=.95,ear=1,cheek=0,mouth='sidemouth'),
 'flam':dict(sk=.95,fw=.82,cw=.8,jw=.55,cl=6,chw=.18,brow=.3,eye=1.2,gap=.9,nose='beak',ns=1.4,mw=1.1,ear=1,cheek=0,mouth='beam'),
 'mari':dict(sk=.95,fw=.82,cw=.84,jw=.58,cl=1,chw=.25,brow=.2,eye=1.15,gap=1,nose='button',ns=.9,mw=.85,ear=.9,cheek=.4,mouth='soft'),
 'lonnie':dict(sk=1.0,fw=.9,cw=.95,jw=.75,cl=0,chw=.35,brow=.3,eye=1.1,gap=1.08,nose='hook',ns=1.1,mw=1.1,ear=1.1,cheek=.6,mouth='bite'),
 'anne':dict(sk=.96,fw=.82,cw=.82,jw=.58,cl=3,chw=.22,brow=.3,eye=1.05,gap=.95,nose='straight',ns=.95,mw=.9,ear=.9,cheek=-.5,mouth='sneer')}
with sync_playwright() as p:
    b=p.chromium.launch()
    g=b.new_page();g.goto('file:///home/claude/gloves-off/index.html');g.wait_for_timeout(500)
    data=g.evaluate("""(()=>ALLSTARS.map(p=>{const ck=crewKit(p);return {id:p.id,name:p.name,num:p.num,role:p.role,skin:SKINS[p.skin||0],fh:p.fh||0,visor:p.visor||null,face:p.face||{},main:ck.main,trim:ck.trim};}))()""")
    lst=[]
    for d in data:
        f=d['face'];hair=f.get('hair','#2a1a10')
        K={'helm':d['main'],'helm2':d['trim']}
        P={'skin':d['skin'],'hair':hair,'face':f,'beard':d['fh']==2,'mustache':d['fh']==1,'visor':d['visor'],'num':d['num'],'hd':HD[d['id']]}
        lst.append({'K':K,'P':P,'label':d['name'].split()[-1].upper()+(' ('+d['visor']+' visor)' if d['visor'] else '')})
    pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/gloves-off/tools/sprite_proto.html')
    pg.evaluate("""a=>{const c=document.getElementById('c'),S=3,cols=8,cw=78,ch=104;c.width=cw*cols*S;c.height=ch*3*S;const x=c.getContext('2d');x.scale(S,S);x.fillStyle='#cfe0f0';x.fillRect(0,0,cw*cols,ch*3);
      a.forEach((q,i)=>{x.save();x.translate((i%cols)*cw+cw/2,Math.floor(i/cols)*ch+46);x.scale(1.2,1.2);
        part(x,rr(-11,14,22,10,4),'#20242e',{box:[-11,14,22,10],lw:1.6});head(x,q.K,q.P,0,0,'front');x.restore();
        x.fillStyle='#16213a';x.font='bold 6px Arial';x.textAlign='center';x.fillText(q.label,(i%cols)*cw+cw/2,Math.floor(i/cols)*ch+100);});}""",lst)
    pg.wait_for_timeout(200);pg.locator('#c').screenshot(path='/tmp/faces.png');print(errs)
    b.close()
