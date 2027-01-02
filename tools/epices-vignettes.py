"""Refait epices.webp : planche 4×4 des maisons nues du jeu Pain d'épices, dans l'ordre de HOUSES."""
import base64, io, os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, '..', 'tests'))
from outils import Banc, attends
from PIL import Image
B = Banc(); a = B.tel(taille=(520, 760)); a.evaluate("show('epi')"); attends(a, "!!Epices._t().G"); a.wait_for_timeout(500)
P = Image.new('RGB', (960, 800))
for i, k in enumerate(a.evaluate("Epices._t().HK")):
    u = a.evaluate("""k=>{const t=Epices._t();t.va(k);const c=document.createElement('canvas');c.width=480;c.height=400;t.photo(480,400,c,.92);
      const d=document.createElement('canvas'),g=d.getContext('2d');d.width=480;d.height=400;const l=g.createLinearGradient(0,0,0,400);l.addColorStop(0,'#8fc1ea');l.addColorStop(1,'#f7e3d0');g.fillStyle=l;g.fillRect(0,0,480,400);g.drawImage(c,0,0);return d.toDataURL('image/png')}""", k)
    P.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((240, 200), Image.LANCZOS), (i % 4 * 240, i // 4 * 200))
P.save(os.path.join(ICI, '..', 'epices.webp'), quality=82, method=6); B.fin(); print('epices.webp', os.path.getsize(os.path.join(ICI, '..', 'epices.webp')), 'octets')
