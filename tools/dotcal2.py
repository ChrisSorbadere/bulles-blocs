from playwright.sync_api import sync_playwright
import json,sys
A,B=int(sys.argv[1]),int(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':400,'height':820});pg.set_default_timeout(3600000)
    pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(800);pg.add_script_tag(path='tools/dotbot2.js')
    res={}
    for n in range(A,B+1):
        r=sorted(pg.evaluate(f"_dotBot({n},30)"));res[n]=r;print(n,'p50',r[15],'p70',r[21],'max',r[-1],flush=True)
    json.dump(res,open(f'tools/dotcal_{A}.json','w'))
    b.close()
