// Expansion simple d'un dictionnaire Hunspell (stems + affixes) en liste de formes fléchies.
// usage : node expand.js <dossier dictionary-xx> > sortie.txt
const fs = require('fs');
const dir = process.argv[2];
const aff = fs.readFileSync(dir + '/index.aff', 'utf8').split(/\r?\n/);
const dic = fs.readFileSync(dir + '/index.dic', 'utf8').split(/\r?\n/);
let FLAG = 'char', NEED = null, FORB = null, ONLYC = null, CIRC = null;
const AF = [null];
const RULES = {}; // flag -> {type, cross, items:[{strip, add, flags, re}]}
const splitFlags = s => {
  if (!s) return [];
  if (FLAG === 'long') return s.match(/../g) || [];
  if (FLAG === 'num') return s.split(',');
  return [...s];
};
for (let i = 0; i < aff.length; i++) {
  const p = aff[i].trim().split(/\s+/);
  if (p[0] === 'FLAG') FLAG = p[1] === 'UTF-8' ? 'char' : p[1];
  else if (p[0] === 'NEEDAFFIX') NEED = p[1];
  else if (p[0] === 'FORBIDDENWORD') FORB = p[1];
  else if (p[0] === 'ONLYINCOMPOUND') ONLYC = p[1];
  else if (p[0] === 'CIRCUMFIX') CIRC = p[1];
  else if (p[0] === 'AF' && p.length >= 2 && !/^\d+$/.test(p[1])) AF.push(p[1]);
  else if ((p[0] === 'SFX' || p[0] === 'PFX') && p.length >= 4 && (p[2] === 'Y' || p[2] === 'N') && /^\d+$/.test(p[3])) {
    const r = RULES[p[1]] = { type: p[0], cross: p[2] === 'Y', items: [] };
    const n = +p[3];
    for (let k = 1; k <= n; k++) {
      const q = aff[i + k].trim().split(/\s+/);
      let [add, fl] = q[3].split('/');
      if (add === '0') add = '';
      const strip = q[2] === '0' ? '' : q[2];
      const cond = q[4] || '.';
      const re = cond === '.' ? null : new RegExp(p[0] === 'SFX' ? cond + '$' : '^' + cond, 'u');
      r.items.push({ strip, add, flags: fl ? splitFlags(AF.length > 1 && /^\d+$/.test(fl) ? AF[+fl] : fl) : [], re });
    }
    i += n;
  }
}
const out = new Set();
// Français (Grammalecte) : écarter symboles d'unités (U., Um, Ui), sigles (||) et abréviations courtes
const ELI = new Set(["L'", "D'", "Q'"]);
const FR_OK = new Set('bio fun mix web wax tau khi êta mél pff ouh anti argh berk bouh buzz clac dark envi fluo funk haha hard hype maxi meuh miam moui news oups quiz sécu semi sida soft trad visu ouah ouin oryx héro pacs faix aulx gram chap lol'.split(' '));
const isFr = /dictionary-fr/.test(dir), isEs = /dictionary-es/.test(dir);
const ES_OK = new Set('web rock jazz gol ola'.split(' '));
function SKIP(stem, flags) {
  if (isEs) return !flags.length && stem.length <= 4 && !ES_OK.has(stem);
  if (!isFr) return false;
  if (flags.some(f => f[0] === 'U' || f === '||')) return true;
  if (stem.length <= 4 && flags.every(f => ELI.has(f)) && !FR_OK.has(stem)) return true;
  return false;
}
const ok = w => w && !/[^\p{Ll}]/u.test(w); // minuscules seulement (ni noms propres, ni tirets, ni apostrophes)
function applySfx(word, flags, depth, cb) {
  for (const f of flags) {
    const r = RULES[f];
    if (!r || r.type !== 'SFX') continue;
    for (const it of r.items) {
      if (it.re && !it.re.test(word)) continue;
      if (it.strip && !word.endsWith(it.strip)) continue;
      const w = word.slice(0, word.length - it.strip.length) + it.add;
      cb(w, r.cross, it.flags);
      if (depth < 1 && it.flags.length) applySfx(w, it.flags, depth + 1, cb);
    }
  }
}
function applyPfx(word, flags, crossOnly, cb) {
  for (const f of flags) {
    const r = RULES[f];
    if (!r || r.type !== 'PFX') continue;
    if (crossOnly && !r.cross) continue;
    for (const it of r.items) {
      if (it.re && !it.re.test(word)) continue;
      if (it.strip && !word.startsWith(it.strip)) continue;
      cb(it.add + word.slice(it.strip.length), it.flags);
    }
  }
}
for (let i = 1; i < dic.length; i++) {
  const line = dic[i].split(/\s|\t/)[0];
  if (!line) continue;
  const m = line.match(/^(.*?)(?:\/(.*))?$/);
  const stem = m[1].replace(/\\\//g, '/');
  let fl = m[2] || '';
  if (AF.length > 1 && /^\d+$/.test(fl)) fl = AF[+fl];
  const flags = splitFlags(fl);
  if (FORB && flags.includes(FORB)) continue;
  if (ONLYC && flags.includes(ONLYC)) continue;
  if (/\p{Lu}/u.test(stem[0] || '')) continue; // nom propre / sigle
  if (SKIP(stem, flags)) continue;
  const needs = NEED && flags.includes(NEED);
  if (!needs && !(CIRC && flags.includes(CIRC))) out.add(stem);
  applySfx(stem, flags, 0, (w, cross, sub) => {
    if (!(NEED && sub.includes(NEED)) && !(CIRC && sub.includes(CIRC))) out.add(w);
    if (cross) applyPfx(w, flags, true, pw => out.add(pw));
  });
  applyPfx(stem, flags, false, (pw, sub) => { if (!needs) out.add(pw); });
}
const res = [...out].filter(ok);
process.stdout.write(res.join('\n') + '\n');
console.error(dir, res.length);
