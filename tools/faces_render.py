from playwright.sync_api import sync_playwright
import json
JAW={'wall':'square','reach':'long','rip':'square','deacon':'square','mort':'long','bo':'wide','hank':'square','fritz':'wide',
     'dash':'pointy','buck':'square','silk':'pointy','tommy':'round','paddy':'round','kai':'square','ricky':'pointy','luca':'long',
     'octo':'wide','brick':'wide','frida':'long','zero':'round','flam':'long','mari':'pointy','lonnie':'round','anne':'pointy'}
NOSE={'wall':'bulb','reach':'long','rip':'crooked','deacon':'wide','mort':'long','bo':'bulb','hank':'crooked','fritz':'bulb','buck':'crooked',
      'dash':'button','silk':'straight','tommy':'button','paddy':'button','kai':'wide','ricky':'button','luca':'long','octo':'wide','brick':'bulb','zero':'straight','mari':'button','lonnie':'button','anne':'straight','frida':'straight'}
with sync_playwright() as p:
    b=p.chromium.launch()
    g=b.new_page();g.goto('file:///home/claude/gloves-off/index.html');g.wait_for_timeout(500)
    data=g.evaluate("""(()=>ALLSTARS.map(p=>{const ck=crewKit(p);return {id:p.id,name:p.name,num:p.num,role:p.role,skin:SKINS[p.skin||0],fh:p.fh||0,visor:p.visor||null,face:p.face||{},main:ck.main,trim:ck.trim};}))()""")
    lst=[]
    for d in data:
        f=d['face'];hair=f.get('hair','#2a1a10')
        K={'helm':d['main'],'helm2':d['trim']}
        P={'skin':d['skin'],'hair':hair,'face':f,'beard':d['fh']==2,'mustache':d['fh']==1,'visor':d['visor'],'num':d['num'],'jaw':JAW[d['id']],'nose':f.get('nose',NOSE.get(d['id'],'straight'))}
        lst.append({'K':K,'P':P,'label':d['name'].split()[-1].upper()+(' ('+d['visor']+' visor)' if d['visor'] else '')})
    pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/gloves-off/tools/sprite_proto.html')
    pg.evaluate("""a=>{const c=document.getElementById('c'),S=3,cols=8,cw=78,ch=96;c.width=cw*cols*S;c.height=ch*3*S;const x=c.getContext('2d');x.scale(S,S);x.fillStyle='#cfe0f0';x.fillRect(0,0,cw*cols,ch*3);
      a.forEach((q,i)=>{x.save();x.translate((i%cols)*cw+cw/2,Math.floor(i/cols)*ch+44);x.scale(1.25,1.25);
        part(x,rr(-11,14,22,10,4),'#20242e',{box:[-11,14,22,10],lw:1.6});head(x,q.K,q.P,0,0,'front');x.restore();
        x.fillStyle='#16213a';x.font='bold 6px Arial';x.textAlign='center';x.fillText(q.label,(i%cols)*cw+cw/2,Math.floor(i/cols)*ch+92);});}""",lst)
    pg.wait_for_timeout(200);pg.locator('#c').screenshot(path='/tmp/faces.png');print(errs)
    b.close()
