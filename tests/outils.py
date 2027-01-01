"""Outils des tests : serveur local, téléphones simulés et faux serveur du Duel.
Aucune requête ne sort de la machine : la vraie feuille n'est jamais lue ni écrite."""
import datetime, functools, http.server, json, os, socketserver, threading
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

RACINE = os.environ.get('SITE') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = 'CodeDeTest0123456789'
# fuseau où il est à peu près midi : sinon, lancés entre 23 h et 5 h, les tests butent sur le message « Il est tard »
_h = 12 - datetime.datetime.now(datetime.timezone.utc).hour
MIDI = f'Etc/GMT{-_h:+d}' if _h else 'Etc/GMT'


class Feuille:
    """Même comportement que apps-script/duel.gs, en mémoire."""
    def __init__(s): s.lignes, s.panne, s.code = {}, False, CODE

    def traite(s, route):
        q = route.request
        if s.panne: return route.abort()
        ok = lambda o: route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, content_type='application/json', body=json.dumps(o))
        if q.method == 'POST':
            b = json.loads(q.post_data)
            if b.get('k') != s.code: return ok({'ok': False, 'e': 'code'})
            assert len(json.dumps(b['d'], ensure_ascii=False, separators=(',', ':'))) < 49000, 'résumé trop long pour une cellule'
            s.pose(b['p'], b['d']); return ok({'ok': True})
        if parse_qs(urlparse(q.url).query).get('k') != [s.code]: return ok({'e': 'code'})
        ok({'_': 1, **s.lignes})

    def pose(s, joueur, d):
        t = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'
        s.lignes[joueur] = {'t': t, 'd': d}


class _Srv(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; block_on_close = False
    def handle_error(s, *a): pass


class _H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass


class Banc:
    def __init__(s):
        s.srv = _Srv(('127.0.0.1', 0), functools.partial(_H, directory=RACINE))
        threading.Thread(target=s.srv.serve_forever, daemon=True).start()
        s.url = f'http://localhost:{s.srv.server_address[1]}/index.html'
        s.pw = sync_playwright().start(); s.nav = s.pw.chromium.launch(proxy={'server': 'http://127.0.0.1:9', 'bypass': 'localhost,127.0.0.1'})  # tout l'extérieur est injoignable
        s.feuille = Feuille(); s.ctx = []

    def tel(s, moi='Chris', donnees=None, url='', taille=(360, 760), code=CODE, sw='block', neuf=False, zoom=1):
        c = s.nav.new_context(viewport={'width': taille[0], 'height': taille[1]}, has_touch=True, is_mobile=True, device_scale_factor=2,
                              service_workers=sw, accept_downloads=True, timezone_id=MIDI)
        c.route(lambda u: 'localhost' not in u and not u.startswith(('blob:', 'data:')), lambda r: s.feuille.traite(r) if 'script.google.com' in r.request.url else r.abort())
        d = {} if neuf else {'bb.season': {'id': 1, 'v': {}, 'blkA': [], 'cdy': {}}, 'bb.jetSeen': True}
        if moi: d['bb.me'] = moi
        if code: d['bb.code'] = code
        d.update(donnees or {})
        c.add_init_script("if(!localStorage._t){localStorage._t=1;const d=%s;for(const k in d)localStorage.setItem(k,JSON.stringify(d[k]))}" % json.dumps(d))
        if zoom != 1: c.add_init_script("addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize='%d%%'})" % (zoom * 100))
        p = c.new_page(); p.erreurs = []
        p.on('pageerror', lambda e: p.erreurs.append(str(e)[:300]))
        p.on('console', lambda m: 'Content Security Policy' in m.text and p.erreurs.append(m.text[:300]))
        p.goto(s.url + url); p.wait_for_timeout(400); s.ctx.append(c); return p

    def vide(s):
        for c in s.ctx: c.close()
        s.ctx = []; s.feuille = Feuille()

    def fin(s): s.nav.close(); s.pw.stop(); s.srv.shutdown()


def lis(p, k): return p.evaluate("k=>JSON.parse(localStorage.getItem(k))", k)
def demande(p): return p.evaluate("document.querySelector('#ask').hidden?null:document.querySelector('#ask-t').textContent")
def attends(p, expr, s=20):
    # la politique de sécurité de l'appli interdit eval, donc pas de wait_for_function
    for _ in range(int(s * 5)):
        if p.evaluate(expr): return
        p.wait_for_timeout(200)
    raise AssertionError('jamais vrai : ' + expr)
