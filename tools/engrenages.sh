#!/bin/sh
# Régénère engrenages-lv.js : 8 mondes (110 machines) + 60 machines du jour
cd "$(dirname "$0")/.." || exit 1
gcc -O3 -march=native -o /tmp/gen tools/engrenages-gen.c -lm || exit 1
for p in 0 1 2 3 4 5 6 7; do timeout 100 /tmp/gen $p 2027 260 > /tmp/eng$p.tsv; done
python3 - > engrenages-lv.js <<'P'
import json
N=[6,10,14,16,18,16,14,16];lv=[];day=[]
for p,n in enumerate(N):
    seen=set();A=[]
    for l in open(f'/tmp/eng{p}.tsv'):
        f=l.rstrip('\n').split('\t')
        if len(f)<3 or f[1] in seen:continue
        seen.add(f[1]);g=json.loads(f[1]);A.append((int(f[0]),int(f[2]),g))
    big=lambda a:any(s==2 for _,s in a[2][7]);mid=lambda a:any(s==1 for _,s in a[2][7])
    A.sort(key=lambda a:a[1])              # peu de solutions d'abord
    K=A[:max(n+14,len(A)*2//3)]
    L=[a for a in K if big(a)][:n//3]      # un tiers avec une grande roue
    R=[a for a in K if a not in L];st=max(1,len(R)//(n+13));R=R[::st]
    pick=L+R[:n-len(L)];rest=R[n-len(L):]
    if p==0:pick=[a for a in K if not big(a) and not mid(a)][:2]+[a for a in K if mid(a) and not big(a)][:2]+[a for a in K if big(a)][:2]
    else:pick.sort(key=lambda a:(a[2][6],a[0]))
    lv.append([a[2] for a in pick])
    if p>=3:day+= [a[2] for a in rest][:12]
import random;random.seed(5);random.shuffle(day)
import sys;print([len(x) for x in lv],len(day),file=sys.stderr)
print("// Généré par tools/engrenages.sh. Machine = [largeur, hauteur, roues fixes [type (0 moteur, 1 automate, 2 chat), x, y, taille, sens], courroies, axes libres, réserve [petites, moyennes, grandes], minimum de roues, solution [axe, taille]]")
print("const ENGLV="+json.dumps({'w':lv,'day':day},separators=(',',':'))+";")
P
