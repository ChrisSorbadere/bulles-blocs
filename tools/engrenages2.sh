#!/bin/sh
# Régénère engrenages-lv2.js : mondes 9 à 12 (56 machines) + 40 machines du jour (leviers, vitesses, cliquets). Environ 4 minutes.
cd "$(dirname "$0")/.." || exit 1
gcc -O3 -march=native -w -o /tmp/gen2 tools/engrenages2-gen.c -lm || exit 1
for p in 0 1 2 3 4 5 6 7; do /tmp/gen2 $p 2027 90 40 > /tmp/g2_$p.tsv & [ $((p%2)) = 1 ] && wait; done
/tmp/gen2 8 2027 70 90 > /tmp/g2_8.tsv & /tmp/gen2 10 2027 30 260 > /tmp/g2_10.tsv & wait %1; /tmp/gen2 9 2027 60 150 > /tmp/g2_9.tsv; wait
python3 - > engrenages-lv2.js <<'P'
import json,sys
A={}
for p in range(11):
    seen=set();A[p]=[]
    for l in open(f'/tmp/g2_{p}.tsv'):
        f=l.rstrip('\n').split('\t')
        if len(f)<3 or f[1] in seen:continue
        seen.add(f[1]);A[p].append((int(f[0]),int(f[2]),json.loads(f[1])))
def genre(g): # ce qui distingue deux machines d'un même profil : automates rapides ou lents, moteur ou roue commandés, tailles utilisées
    return (tuple(sorted(f[5] for f in g[2] if len(f)>5)),tuple(sorted(g[2][t][0] for L in g[8] for t,_ in L[2])),g[6],tuple(sorted({s for _,s in g[7]})))
def pick(p,n): # variété d'abord, puis peu de solutions
    out=[];used={}
    for _ in range(n):
        if not A[p]:sys.exit(f'profil {p} : pas assez de machines')
        a=min(A[p],key=lambda a:(used.get(genre(a[2]),0),a[1]));A[p].remove(a);used[genre(a[2])]=used.get(genre(a[2]),0)+1;out.append(a)
    return [a[2] for a in sorted(out,key=lambda a:(a[0],-a[1]))]
W=[sum((pick(p,n) for p,n in w),[]) for w in ([(0,3),(1,5),(2,6)],[(3,4),(4,5),(5,5)],[(6,3),(7,6),(8,5)],[(9,7),(10,7)])]
D=sum((pick(p,n) for p,n in [(1,5),(2,6),(4,6),(5,6),(7,6),(8,6),(9,5)]),[])
import random;random.seed(9);random.shuffle(D)
print([len(w) for w in W],len(D),file=sys.stderr)
print("// Généré par tools/engrenages2.sh. Comme engrenages-lv.js, avec : types 4 (roue débrayable), 5 (levier), 6 (cliquet) ; 6e valeur d'un automate 1 = lent, 2 = rapide ;")
print("// réserve à 4 valeurs = roues doubles ; dernier élément = leviers [n° de la roue fixe, position de départ, [[roue commandée, position qui l'engage]], position de la solution]")
print("ENGLV.w.push("+",".join(json.dumps(w,separators=(',',':')) for w in W)+");")
print("ENGLV.day2="+json.dumps(D,separators=(',',':'))+";")
P
