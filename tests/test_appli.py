"""Tests de Mes jeux. Lancer : python3 tests/test_appli.py [mot du nom d'un test]"""
import json, sys, time, traceback
from outils import Banc, lis, demande, attends

B = Banc()
PROG = {'bb.bubBest.0': 5000, 'bb.blkBest': 900, 'bb.engStars': [3, 2], 'bb.pavBest': {'5-180-let': 80}, 'bb.pavTot': {'n': 500, 'w': 9, 'll': 9, 'L': 'CHAUSSURE'},
        'bb.season': {'id': 1, 'v': {'bub0': 5000, 'blkC': 900, 'engL': 2}, 'blkA': [1, 2], 'cdy': {'1': 3}}}
JEUX = 'bub blk cdy sol sdk mns dam bil yam mot pav dot fus jet qua bac non tuy eng tar bat trc epi'.split()
def sync(*P):
    for p in P: p.evaluate("Duel.sync()")
    P[0].wait_for_timeout(300)
def defi(i, a, par='Chris', s=30): return {'id': i, 'by': par, 'to': a, 'lang': 'fr', 'size': 5, 'dur': 180, 'seed': 7, 'r': 'let', 'p': par, 's': s, 'n': 8, 'w': 'TEST MOTS'}


def test_un_envoi_ne_peut_plus_effacer_les_telephones():
    a = B.tel(donnees=PROG); B.feuille.pose('Blanca', {'wid': 9e14, 'sid': 9e15}); sync(a); a.wait_for_timeout(500)
    assert lis(a, 'bb.bubBest.0') == 5000 and lis(a, 'bb.engStars') == [3, 2]
    assert lis(a, 'bb.season')['v']['bub0'] == 5000, 'manche au numéro absurde acceptée'

def test_donnees_etrangeres_jamais_executees():
    x = '<img src=x onerror="window.PIRATE=1">'; t = int(time.time() * 1000)
    a = B.tel(donnees=PROG)
    B.feuille.pose('Blanca', {'sid': 1, 'ver': 101, 'play': {'start': '2026-12-01', 'limit': x, 'total': 100, 'days': {x: 5}, 'g': {x: 50}, 'streak': x},
        'pavLive': {'id': 5, 'by': 'Blanca', 'to': 'Chris', 'st': 'inv', 'lang': 'fr', 'size': x, 'dur': 180, 'rule': 'let', 'seed': 3},
        'pavC': [{**defi(t, 'Chris', 'Blanca'), 'size': x}, {**defi(t + 1, 'Chris', 'Blanca'), 's': x}], 'pavB': {x: 3}, 'pavT': {'n': x, 'L': x}, 'pavPlus': {'add': {'fr': [x, 'ABACA']}, 'del': {}},
        'bac': {'g': [{'id': 3, 'by': 'Blanca', 'to': 'Chris', 'L': 'P', 'l': 'fr', 'a': [x] * 5}]}, 'qua': {'on': True, 'g': [{'id': x}]}})
    sync(a)
    for e in ['times', 'duel', 'pav', 'bac', 'qua', 'home']: a.evaluate("e=>show(e)", e); a.wait_for_timeout(500)
    a.evaluate("show('pav')"); a.click('#pav-hall'); a.wait_for_timeout(300); a.click('#pav-hb'); a.click('#pav-pl'); a.wait_for_timeout(300)
    assert 'ABACA' in a.inner_text('#pav-ov')
    assert a.evaluate("window.PIRATE") is None and a.evaluate("document.querySelectorAll('img[src=x]').length") == 0 and not a.erreurs, a.erreurs

