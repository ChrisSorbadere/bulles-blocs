# Mes jeux (bulles-blocs) — notes pour Claude

PWA de jeux pour Chris (FR), Blanca (ES/EN) et Manou (FR). Publiée sur GitHub Pages :
https://chrissorbadere.github.io/bulles-blocs/index.html — APK Android via PWABuilder.

## Façon de travailler avec Chris
- Français, tutoiement, concis. Travailler en silence ; message final court : ce qui a été fait + quoi tester.
- Quand il pose une question ou signale un problème : analyser, proposer, **demander avant de coder**.
- Options de questions à choix multiples : courtes.
- Ne jamais committer le keystore de signature APK ni son mot de passe (dépôt public).
- Commits : message en français, puis les lignes d'attribution demandées par la session.

## Structure
- `index.html` : tout le cœur (CSS, markup de chaque jeu dans `#g-<clé>`, scripts inline des jeux
  historiques, navigation, duel, i18n, Celebrate, PlayTime).
- Un fichier JS par jeu récent, chargé en script classique, exposant un module
  `{frame, resize, save, load, pause, resume, enter?, sub}` :
  `mots.js` (Words : Mot du jour + modes Soupe et Mots croisés), `sopa.js` (Soupe de lettres),
  `pave.js` (Pavé : mots à relier dans une grille 5×5 / 6×6),
  `croises.js` (Mots croisés), `points.js` (Dots), `trace.js` (Planck, `planck.min.js`),
  `batailles.js`, `fusion.js` (2048), `jetons.js` (Tokens : jetons à trier, niveaux dans `jetons-lv.js`), `quatre.js` (Four : Aligne 4), `bac.js` (Bac : Petit bac), `nono.js` (Nono + NonoLogic : Nonogramme, images dans `nono-lv.js`), `tuyaux.js` (Pipes), `epices.js` (Epices : Pain d'épices, 3D), `engrenages.js` (Gears, machines dans `engrenages-lv.js`), `dames.js`, `billard.js`, `yams.js`, `tarot.js`.
- `GAMES={bub,blk,cdy,sol,sdk,mns,dam,bil,yam,mot,pav,dot,fus,jet,qua,bac,non,tuy,eng,tar,bat,trc,epi}` dans index.html.
- Données : `mots-xx.json` (Wordle), `cw-xx.json` (mots croisés : `[mot, déf simple, déf dico,
  déf jeu de mots, emoji, rare]`), `gems/` (sprites).
- `pave-xx.txt` : dictionnaires du Pavé (FR 416 k, ES 736 k, EN 274 k formes fléchies, majuscules sans accents,
  Ñ gardé en espagnol), codés par préfixe commun (lettre A–P = longueur du préfixe repris du mot précédent).
  Sources : listes Letterpress (npm `an-array-of-*-words`, `word-list`) ∪ Hunspell développé (Grammalecte FR,
  RLA-ES) filtré (sigles, unités, abréviations) ∪ `extra.js` : lexique Dicollecte 6.4.1 (GitHub chrplr/openlexicon),
  lemario RAE 2025 + féminins/pluriels (JorgeDuenasLerin/diccionario-espanol-txt), conjugaisons (olea/lemarios),
  SCOWL ≤ 70 (npm `wordlist-english`) — formes de 5 lettres et plus seulement (sauf liste `SHORT`).
  Morphalou (ortolang.fr) inaccessible depuis le bac à sable. Régénérer : `tools/pave-dico/` (`npm i` des paquets,
  `node expand.js node_modules/dictionary-fr > hs-fr.txt` (idem es), `node extra.js <sources clonées>`, `node build.js`).
  Contrôle : les 20 000 mots les plus fréquents (hermitdave/FrequencyWords) manquants = noms propres et anglicismes.
- `apps-script/duel.gs` : back-end Google Apps Script du Duel (joueurs : Chris, Blanca, Manou). Code secret créé par `installer()`, gardé dans
  les propriétés du script, **jamais dans le dépôt** ; sur chaque téléphone dans `bb.code` (lien `index.html#code=…` ou page Duel › 🔑 Code).
  `OLD_CODE` (public) ne sert qu'aux téléphones sans code tant que Chris n'a pas redéployé le script ; à retirer ensuite. Claude n'a pas accès au script.
- Données reçues (Duel, fichier importé) : toujours par `cleanIn()` puis contrôle de forme (`okCh`, `okG`, `okP` dans pave.js, `safe()` du temps de jeu).
  Aucun effacement commandé à distance : « Tout effacer » ne vide que ce téléphone (caché pour Manou). `bb.wipe` / `wid` : gardés pour les vieilles versions, ne plus les augmenter.
- Nouveau téléphone : `bb.join=1` bloque tout envoi jusqu'à la première lecture de la feuille ; `Duel.restore()` reprend manche, records et temps de jeu.
- `Backup` (index.html) : sauvegarde et restauration de toutes les clés `bb.*` sauf code, cache du Duel, `majT`, `join` ; `store.lock` bloque les écritures avant rechargement.
- Manche du Duel : jeux à niveaux rapportés avec `'tot'` (total moins `S.b`, le total au début de la manche) ; ajouter leur clé dans `lifetime()`.
- Version « Pavé seul » (pour Manou) : lien `index.html?seul=pave` → `bb.only='pav'` mémorisé (accueil réduit au Pavé,
  Duel limité aux lignes Pavé, ouverture directe du Pavé) ; `?seul=non` pour tout réafficher.
- Manou n'a accès QU'AU Pavé (décision de Chris, 29/12/2026) : ne jamais la proposer comme adversaire dans les autres jeux.
- Joueurs : `Duel.PLAYERS`, `Duel.others()` ; Duel et Temps de jeu en 3 colonnes ; Pavé : adversaire choisi
  (`OP`), défis avec destinataire `to` (anciens défis sans `to` = entre Chris et Blanca).
- `sw.js` : service worker, liste `FILES` + `CACHE='bulles-blocs-vN'`. Depuis la v97 : cache d'abord (tous les fichiers de la même
  version) ; les mises à jour passent par `Maj` (index.html) : recherche au démarrage et au retour (1 fois/h), bouton sur l'accueil,
  bandeau « Redémarrer » si l'appli a été touchée ; si un autre joueur publie un `ver` plus récent, recherche immédiate.
