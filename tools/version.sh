#!/bin/sh
# Passe à la version suivante : cache de sw.js et VERSION d'index.html (à lancer avant chaque commit)
cd "$(dirname "$0")/.." || exit 1
v=$(grep -o "bulles-blocs-v[0-9]*" sw.js | head -1 | grep -o "[0-9]*$"); n=$((v+1))
sed -i "s/bulles-blocs-v$v/bulles-blocs-v$n/" sw.js; sed -i "s/^const VERSION=[0-9]*;/const VERSION=$n;/" index.html
echo "v$n : $(grep -c "bulles-blocs-v$n" sw.js) / $(grep -c "^const VERSION=$n;" index.html)"
for f in *.js; do node --check "$f" || echo "ERREUR DE SYNTAXE : $f"; done