def test_code_du_duel():
    a = B.tel(code=None); sync(a); a.evaluate("show('duel')"); a.wait_for_timeout(300)
    assert 'Code du Duel' in a.inner_text('#duel-status') and not B.feuille.lignes
    a.click('#duel-code'); a.fill('#code-in', 'mauvaiscode12345678'); a.click('#code-ok'); a.wait_for_timeout(400)
    assert 'refusé' in a.inner_text('#code-msg') and lis(a, 'bb.code') is None
    a.fill('#code-in', B.url + '#code=' + B.feuille.code); a.click('#code-ok'); a.wait_for_timeout(500)
    assert not a.is_visible('#code') and 'Chris' in B.feuille.lignes
    b = B.tel('Blanca', code=None, url='#code=' + B.feuille.code); b.wait_for_timeout(500)
    assert lis(b, 'bb.code') == B.feuille.code and '#' not in b.url and 'Blanca' in B.feuille.lignes

def test_manou_sans_effacement():
    m = B.tel('Manou', url='?seul=pave'); m.evaluate("show('duel')"); m.wait_for_timeout(300)
    assert not m.is_visible('#duel-wipe')
    m.evaluate("show('home')"); assert m.evaluate("[...document.querySelectorAll('#home .tile')].filter(e=>e.offsetParent).map(e=>e.dataset.g)") == ['pav']
    assert not m.is_visible('#resume') and not m.is_visible('#days') and m.is_visible('#save-go')

def test_effacer_ne_touche_que_ce_telephone():
    a = B.tel(donnees=PROG); b = B.tel('Blanca', PROG); sync(a, b)
    a.evaluate("show('duel')"); a.click('#duel-wipe'); a.click('#ask-yes'); a.wait_for_timeout(1000); sync(a, b); b.wait_for_timeout(400)
    assert lis(a, 'bb.bubBest.0') is None and lis(b, 'bb.bubBest.0') == 5000

def test_nouveau_telephone_reprend_ses_scores():
    a = B.tel(donnees={**PROG, 'bb.play2': {'start': '2026-01-01', 'limit': 3600, 'days': {'2026-01-01': {'s': 5000, 'g': {'pav': 5000}}}, 'warn': {}}}); sync(a); avant = json.dumps(B.feuille.lignes['Chris']['d']['bub'])
    b = B.tel(None, neuf=True); b.click('#who [data-p=Chris]'); b.wait_for_timeout(800)
    assert demande(b) == 'Scores retrouvés' and json.dumps(B.feuille.lignes['Chris']['d']['bub']) == avant, 'feuille écrasée'
    b.click('#ask-yes'); b.wait_for_timeout(1200); d = B.feuille.lignes['Chris']['d']
    assert lis(b, 'bb.bubBest.0') == 5000 and lis(b, 'bb.pavTot')['n'] == 500 and lis(b, 'bb.pavBest') == {'5-180-let': 80}
    assert d['bub'][0] == 5000 and d['blkA'] == 2 and d['cdyS'] == 3 and d['engL'] == 2 and d['play']['total'] >= 5000, d
    c = B.tel(None, neuf=True); B.feuille.panne = True; c.click('#who [data-p=Chris]'); c.wait_for_timeout(500); B.feuille.panne = False
    assert B.feuille.lignes['Chris']['d']['bub'][0] == 5000

