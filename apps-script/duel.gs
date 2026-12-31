// Script du Duel (Google Apps Script), lié à la feuille : Extensions > Apps Script.
// Le code secret n'est PAS dans ce fichier : il est créé par installer() et gardé dans les propriétés du script.
//
// Mise en place ou mise à jour :
//   1. coller ce fichier à la place de l'ancien, enregistrer ;
//   2. choisir « installer » dans la liste des fonctions, Exécuter, autoriser : le lien à envoyer s'affiche dans le journal ;
//   3. Déployer > Gérer les déploiements > crayon > Version : Nouvelle version > Déployer (l'adresse ne change pas) ;
//   4. archiver les autres déploiements s'il y en a ;
//   5. ouvrir le lien une fois sur chaque téléphone.
// Exécuter en tant que : Moi · Qui a accès : Tout le monde
const APPLI = 'https://chrissorbadere.github.io/bulles-blocs/index.html';
const JOUEURS = ['Chris', 'Blanca', 'Manou'];
const MAX = 49000; // une cellule contient 50 000 caractères au plus

function installer() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CODE')) p.setProperty('CODE', nouveau_());
  sheet_();
  Logger.log('Lien à ouvrir une fois sur chaque téléphone :\n' + APPLI + '#code=' + p.getProperty('CODE'));
}
// À exécuter seulement si le code a fuité : tous les téléphones devront ouvrir le nouveau lien.
function changerLeCode() {
  PropertiesService.getScriptProperties().setProperty('CODE', nouveau_());
  installer();
}
function nouveau_() { return Utilities.getUuid().replace(/-/g, ''); }
function autorise_(k) {
  const c = PropertiesService.getScriptProperties().getProperty('CODE');
  return !!c && typeof k === 'string' && k === c;
}
function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('duel');
  if (!sh) { sh = ss.insertSheet('duel'); sh.appendRow(['joueur', 'mis à jour', 'records']); }
  return sh;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  if (!autorise_(e && e.parameter && e.parameter.k)) return json_({ e: 'code' });
  const out = { _: 1 };
  sheet_().getDataRange().getValues().slice(1).forEach(r => {
    if (JOUEURS.indexOf(r[0]) < 0) return;
    // une ligne abîmée ne bloque pas les autres joueurs ; la date peut avoir été convertie par la feuille
    try { out[r[0]] = { t: r[1] instanceof Date ? r[1].toISOString() : r[1], d: JSON.parse(r[2] || '{}') }; } catch (err) {}
  });
  return json_(out);
}
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false }); }
  if (!b || !autorise_(b.k)) return json_({ ok: false, e: 'code' });
  if (JOUEURS.indexOf(b.p) < 0 || !b.d || typeof b.d !== 'object' || Array.isArray(b.d)) return json_({ ok: false });
  const txt = JSON.stringify(b.d);
  if (txt.length > MAX) return json_({ ok: false, e: 'taille' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_(), rows = sh.getDataRange().getValues();
    const row = [b.p, new Date().toISOString(), txt];
    const i = rows.findIndex(r => r[0] === b.p);
    if (i < 1) sh.appendRow(row); else sh.getRange(i + 1, 1, 1, 3).setValues([row]);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}
