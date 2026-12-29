// Génère jetons-lv.js : 60 niveaux par règle, tous résolus par une recherche en faisceau.
// Usage : node tools/jetons-levels.js lib > lib.json ; node tools/jetons-levels.js cla > cla.json ; puis assembler (voir CLAUDE.md)
// Niveau = "hauteur du support|jetons de bas en haut, un groupe par support|nombre de coups du solveur"
const mode=process.argv[2],BEAM=+process.argv[3]||700,NB=60;
function rng(a){return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const mono=p=>{for(let i=1;i<p.length;i++)if(p[i]!==p[0])return false;return true};
function left(P,C){const keep=new Array(C).fill(0);let n=0,runs=0;for(const p of P){n+=p.length;if(!p)continue;let r=1;while(r<p.length&&p[r]===p[0])r++;const c=p.charCodeAt(0)-97;if(r>keep[c])keep[c]=r;
    for(let i=1;i<p.length;i++)if(p[i]!==p[i-1])runs++}
  return[n-keep.reduce((a,b)=>a+b,0),runs]}
function solve(P0,cap,C,R){let F=[{P:P0,k:0}];const seen=new Set([P0.slice().sort().join()]);
  for(let d=1;d<140;d++){const X=[];
    for(const{P}of F)for(let a=0;a<P.length;a++){const p=P[a];if(!p)continue;const c=p[p.length-1];let emptyDone=false;
      for(let b=0;b<P.length;b++){if(a===b)continue;const q=P[b];if(q.length>=cap)continue;if(!q){if(emptyDone||p.length===1)continue;emptyDone=true}
        else if(mode==='cla'&&q[q.length-1]!==c)continue;
        const N=P.slice();N[a]=p.slice(0,-1);N[b]=q+c;const id=N.slice().sort().join();if(seen.has(id))continue;seen.add(id);
        const[l,r]=left(N,C);if(!l)return d;X.push({P:N,k:l+r*.6+R()*.3})}}
    if(!X.length)return 0;X.sort((x,y)=>x.k-y.k);F=X.slice(0,BEAM)}
  return 0}
const pick=(n,T)=>{for(const[m,v]of T)if(n<=m)return v};
const out=[];
for(let n=1;n<=NB;n++){let C,H,cap,E;
  if(mode==='lib'){C=pick(n,[[8,3],[20,4],[34,5],[48,6],[60,7]]);H=n<=4?3:n>24&&n%3===0?5:4;cap=n>5&&n%4===0?H+1:H+2;E=0}
  else{C=pick(n,[[4,3],[12,4],[22,5],[34,6],[47,7],[60,8]]);H=n<=2?3:n>30&&n%3===0?5:4;const t=n>=10&&n%5===0;cap=t?H+1:H;E=t?1:2}
  for(let s=0;;s++){const R=rng(n*7919+s*104729+(mode==='lib'?1:2)),b=[];for(let c=0;c<C;c++)for(let i=0;i<H;i++)b.push(String.fromCharCode(97+c));
    for(let i=b.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
    const P=[];for(let c=0;c<C;c++)P.push(b.slice(c*H,c*H+H).join(''));if(P.some(mono)||P.join('').match(/(.)\1\1/))continue;for(let e=0;e<E;e++)P.push('');
    const par=solve(P,cap,C,R);if(!par)continue;out.push(cap+'|'+P.join(',')+'|'+par);process.stderr.write(n+':'+par+' ');break}}
console.log(JSON.stringify(out));