def test_sauvegarde_et_restauration(tmp='/tmp/sauvegarde-test.json'):
    a = B.tel(donnees={**PROG, 'bb.mute': True}); a.evaluate("show('sdk')"); a.wait_for_timeout(300); a.click('#sdk-hint'); a.wait_for_timeout(200); a.evaluate("show('home')")
    with a.expect_download() as f: a.click('#save-go')
    assert f.value.suggested_filename.startswith('mes-jeux-Chris-'); f.value.save_as(tmp); txt = open(tmp).read(); o = json.loads(txt)
    assert B.feuille.code not in txt and 'bb.duelCache' not in o['data']
    b = B.tel('Blanca', {'bb.blkBest': 12, 'bb.tuyStars': [1], 'bb.lang': 'fr'}); b.set_input_files('#save-f', tmp); b.wait_for_timeout(300)
    assert demande(b) == 'Restaurer cette sauvegarde ?' and 'Chris' in b.inner_text('#ask-s'); b.click('#ask-yes'); b.wait_for_timeout(1000)
    for k, v in o['data'].items():
        if k not in ('bb.play2', 'bb.last', 'bb.season', 'bb.save.sdk'): assert lis(b, k) == v, k
    assert lis(b, 'bb.tuyStars') is None and lis(b, 'bb.save.sdk')['val'] == o['data']['bb.save.sdk']['val'] and not b.erreurs
    # fichiers refusés ou abîmés : rien ne change, l'appli s'ouvre toujours
    for mauvais in ['{', '[]', '{"app":"autre","data":{}}', '{"app":"mes-jeux","data":{}}', txt[:-40]]:
        open(tmp, 'w').write(mauvais); b.set_input_files('#save-f', tmp); b.wait_for_timeout(200); assert demande(b) == 'Fichier refusé', mauvais[:30]; b.click('#ask-yes')
    assert lis(b, 'bb.blkBest') == 900
    o['data'].update({'bb.pavCh': None, 'bb.motStats': [], 'bb.tuyStars': 'x', 'bb.play2': {}, 'autre': 1}); open(tmp, 'w').write(json.dumps(o))
    b.set_input_files('#save-f', tmp); b.wait_for_timeout(200); b.click('#ask-yes'); b.wait_for_timeout(900); assert not b.erreurs and lis(b, 'autre') is None and lis(b, 'bb.blkBest') == 900

def test_defis_du_pave_conserves():
    t = int(time.time() * 1000)
    a = B.tel(donnees={'bb.pavCh': [defi(t - 9000, 'Manou')] + [defi(t - 8000 + i, 'Blanca') for i in range(12)]}); sync(a)
    m = B.tel('Manou', {'bb.only': 'pav'}); sync(m); assert 'Défi de Chris' in m.evaluate("Pave.sub()")
    assert 'Manou' in a.evaluate("show('pav'),document.querySelector('#pav-ov').innerText.split('En attente')[1]")
    # charge maximale : trois joueurs, mots longs, tout tient dans une cellule (contrôlé par la fausse feuille)
    gros = 'ANTICONSTITUTIONNEL ' * 60
    c = B.tel(donnees={'bb.pavCh': [{**defi(t - i, 'Manou' if i % 2 else 'Blanca'), 'w': gros} for i in range(40)], 'bb.pavPlus': {'add': {l: ['MOTAJOUTE'] * 400 for l in ('fr', 'es', 'en')}, 'del': {'fr': [], 'es': [], 'en': []}}}); sync(c)
    assert len(B.feuille.lignes['Chris']['d']['pavPlus']['add']['fr']) == 400

def test_adversaire_du_pave_apres_reouverture():
    a = B.tel(donnees={'bb.pavHist': [{'id': 1, 't': 1, 'm': 'ch', 'l': 'fr', 'z': 5, 'd': 180, 'r': 'let', 's': 4, 'n': 1, 'o': 'Blanca'}], 'bb.pavCh': [{**defi(1, 'Manou')}]}); m = B.tel('Manou'); sync(m, a)
    a.evaluate("show('pav')"); a.wait_for_timeout(1200); a.click('[data-m="ch:Manou"]'); attends(a, "Pave.save()&&Pave.save().ch")
    a.evaluate("()=>{const s=Pave.save();s.left=1;s.found=['TEST'];s.score=4;localStorage.setItem('bb.save.pav',JSON.stringify(s));store.lock=true}"); a.reload()
    attends(a, "JSON.parse(localStorage.getItem('bb.pavHist')).length>1")
    assert [x['o'] for x in lis(a, 'bb.pavHist')] == ['Manou', 'Manou'], lis(a, 'bb.pavHist')

