from playwright.sync_api import sync_playwright
import json,sys
A,B=int(sys.argv[1]),int(sys.argv[2])
def target(n):
    if n<=3:return .9
    if n%5==0:return .45
    return .82-.25*min(1,(n-4)/36)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(800);pg.add_script_tag(path='tools/batbot2.js')
    if A==0:
        print(pg.evaluate("_batBot(10,1.0,3)"));sys.exit()
    res={}
    for n in range(A,B+1):
        lo,hi=.3,2.0;tg=target(n);best=None
        for it in range(6):
            K=(lo+hi)/2;r=pg.evaluate(f"_batBot({n},{K},16)")
            if r['wr']>tg:lo=K
            else:hi=K
        K=round((lo+hi)/2,3);r=pg.evaluate(f"_batBot({n},{K},24)");res[n]=K
        print(n,'K',K,'target',round(tg,2),'wr',round(r['wr'],2),'en',r['en'],'ms',round(r['ms']),flush=True)
    json.dump(res,open(f'tools/batcal_{A}.json','w'))
    b.close()
