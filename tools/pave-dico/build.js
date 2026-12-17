// Fusionne Letterpress + Hunspell (Grammalecte / RLA-ES / SCOWL en_US) + supplément,
// normalise pour le jeu (majuscules sans accents ; Ñ gardé en espagnol ; œ→oe) et écrit
// un fichier compact (codage par préfixe commun) : pave-xx.txt
const fs = require('fs');
const L = { fr: 'french', es: 'spanish', en: 'english' };
const MIN = 3, MAX = 16;
const SUP = {
  fr: 'emoji emojis émoji émojis covid spoiler spoilers spoiler spoilers',
  es: 'emoji emojis selfi selfis',
  en: 'wifi selfie selfies emoji emojis zen zens vape vapes vaped vaping okay okays',
};
function norm(w, lang) {
  w = w.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  if (lang === 'es') w = w.replace(/ñ/g, '\u0001');
  w = w.normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (lang === 'es') w = w.replace(/\u0001/g, 'ñ');
  return w;
}
const VOW = /[aeiouy]/;
const SHORT = {
  fr: new Set('yoyo hifi snif apax pils hadj hajj'.split(' ')),
  es: new Set('bio biz bot pub spa wok kif tri kiwi kivi folk look jeep mini moka kart funk glam gore camp brie flap bluf kohl kipa haka luge mami'.split(' ')),
  en: new Set(),
};
const BLOCK = new Set('niggaz nigga niggas niggers'.split(' '));
// abréviations de la liste Hunspell espagnole (hno., ldo., sra., afmo., dcho., ltdo.…)
const ES_BAD = new Set('hno hna hnos hnas ldo lda ldos ldas pta ptas sra sras sres sto sta stos stas vto vta vtos vtas afmo afma afmos afmas dcho dcha dchos dchas ltdo ltda ltdos ltdas admon coord depto dupdo geogr impto izqdo izqda telef aprox atto atta attos attas ierro ierra ierre hervo herva'.split(' '));
for (const lang of ['fr', 'es', 'en']) {
  const set = new Set();
  const lp = require('an-array-of-' + L[lang] + '-words/index.json');
  const hs = fs.readFileSync('hs-' + lang + '.txt', 'utf8').split('\n');
  const add = (w, strict) => {
    w = norm(w, lang);
    if (w.length < MIN || w.length > MAX) return;
    if (!(lang === 'es' ? /^[a-zñ]+$/ : /^[a-z]+$/).test(w)) return;
    if (strict && !VOW.test(w)) return;
    if (strict && lang === 'es' && ES_BAD.has(w)) return;
    set.add(w);
  };
  lp.forEach(w => add(w, false));
  if (lang === 'en') fs.readFileSync('node_modules/word-list/words.txt', 'utf8').split('\n').forEach(w => add(w, false));
  if (lang !== 'en') hs.forEach(w => add(w, true)); // en_US Hunspell : surtout des abréviations, non retenu
  SUP[lang].split(' ').forEach(w => add(w, false));
  // sources supplémentaires (extra.js) : formes de 5 lettres et plus, plus une courte liste vérifiée de mots courts
  if (fs.existsSync('extra-' + lang + '.txt')) fs.readFileSync('extra-' + lang + '.txt', 'utf8').split('\n').forEach(w => {
    const n = norm(w, lang);
    if (n.length >= 5 || SHORT[lang].has(n)) { if (!BLOCK.has(n)) add(w, true); }
  });
  const arr = [...set].sort();
  let prev = '', s = '';
  for (const w of arr) {
    let k = 0;
    while (k < prev.length && k < w.length && k < 15 && prev[k] === w[k]) k++;
    s += String.fromCharCode(65 + k) + w.slice(k);
    prev = w;
  }
  fs.writeFileSync('pave-' + lang + '.txt', s);
  console.log(lang, arr.length, s.length);
}