def test_nouvelle_manche():
    tot = {'bb.fusBest': 99999, 'bb.fusTop': 4096, 'bb.tuyStars': [3, 3, 3]}
    a = B.tel(donnees=tot); a.evaluate("show('duel')"); a.click('#duel-new'); a.click('#ask-yes'); a.wait_for_timeout(300); a.evaluate("show('fus')")
    for i in range(24): a.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][i % 4]); a.wait_for_timeout(140)
    a.evaluate("window._duel.report('tuyL',4,'tot');window._duel.report('tuyS',11,'tot')"); v = lis(a, 'bb.season')['v']
    assert v['fusS'] > 0 and v['fusT'] >= 4 and v['tuyL'] == 1 and v['tuyS'] == 2 and lis(a, 'bb.fusBest') == 99999, v

def test_memoire_pleine():
    a = B.tel(); assert not a.is_visible('#mem-bar')
    a.evaluate("()=>{let i=0;for(const n of[1e6,1e4,100,1])try{while(1)localStorage.setItem('autre'+i++,'x'.repeat(n))}catch(e){}}")
    a.evaluate("store.set('bb.essai',{a:'x'.repeat(5000)})"); assert a.is_visible('#mem-bar')
    a.evaluate("localStorage.removeItem('autre0');store.set('bb.essai',1)"); assert not a.is_visible('#mem-bar')

def test_confirmation_avant_nouvelle_partie():
    a = B.tel()
    for g, jouer in {'bub': None, 'sol': None, 'sdk': '#sdk-hint', 'mns': None}.items():
        a.evaluate("g=>show(g)", g); a.wait_for_timeout(400)
        if jouer: a.click(jouer)
        else:
            q = a.locator(f'#{g}-cv').bounding_box(); a.mouse.click(q['x'] + (20 if g == 'sol' else q['width'] / 2), q['y'] + (25 if g == 'sol' else q['height'] * .4))
        a.wait_for_timeout(300 if g != 'bub' else 900); av = a.evaluate("g=>JSON.stringify(GAMES[g].save())", g); a.click(f'#{g}-new')
        assert demande(a), g; a.click('#ask-no'); ap = a.evaluate("g=>JSON.stringify(GAMES[g].save())", g); assert av[:60] == ap[:60], g

