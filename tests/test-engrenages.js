// Vérifie les 266 machines : leur solution marche avec les règles du jeu, au départ ça ne marche pas, et le minimum annoncé est le bon
// (nouvelle recherche, écrite à part du générateur, jusqu'à min-1 roues). Lancer : node tests/test-engrenages.js
const fs=require('fs'),path=require('path'),assert=require('assert'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const E=new Function(R('engrenages-lv.js')+R('engrenages-lv2.js')+';return ENGLV')(),T=[8,16,24],PART=[[0],[1],[2],[0,1]],TOUCH=[[1,2,4],[2,4,-1],[4,-1,9]],MIN2=[[1,2,4,1],[2,4,6,2],[4,6,9,4],[1,2,4,4]];
const apart=(s,t,d)=>d>=MIN2[s][t]&&!(d===5&&s+t===5&&s!==t),rat=(s,t,d)=>{for(const a of PART[s])for(const b of PART[t])if(d===TOUCH[a][b])return-T[a]/T[b];return 0};
function run(g,P,V){const[W]=g,on=g[2].map(f=>f[0]!==5),dir=g[2].map(f=>f[4]);(g[8]||[]).forEach((l,n)=>l[2].forEach(([i,m])=>{if(g[2][i][0]===0){if(V[n])dir[i]*=-1}else on[i]=V[n]===m}));
  const A=g[2].map((f,i)=>({f,i,x:f[1],y:f[2],s:f[3],w:0})).filter(a=>on[a.i]).concat(P.map(([q,s])=>({x:q%W,y:Math.floor(q/W),s,w:0,peg:q}))),Q=[];for(const a of A)if(a.f&&a.f[0]===0){a.w=dir[a.i];Q.push(a)}
  for(const a of Q){const f=a.f;if(f){if(f[0]===2||f[0]===6&&a.w*f[4]<0)return null;if(f[0]===1){const v=Math.abs(a.w)*T[f[3]]/8;if(f[4]*a.w<0||f[5]===1&&v>.51||f[5]===2&&v<1.99)return null}}
    for(const b of A){if(a===b)continue;let k=rat(a.s,b.s,(a.x-b.x)**2+(a.y-b.y)**2);if(!k&&a.peg!=null&&b.peg!=null&&g[3].some(c=>c.includes(a.peg)&&c.includes(b.peg)))k=1;if(!k)continue;const w=a.w*k;if(b.w){if(Math.abs(b.w-w)>1e-9)return null}else{b.w=w;Q.push(b)}}}
  return{A,win:A.every(a=>!a.f||a.f[0]!==1||a.w)}}
function legal(g,P,q,s){const[W,H]=g,x=q%W,y=Math.floor(q/W),m=s?1:0;return g[4][q]==='1'&&x>=m&&y>=m&&x<W-m&&y<H-m&&g[2].every(f=>apart(s,f[3],(x-f[1])**2+(y-f[2])**2))&&P.every(([r,t])=>apart(s,t,(x-r%W)**2+(y-Math.floor(r/W))**2))}
function shorter(g,max){ // une solution en max roues au plus, quelles que soient les positions des leviers ?
  const n=(g[8]||[]).length;for(let c=0;c<1<<n;c++){const V=[...Array(n)].map((_,i)=>c>>i&1);let F=[[]];const seen=new Set();for(let d=0;d<max;d++){const N=[];for(const P of F){const r=run(g,P,V);if(!r)continue;
        for(let s=0;s<g[5].length;s++){if(P.filter(p=>p[1]===s).length>=g[5][s])continue;for(let q=0;q<g[4].length;q++){if(!legal(g,P,q,s))continue;const x=q%g[0],y=Math.floor(q/g[0]);if(!r.A.some(a=>a.w&&(rat(a.s,s,(a.x-x)**2+(a.y-y)**2)||a.peg!=null&&g[3].some(c=>c.includes(a.peg)&&c.includes(q)))))continue;
            const X=[...P,[q,s]],k=X.map(p=>p.join()).sort().join(' ');if(seen.has(k))continue;seen.add(k);const z=run(g,X,V);if(!z)continue;if(z.win)return X;N.push(X)}}}F=N}}
  return null}
const all=E.w.flatMap((w,i)=>w.map((g,j)=>['monde '+(i+1)+' n° '+(j+1),g])).concat(E.day.map((g,i)=>['jour '+i,g]),E.day2.map((g,i)=>['jour2 '+i,g]));
assert.deepEqual(E.w.map(w=>w.length),[6,10,14,16,18,16,14,16,14,14,14,14]);assert.equal(new Set(all.map(a=>JSON.stringify(a[1]))).size,all.length,'machine en double');
for(const[n,g]of all){const P=[];for(const[q,s]of g[7]){assert(legal(g,P,q,s),n+' : pose interdite');P.push([q,s])}g[5].forEach((k,s)=>assert(P.filter(p=>p[1]===s).length<=k,n+' : réserve'));const V=(g[8]||[]).map(l=>l[3]),r=run(g,P,V);assert(r&&r.win,n+' : la solution ne marche pas');assert.equal(P.length,g[6],n);
  const I=(g[8]||[]).map(l=>l[1]),z=run(g,[],I);assert(z&&!z.win,n+' : départ');if(V.length)assert.notDeepEqual(I,V,n+' : levier inutile')}
let k=0;for(const[n,g]of all){if(g[6]>(process.argv[2]==='tout'?9:4)||!n.includes('2 ')&&!/monde (9|1\d)/.test(n))continue;const x=shorter(g,g[6]-1);assert(!x,n+' : possible en moins de '+g[6]+' roues : '+JSON.stringify(x));k++}
console.log('✓ '+all.length+' machines résolues, minimum revérifié pour '+k);