- Résumé du Duel : `ver` (version) et `n` (heure d'envoi) ; `Duel.netTxt()` = alerte réseau ou serveur ;
  `Duel.whoHtml(joueurs)` / `whoUp()` = état des autres (en ligne, dernière synchro, appli pas à jour) dans les menus Pavé, Petit bac, Aligne 4.
- Lancements simultanés (Pavé, Petit bac, Aligne 4) : le défi est publié dès le départ et le plus ancien (`id` le plus petit) l'emporte
  (`id` toujours créé par `Duel.newId()`, unique par joueur ; Pavé : champ `pavReq` / `bb.pavReq`, bascule dans les 25 premières secondes ; Aligne 4 : parties écartées dans `bb.quaX`).

## Ajouter ou modifier un jeu — checklist
1. Markup dans `#g-<clé>` + CSS dans index.html ; `<script src>` ; entrée dans `GAMES` et dans une catégorie de l'accueil (style : DESIGN.md) ;
   jeu du jour : `dayDone()` / `goDay()` + ligne dans `DAYS` (Home).
2. Stockage : `store.get/set('bb.xxx')` ; sauvegarde de partie via `save()/load()` (clé `bb.save.<clé>`).
3. Duel : `window._duel.report(clé, val, 'hi'|'inc'|'tot')` ; ajouter la ligne dans `ROWS`, le champ
   dans le résumé (`xxx:V.xxx||0`) et **chaque nouvelle clé `bb.*` dans la regex `GAME_KEYS`**.
4. Traductions EN : dictionnaire exact `D` + regex `F` dans index.html (texte FR = source).
5. Fins de partie : `Celebrate.run(kind,title,cb)` / `Celebrate.ask(titre,sous-titre,oui,non,onOui,onNon)`.
6. Ajouter les nouveaux fichiers à `FILES` dans `sw.js` et **incrémenter la version à chaque commit** : `sh tools/version.sh`
   (cache de `sw.js` + `VERSION` d'index.html, qui doivent rester égaux).
7. Vérifier à 360 px de large (téléphone).

## Tests
- `python3 tests/test_appli.py [nom]` (Playwright, 3 téléphones simulés, faux serveur du Duel ; rien ne sort de la machine) et
  `node tests/test-duel-gs.js` et `node tests/test-engrenages.js` (`tout` = minimum revérifié pour toutes). À lancer avant chaque publication ; GitHub les relance à chaque push (`.github/workflows/tests.yml`).
- Pas de `wait_for_function` : la politique de sécurité (CSP) interdit eval ; utiliser `attends()`.
- Serveur : `python3 -m http.server 8765` dans le dépôt (en tâche de fond).
- Playwright (Chromium préinstallé), viewport 360×760. Cacher `#ask` (dialogue PlayTime) avant de cliquer ;
  attention aux overlays Celebrate qui interceptent les clics.
- Mettre `bb.me` dans localStorage pour passer l'écran d'identité.

## Calibrage de la difficulté (dossier `tools/`)
- Points : `points.js` garde un crochet permanent `Dots._sim` ; `tools/dotbot2.js` (bot) +
  `tools/dotcal2.py A B` → `tools/dotcal_A.json`. Coups = p70 du bot (p55 environ pour les niveaux
  multiples de 10), bornés 10–70, recopiés dans la table `MOVES`. Niveaux trop durs : re-tirage via `RS`.
- Batailles : `tools/batbot2.js` + `tools/batcal2.py` règlent `ENEMY_K` ; ils exigent un crochet `_sim`
  temporaire dans batailles.js (à ajouter, puis à retirer avant commit).
- Trace : solutions stockées (`SOL`) rejouées avec tolérance pour vérifier chaque niveau.
- Lancer 4 calibrages en parallèle par tranches de niveaux.

## État des jeux (déc. 2026)
- Trace : 6 mondes + Atelier, Fête foraine, Espace ; épingle ; défis 🎖 ; défi du jour ; mode encre illimitée.
- Batailles : plan d'ordres, 7 missions, 8 terrains, campagne en carte, ennemi vivant, ordres Tenir / Attendre puis charger.
- Mots : Mot du jour ; Soupe (du jour, libre, parcours 36 niveaux, contre-la-montre, mot mystère, emoji) ;
  Mots croisés (du jour en force 3, libres forces 1 à 5, emoji en forces 1–2).
- Pavé : seul, à deux sur un téléphone (même grille à tour de rôle) ou défi sur deux téléphones (même graine,
  résultats échangés via la synchro du Duel, champ `pavC` du résumé) ; revue de tous les mots + lien définition ;
  victoire au nombre de mots, de lettres (défaut) ou bonus mots longs (`bb.pavRule`, mémorisée dans chaque défi) ;
  défi en direct : invitation + départ synchronisé (champ `pavLive` du résumé, sondage du Duel toutes les 2,5 s,
  puis 8 s en jeu avec score de l'autre ; horloge corrigée si écart > 2,5 s avec l'heure du serveur) ;
  mots ajoutés à la main (`bb.pavPlus` {add,del} par langue, partagés via `pavPlus` du résumé ; comptent tout de suite
  sauf en défi) ; mot refusé : bouton « ➕ existe » + indice s'il existe dans une autre langue ;
  durées 2, 3, 5, 10 min ou illimitée (`dur=0` : ☰ › Terminer ; défis à distance masqués) ;
  menu : langue, grille, durée et règle en boutons (toujours accessibles hors partie) ; sous le mot : « déjà trouvé »
  (le mot clignote dans la liste), « pas dans le dictionnaire », « 3 lettres minimum » ;
  salle des records (menu ☰ › 🏆) : classement par médailles + records par grille/durée/règle des 3 joueurs, et « Mes scores »
  (totaux, records, 100 dernières parties) ; `bb.pavBest`, `bb.pavTot` {n,w,ll,L}, `bb.pavHist`, partagés via `pavB` / `pavT`
  du résumé (l'historique reste sur le téléphone) ; non remis à zéro par « Nouvelle manche » ;
  grille de taille fixe pendant la partie (la liste des mots défile dans la place restante ; agrandie à la fin, classe `fin`) ;
  saisie : trajet du doigt interpolé (glissé rapide), retour arrière seulement près du centre de la case.
- Aligne 4 (type Puissance 4) : ordi (3 niveaux, alpha-bêta 450 ms), à deux sur un téléphone, à distance au tour par tour ;
  partie = chaîne des colonnes jouées ; à distance : champ `qua` {on, g:[…]} du résumé, chacun publie sa copie, la plus longue
  l'emporte ; `on:false` = version « Pavé seul » (joueur non proposé) ; `bb.quaG`, `bb.quaW`, `bb.quaL`, `bb.quaF`.
- Petit bac : seul (auto-validation, bonus temps) ou défi Chris ↔ Blanca, en direct (champ `live` de `bac` : inv › ready › go, départ
  synchronisé, invitations croisées = la plus ancienne compte) ou en différé (publié dès le lancement ; lancé en même temps des deux
  côtés : le plus ancien l'emporte, l'autre téléphone change de lettre dans les 25 premières secondes) (même lettre, chacun sa langue FR/ES/EN,
  chacun valide les réponses de l'autre) ; 15 / 10 / 5 points ; champ `bac` {g:[{id,by,to,L,l,a,v}]} du résumé ; `bb.bacG`, `bb.bacCur`
  (manche en cours, heure de fin fixe), `bb.bacBest`, `bb.bacLang`, `bb.bacLast`. Mots connus et idées : `bac-data.json`
  (généré par `tools/bac/build.mjs`). Texte saisi : toujours échappé et placé dans `data-raw` (jamais traduit).
- Nonogramme (type Logimage) : 5×5 (16), 10×10 (42), 15×15 (42), grille du jour (86 images en boucle), grilles au hasard illimitées ;
  toutes résolubles par la logique ligne par ligne (`NonoLogic`, partagé avec l'outil) ; reprise de 8 grilles (`bb.nonProg`), `bb.nonDone`
  {clé: temps}, `bb.nonTab`, `bb.nonLast`. Régénérer : `tools/nono/emojis.py` puis `build.js brut.json "noms exclus en 10×10"`.
- Tuyaux : niveaux illimités tirés du numéro (arbre couvrant, 4×3 à 11×8) ; étoiles selon les rotations ; appui long = verrou ;
  aide = pièce placée (+3 rotations) ; `bb.tuyStars`, `bb.tuyLv`.
- Engrenages (« l'atelier des automates ») : relier le moteur ⚡ aux automates dans le sens de leur flèche sans faire tourner la roue des
  chats 😺 ; 3 tailles (petite–petite côte à côte, petite–moyenne en diagonale, moyenne–moyenne et petite–grande à 2 cases,
  grande–grande à 3), courroies (même sens), moteurs opposés, blocage si contradiction ; 8 mondes, 110 machines + machine du jour (60 en
  boucle) ; étoiles = nombre de roues, minimum prouvé par `tools/engrenages-gen.c` (`sh tools/engrenages.sh`) ; `bb.engStars`, `bb.engLv`, `bb.engDay`.
  Mondes 9 à 12 (56 machines, `engrenages-lv2.js`, ouverts dès le début) : leviers (inversent un moteur, engagent ou retirent une roue bleue), roue double
  (taille 3 = petite + moyenne sur le même axe) et vitesses (🐢 ≤ ×½, 🐇 ≥ ×2, vitesse des dents), cliquets (un seul sens, sinon blocage). Générateur :
  `sh tools/engrenages2.sh` (≈ 6 min) ; règles identiques dans `engrenages.js`, `tools/engrenages2-gen.c` et `tests/test-engrenages.js` (à changer ensemble).
  Machine du jour : depuis le 01/01/2027, un jour sur deux tirée de `ENGLV.day2` (40).
- Jetons : jetons de couleur à trier un par un sur des supports en bois ; 2 règles de 60 niveaux (`lib` = pose libre,
  `cla` = même couleur ou support vide) ; étoiles selon le nombre de coups (3 si ≤ 115 % du solveur, 2 si ≤ 150 %) ;
  annulation illimitée, « ➕ Support » (1 étoile max) ; toucher ou glisser ; `bb.jetStars`, `bb.jetBest`, `bb.jetSel`, `bb.jetSeen`.
  Niveaux tous résolus par `tools/jetons-levels.js lib 2500` / `cla 5000` (deux tableaux JSON à placer dans `JETLV`).
- Pain d'épices (`epi`, v104, 01/01/2027) : maisons à décorer en 3D, code et modèles à nous (né d'un artifact public vu par Chris : ne rien en copier). `three.min.js` = three 0.128.0 (MIT),
  dans le cache hors ligne mais chargé seulement à l'ouverture du jeu. 16 maisons dans `builder()` : 4 de conte (chau, phar, roul, chat) et, depuis la v109, 12 du monde avec leur pays (barr, cycl, trul, tour, kasb, taki, gass, tulo, tong, fale, chil, creo), 11 bonbons dans `candies()`, glaçage au doigt, gomme, photo à partager.
  Formes fusionnées (couleur par sommet) + bonbons en `InstancedMesh` ; rien n'est redessiné tant que rien ne bouge. Liste `items` jamais modifiée sur place : annuler / rétablir = listes d'avant
  (en mémoire, par maison). `bb.epi` {k, h:{maison:[…]}, t, c, d:{n,L,ok}} (300 objets max par maison). Maison du jour : 24 thèmes, la même pour Chris et Blanca. Pas de score ni de Duel.
  Téléphone : ne jamais appeler `setSize` / `setPixelRatio` directement (ils recréent toute la mémoire d'affichage) mais `size()` ; travaux longs étalés (`G.ico`, `G.thumb`, un ou deux par image) ;
  ombres recalculées à la fin des animations ; `hit` = surface de pose sans les écailles. La règle générale `canvas{touch-action:none}` bloque le défilement : toute barre qui défile avec des vignettes canvas doit la lever.
  `epices.webp` = planche 4×4 des maisons nues, dans l'ordre de `HOUSES` : refaire avec `python3 tools/epices-vignettes.py` après tout changement de modèle. `bb.epiV` = photos des maisons décorées (menu).
  Ne jamais changer la forme d'une maison déjà publiée (les bonbons posés flotteraient), ni l'ordre ou le nombre de maisons sans dater le changement dans `dayHouse` (sinon la maison du jour change en cours de route).
  Ajouter une maison : entrée dans `HOUSES` (nom, hauteur visée, distance, pays) + fonction du même nom dans `builder()` ; `pain()` = surface où l'on peut poser, `deco()` = non.
- Points : 6 mondes / 120 niveaux, grilles variées (5×6 à 7×8, formes, murs), obstacles, bombes, éclairs,
  défi du jour, boosters.

## Idées en attente (non demandées)
- Points : points entrant par les côtés.
- Revue de 2048 (Fusion).
- Trace : éditeur de niveaux, nouvelles mécaniques.
- Mots croisés : relecture des définitions ES/EN par Blanca ; grilles plus denses (générateur glouton ≈ 58 % de cases).
- Variété/rejouabilité pour Dames, Billard, Yams, Tarot.