def test_engrenages_leviers_vitesses_cliquets():
    a = B.tel(donnees={'bb.engStars': [3] * 5, 'bb.lang': 'fr'}); a.evaluate("show('eng')"); a.wait_for_timeout(300)
    assert a.evaluate("ENGLV.w.flat().concat(ENGLV.day,ENGLV.day2).every(g=>Gears._solve(g,g[7]))")
    a.click('#eng-menu'); ouverts = a.evaluate("[...document.querySelectorAll('#eng-ov [data-n]:not([disabled])')].map(b=>+b.dataset.n)")
    assert ouverts == [1, 2, 3, 4, 5, 6, 7, 8, 111, 112, 113, 125, 126, 127, 139, 140, 141, 153, 154, 155], ouverts
    a.click('#eng-new'); a.click('#eng-ov [data-n="111"]'); assert 'leviers' in a.inner_text('#eng-ov').lower(); a.click('#eng-go')
    # bascule le levier au doigt, pose la solution, ferme, rouvre, termine
    g = a.evaluate("ENGLV.w[8][0]"); q = a.locator('#eng-cv').bounding_box(); W, H = g[0], g[1]
    c = min((q['width'] - 10) / W, (q['height'] - max(66, min(76, q['height'] * .16)) - 16) / H, 74); ty = q['height'] - max(66, min(76, q['height'] * .16))
    XY = lambda x, y: (q['x'] + (q['width'] - W * c) / 2 + (x + .5) * c, q['y'] + (ty - H * c) / 2 + (y + .5) * c)
    f = g[2][g[8][0][0]]; a.mouse.click(*XY(f[1], f[2])); a.wait_for_timeout(200)
    s = a.evaluate("Gears.save()"); assert s['v'] == [1 - g[8][0][1]] and not a.evaluate("document.querySelector('#eng-undo').disabled"), s
    a.click('#eng-undo'); assert a.evaluate("Gears.save()") is None; a.mouse.click(*XY(f[1], f[2]))
    n = len(g[5]); gap = min(112, (q['width'] - 8) / n)
    def pose(p):
        a.mouse.click(q['x'] + q['width'] / 2 + (p[1] - (n - 1) / 2) * gap - 10, q['y'] + ty + 30); a.mouse.click(*XY(p[0] % W, p[0] // W)); a.wait_for_timeout(150)
    for p in g[7][:-1]: pose(p)
    a.evaluate("Saver.one('eng')"); a.reload(); a.wait_for_timeout(500); assert a.evaluate("Gears.save()")['v'] == [1 - g[8][0][1]]
    if len(a.evaluate("Gears.save()")['p']) == len(g[7]) - 1:
        a.evaluate("p=>0", 0); pose(g[7][-1])
    a.wait_for_timeout(500); e = lis(a, 'bb.engStars'); assert len(e) == 111 and e[110] == 3 and e[:5] == [3] * 5 and not a.erreurs, (e[-1:], a.erreurs)

def test_pain_d_epices():
    a = B.tel(donnees={'bb.epi': {'k': 'zut', 'c': 99, 't': 5, 'h': {'chau': [['drag', 0, 1], ['x'], None, ['l', 0, [1, 2]], ['drag', 2, 0, 1, 1.35, 0, 0, 0, 1, 1]], 'phar': 'x'}, 'd': []}})
    assert a.evaluate("!window.THREE"), 'la 3D ne doit se charger qu’à l’ouverture du jeu'
    a.evaluate("show('epi')"); attends(a, "!!Epices._t().G"); a.wait_for_timeout(600); n = lambda: a.evaluate("Epices._t().items.length")
    assert n() == 1, 'données abîmées mal filtrées'
    q = a.locator('#epi-cv').bounding_box(); X = lambda u, v: (q['x'] + q['width'] * u, q['y'] + q['height'] * v)
    outil = lambda t: a.evaluate("t=>document.querySelector(`#epi-tray [data-t=${t}]`).click()", t)
    for i, t in enumerate(['drag', 'boul', 'maca', 'ment', 'regl', 'coeu', 'etoi', 'cane', 'suce', 'sapi', 'bonh']): outil(t); a.mouse.click(*X(.3 + .04 * i, .55)); a.wait_for_timeout(60)
    assert n() == 12 and a.evaluate("Epices._t().items.every(x=>x.slice(2).every(v=>Number.isFinite(v)))"); a.wait_for_timeout(500)
    th = a.evaluate("Epices._t().G.th"); a.mouse.move(*X(.3, .5)); a.mouse.down(); a.mouse.move(*X(.6, .5), steps=6); a.mouse.up(); assert n() == 12 and a.evaluate("Epices._t().G.th") != th, 'glisser doit tourner sans poser'
    outil('l'); a.mouse.move(*X(.3, .5)); a.mouse.down()
    for i in range(12): a.mouse.move(*X(.3 + i * .02, .5)); a.wait_for_timeout(40)
    a.mouse.up(); assert n() == 13 and a.evaluate("Epices._t().items[12][2].length") > 9
    a.evaluate("document.querySelector('#epi-msg').textContent='long '.repeat(18)"); assert a.locator('#epi-cv').bounding_box() == q, 'la maison bouge avec le message'
    outil('x'); a.mouse.click(X(.4, .5)[0], X(.4, .5)[1] + 8); a.wait_for_timeout(100); assert n() == 12, 'gomme'
    a.click('#epi-undo'); assert n() == 13; a.click('#epi-redo'); assert n() == 12; a.click('#epi-undo')
    a.click('#epi-menu'); a.click('#epi-raz'); assert n() == 0 and not a.is_visible('#epi-ov'); a.click('#epi-undo'); assert n() == 13, 'tout enlever doit être annulable'
    a.click('#epi-menu'); a.click('[data-h=chat]'); assert n() == 0 and a.is_disabled('#epi-undo'); a.click('#epi-menu'); a.click('[data-h=chau]'); assert n() == 13
    a.click('#epi-cam'); a.wait_for_selector('#epi-img')
    with a.expect_download() as f: a.click('#epi-dl')
    d = open(f.value.path(), 'rb').read(); assert d[:2] == b'\xff\xd8' and len(d) > 40000; a.click('#epi-x')
    a.click('#epi-menu'); a.click('#epi-day'); assert n() == 0 and not a.is_visible('#epi-fin'); outil('drag'); a.mouse.click(*X(.45, .6)); a.wait_for_timeout(500); assert n() == 1 and not a.evaluate("Epices.dayDone()")
    a.click('#epi-fin'); a.wait_for_selector('#epi-img', timeout=15000); assert a.evaluate("Epices.dayDone()"); a.click('#epi-x')
    a.evaluate("show('home')"); assert '1 sur 9' in a.inner_text('#day-n'); a.reload(); a.wait_for_timeout(500); assert a.evaluate("Epices.dayDone()") and len(lis(a, 'bb.epi')['h']['chau']) == 13
    e = B.tel('Blanca', {'bb.lang': 'en'}); e.evaluate("show('epi')"); attends(e, "!!Epices._t().G"); e.wait_for_timeout(300); assert e.inner_text('#epi-nm') == 'Cottage' and e.inner_text('#epi-msg').startswith('Tap')
    e.click('#epi-menu'); e.wait_for_timeout(300); assert not any(c in e.inner_text('#epi-ov') for c in 'éèàç') and not a.erreurs + e.erreurs, e.inner_text('#epi-ov')

def test_pain_d_epices_defilement_et_memoire():
    a = B.tel(); a.evaluate("show('epi')"); attends(a, "!!Epices._t().G&&!Epices._t().G.ico.length"); a.wait_for_timeout(300); c = a.context.new_cdp_session(a)
    def glisse(x, y, dx, dy):
        a.evaluate("document.querySelector('#epi-tray').scrollLeft=0"); c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 11): c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 10, 'y': y + dy * i / 10}]}); a.wait_for_timeout(16)
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.wait_for_timeout(300); return a.evaluate("document.querySelector('#epi-tray').scrollLeft")
    for k in ['maca', 'boul', 'l']:
        a.evaluate("document.querySelector('#epi-tray').scrollLeft=0"); b = a.locator(f'#epi-tray [data-t={k}]').bounding_box(); x, y = b['x'] + 28, b['y'] + 30
        assert glisse(x, y, -100, 0) > 60 and glisse(x, y, -100, 40) > 40, ('le défilement des bonbons est bloqué depuis', k)
    # tourner, poser, changer de couleur : la mémoire d'affichage ne doit jamais être recréée
    a.evaluate("""()=>{const c=document.querySelector('#epi-cv'),d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');window.NB=0;Object.defineProperty(c,'width',{get(){return d.get.call(c)},set(v){NB++;d.set.call(c,v)}})}""")
    q = a.locator('#epi-cv').bounding_box(); a.mouse.move(q['x'] + 40, q['y'] + 200); a.mouse.down(); a.mouse.move(q['x'] + 240, q['y'] + 220, steps=15); a.mouse.up(); a.mouse.click(q['x'] + 160, q['y'] + 260); a.click('#epi-cols [data-c="4"]'); a.click('#epi-menu')
    attends(a, "!Epices._t().G.ico.length&&!Epices._t().G.thumb.length"); a.wait_for_timeout(400); assert a.evaluate("NB") <= 1, a.evaluate("NB"); a.click('#epi-close')  # 1 : finesse baissée si la machine est lente
    # 3D coupée par le téléphone : elle repart, décoration intacte
    n = a.evaluate("Epices._t().items.length"); a.evaluate("()=>{window.X=Epices._t().G.r.getContext().getExtension('WEBGL_lose_context');X.loseContext()}"); a.wait_for_timeout(300); assert a.evaluate("Epices._t().G.lost")
    a.evaluate("()=>X.restoreContext()"); attends(a, "!Epices._t().G.lost"); a.wait_for_timeout(800)
    a.evaluate("()=>{const G=Epices._t().G;G.r.render(G.sc,G.cam);const g=G.r.getContext(),p=new Uint8Array(4);g.readPixels(g.drawingBufferWidth/2,g.drawingBufferHeight*.45,1,1,g.RGBA,g.UNSIGNED_BYTE,p);window.PX=[...p]}"); assert a.evaluate("PX[3]") == 255 and a.evaluate("Epices._t().items.length") == n and not a.erreurs, (a.evaluate("PX"), a.erreurs)

