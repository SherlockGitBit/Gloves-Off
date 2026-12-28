from playwright.sync_api import sync_playwright
import json
BUILD={ # height inches, weight lbs. Enforcers big except Rip (skater) and Rocco (short and wide). Finishers lean.
 'dash':(70,175),'buck':(73,208),'silk':(69,168),'tommy':(71,184),'paddy':(71,178),'kai':(72,192),'ricky':(68,170),'luca':(72,182),
 'wall':(76,236),'reach':(79,226),'rip':(72,198),'deacon':(75,232),'mort':(77,242),'bo':(74,252),'hank':(75,238),'fritz':(71,228),
 'octo':(73,196),'brick':(72,212),'frida':(74,186),'zero':(75,204),'flam':(76,190),'mari':(70,170),'lonnie':(72,200),'anne':(71,176)}
with sync_playwright() as p:
    b=p.chromium.launch()
    g=b.new_page();g.goto('file:///home/claude/gloves-off/index.html');g.wait_for_timeout(500)
    data=g.evaluate("""(()=>ALLSTARS.map(p=>{const ck=crewKit(p);return {id:p.id,name:p.name,num:p.num,role:p.role,skin:SKINS[p.skin||0],fh:p.fh||0,visor:p.visor||null,hair:(p.face&&p.face.hair)||'#2a1a10',main:ck.main,trim:ck.trim,numc:ck.num,club:p.club};}))()""")
    shade=lambda h,f:'#%02x%02x%02x'%tuple(max(0,min(255,round(int(h[i:i+2],16)*f))) for i in (1,3,5))
    lst=[]
    tat=['skull','tribal']
    k=0
    for d in data:
        if d['role']=='gol':continue
        ht,wt=BUILD[d['id']]
        hs=(ht/72)**2.4; ws=((wt/ht**2)/(190/72**2))**1.1
        short=(d['role']=='enf' and d['id']!='rip') or d['id']=='buck'
        K={'short':short,'jersey':d['main'],'yoke':shade(d['main'],.75),'sleeve':d['main'],'stripe':d['trim'],'stripe2':shade(d['main'],.75),'pants':shade(d['main'],.35),'pantsStripe':d['trim'],
           'sock':d['main'],'sockStripe':d['trim'],'sockStripe2':shade(d['main'],.75),'glove':shade(d['main'],.35),'gloveCuff':d['main'],'helm':d['main'],'helm2':d['trim'],'num':d['numc'],'numOut':shade(d['main'],.5),
           'crestBg':d['trim'],'crestFg':d['main'],'crest':d['club'].split()[-1][0]}
        last=d['name'].split()[-1].upper()
        P={'skin':d['skin'],'hair':d['hair'],'beard':d['fh']==2,'stubble':d['fh']==1,'visor':d['visor'],'num':d['num'],'name':last,'hs':hs,'ws':ws}
        if short:P['tattoo']=tat[k%2];k+=1
        lst.append({'K':K,'P':P,'label':f"{last} {ht//12}'{ht%12}\" {wt}",'role':d['role'],'ht':ht})
    lst.sort(key=lambda q:(q['role']!='fin',q['ht']))
    pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/gloves-off/tools/sprite_proto.html')
    pg.evaluate("a=>renderList(a,8)",lst);pg.wait_for_timeout(200)
    pg.locator('#c').screenshot(path='/tmp/lineup.png');print(errs)
    b.close()
