// Sources supplémentaires du Pavé → extra-xx.txt (une forme par ligne, avant normalisation)
//  fr : lexique Dicollecte/Grammalecte v6.4.1 (formes fléchies étiquetées, via openlexicon)
//  es : lemario RAE 2025 (JorgeDuenasLerin/diccionario-espanol-txt) + féminins + pluriels,
//       conjugaisons (olea/lemarios, domaine public)
//  en : SCOWL jusqu'à la taille 70, toutes variantes (npm wordlist-english)
// usage : node extra.js <dossier des sources clonées>
const fs = require('fs');
const SRC = process.argv[2] || '/home/claude/src';
const out = (l, set) => { fs.writeFileSync('extra-' + l + '.txt', [...set].join('\n') + '\n'); console.log(l, set.size); };

// ---------- français ----------
{
  const BAD = new Set(['prn', 'npr', 'patr', 'titr', 'nb', 'err', 'pfx', 'sfx', 'symb', 'abr']);
  const lines = fs.readFileSync(SRC + '/openlexicon/datasets-info/Dicollecte/lexique-dicollecte-fr-v6.4.1.txt', 'utf8').split('\n').slice(1);
  const s = new Set();
  for (const L of lines) {
    const c = L.split('\t'); if (c.length < 5) continue;
    const w = c[2], tags = c[4].split(' ');
    if (!w || /[^a-zàâäéèêëîïôöùûüÿçœæ]/.test(w)) continue; // minuscules seulement : ni noms propres, ni tirets, ni apostrophes
    if (tags.some(t => BAD.has(t))) continue;
    s.add(w);
  }
  out('fr', s);
}

// ---------- espagnol ----------
{
  const strip = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  const verbs = new Set(fs.readFileSync(SRC + '/lemarios/verbos-espanol.txt', 'utf8').split('\n').map(x => x.trim()).filter(Boolean));
  const s = new Set();
  const plural = w => {
    const b = strip(w);
    if (verbs.has(w) || /mente$/.test(b) || /([aei]r|rse)$/.test(b)) return []; // pas de pluriel d'infinitif (cliquear → *cliqueares)
    if (/[aeo]$/.test(w) || /[áéó]$/.test(w)) return [w + 's'];
    if (/[íú]$/.test(w)) return [w + 's', w + 'es'];
    if (/[iu]$/.test(w)) return [w + 's'];
    if (/z$/.test(w)) return [w.slice(0, -1) + 'ces'];
    if (/[sx]$/.test(w)) return b.replace(/[^aeiou]/g, '').length <= 1 ? [w + 'es'] : []; // mes→meses ; lunes, tórax : invariables
    if (/[bcdfghjklmnpqrtvwyñ]$/.test(w)) return [w + 'es'];
    return [];
  };
  const add = w => { if (/^[a-záéíóúüñ]+$/.test(w)) { s.add(w); plural(w).forEach(p => s.add(p)); } };
  for (let L of fs.readFileSync(SRC + '/diccionario-espanol-txt/data/allwords.txt', 'utf8').split('\n')) {
    L = L.trim(); if (!L || L[0] === '-' || L.endsWith('-')) continue;
    const m = L.match(/^([^,\s]+), ([^,\s]+)$/);
    if (m) {
      const base = m[1], end = m[2]; add(base);
      let fem;
      if (end.length === 1) fem = base.slice(0, -1) + end;
      else { const nb = strip(base), i = nb.lastIndexOf(strip(end)[0]); fem = i > 0 ? strip(base.slice(0, i)) + end : null; }
      if (fem) add(fem);
    } else if (!/\s/.test(L)) add(L);
  }
  for (const w of fs.readFileSync(SRC + '/lemarios/verbos-espanol-conjugaciones.txt', 'utf8').split('\n')) if (/^[a-záéíóúüñ]+$/.test(w.trim())) s.add(w.trim());
  out('es', s);
}

// ---------- anglais ----------
{
  const s = new Set(), dir = 'node_modules/wordlist-english/';
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(english|american|british|canadian|australian)-words-(\d+)\.json$/);
    if (!m || +m[2] > 70) continue;
    for (const w of require('./' + dir + f)) if (/^[a-z]+$/.test(w)) s.add(w);
  }
  out('en', s);
}