def test_pain_d_epices_maisons_du_monde():
    bon = [['drag', 0, 0, 1, 1.35, 0, 0, 0, 1, 1]] * 3
    a = B.tel(donnees={'bb.epi': {'k': 'chau', 'h': {'chau': bon}, 'd': {}}, 'bb.epiV': {'phar': {'n': 'x', 'u': 'javascript:1'}}}); a.evaluate("show('epi')"); attends(a, "!!Epices._t().G"); K = a.evaluate("Epices._t().HK"); assert len(K) == 16
    a.click('#epi-menu'); a.wait_for_timeout(600); assert len(a.query_selector_all('#epi-ov [data-h]')) == 16 and 'Togo et Bénin' in a.inner_text('#epi-ov') and a.evaluate("Object.keys(JSON.parse(localStorage.getItem('bb.epiV'))).join()") == 'chau'
    for k in K:
        a.evaluate("k=>Epices._t().va(k)", k); a.wait_for_timeout(150); m = a.evaluate("()=>{const G=Epices._t().G;return[G.r.info.memory.geometries,G.r.info.render.triangles,Object.keys(G.sets).length]}"); assert m[1] < 130000 and m[2] <= 2 and m[0] < 45, (k, m)
        a.evaluate("document.querySelector('#epi-tray [data-t=coeu]').click()"); q = a.locator('#epi-cv').bounding_box(); a.mouse.click(q['x'] + q['width'] * .5, q['y'] + q['height'] * .5); a.wait_for_timeout(60); assert a.evaluate("Epices._t().items.length") == (4 if k == 'chau' else 1), ('on ne peut rien poser sur', k)
    a.wait_for_timeout(500); a.reload(); a.wait_for_timeout(400); assert all(len(v) for v in lis(a, 'bb.epi')['h'].values()); assert '16 maisons décorées' in a.evaluate("Epices.sub()") and not a.erreurs, a.erreurs
    e = B.tel('Blanca', {'bb.lang': 'en'}); e.evaluate("show('epi')"); e.click('#epi-menu'); e.wait_for_timeout(300); t = e.inner_text('#epi-ov'); assert 'Turf house' in t and 'Caribbean' in t and 'Maison' not in t, t

def test_petit_ecran():
    dehors = """()=>[...document.querySelectorAll('button,select,h1,h2,.lbl,.val,.tname,.tsub,#home small,.bt small')].filter(e=>{if(!e.offsetParent||e.closest('#epi-tray'))return false;const r=e.getBoundingClientRect();
      return r.width&&(r.right>innerWidth+1.5||r.left<-1.5||e.matches('.bt small')&&e.scrollWidth>e.clientWidth+1)}).map(e=>(e.id||e.className)+' '+e.textContent.slice(0,20))"""
    pb = []
    for lang in ('fr', 'en'):
        for z in (1, 1.3):
            p = B.tel(donnees={'bb.lang': lang}, taille=(360, 640), zoom=z)
            p.add_style_tag(content=':root{--display:"DejaVu Sans",Verdana,sans-serif}')  # police de secours la plus large
            for g in ['home', 'duel', 'times'] + JEUX:
                p.evaluate("g=>show(g)", g); p.wait_for_timeout(250); o = p.evaluate(dehors)
                if o or p.evaluate("document.scrollingElement.scrollWidth>innerWidth+1"): pb.append((lang, z, g, o))
            assert not p.erreurs, p.erreurs
    assert not pb, pb

def test_accueil():
    a = B.tel(donnees={'bb.tab': 'tuy'}); assert a.evaluate("document.querySelectorAll('.cat .tile[data-g]').length") == 23 and a.inner_text('#res-n') == 'Tuyaux'
    assert a.inner_text('#day-n') == '0 sur 9 fait'; a.click('#day-more')
    for i, (g, quoi) in enumerate([('mot', "document.querySelector('#mot-mode').value=='day'"), ('non', "GAMES.non.dayDone()===false"), ('mot', "document.querySelector('#mot-mode').value=='cday'"), ('eng', "document.querySelector('#eng-lv').textContent=='📅'"),
                                   ('mot', "document.querySelector('#mot-mode').value=='sday'"), ('dot', "document.querySelector('#dot-lvl').textContent.includes('📅')"), ('trc', "document.querySelector('#trc-lvl').textContent=='📅'"), ('bat', "document.querySelector('#bat-lvl').textContent.includes('📅')"), ('epi', "Epices._t().daily&&document.querySelector('#epi-msg').textContent.length>5")]):
        a.click(f'[data-d="{i}"]'); a.wait_for_timeout(500); assert a.evaluate("active") == g and a.evaluate(quoi), i; a.evaluate("show('home')")
    assert a.inner_text('#res-n') == 'Pain d’épices'; a.click('#resume'); assert a.evaluate("active") == 'epi' and not a.erreurs, a.erreurs

def test_tous_les_jeux_s_ouvrent_hors_ligne():
    a = B.tel(sw='allow', code=None, donnees={'bb.join': 1}); attends(a, "caches.keys().then(async k=>{const n=k.find(x=>/-v\\d+$/.test(x));return n&&(await(await caches.open(n)).keys()).length>70})")
    a.wait_for_timeout(500); a.context.set_offline(True); a.reload(); a.wait_for_timeout(600)
    for g in JEUX: a.evaluate("g=>show(g)", g); a.wait_for_timeout(200); assert a.evaluate("active") == g
    attends(a, "!!Epices._t().G"); a.evaluate("show('pav')"); a.click('[data-m=solo]'); attends(a, "Pave.save()"); a.evaluate("show('home')"); a.wait_for_timeout(200)
    assert a.evaluate("document.fonts.check('16px Bricolage')") and not a.erreurs, a.erreurs

def test_version_et_fichiers():
    import os, re; from outils import RACINE
    h, s = (open(os.path.join(RACINE, f)).read() for f in ('index.html', 'sw.js'))
    assert re.search(r'const VERSION=(\d+)', h)[1] == re.search(r'bulles-blocs-v(\d+)', s)[1]
    for f in re.findall(r"'([^']+)'", re.search(r'FILES=\[(.*?)\]', s)[1]): assert f == './' or os.path.exists(os.path.join(RACINE, f)), f
    for f in re.findall(r'<script src="([^"]+)"', h): assert f"'{f}'" in s, f + ' absent de sw.js'


if __name__ == '__main__':
    ko = 0; filtre = sys.argv[1] if len(sys.argv) > 1 else ''
    for n, f in [(n, f) for n, f in list(globals().items()) if n.startswith('test_') and filtre in n]:
        try: f(); print('✓', n[5:], flush=True)
        except Exception: ko += 1; print('✗', n[5:], flush=True); traceback.print_exc(limit=-2)
        finally: B.vide()
    B.fin(); print('ÉCHECS :', ko) if ko else print('Tout est vert.'); sys.exit(bool(ko))
