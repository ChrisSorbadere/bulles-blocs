/* ================= NONOGRAMME (les chiffres révèlent un dessin · images dans nono-lv.js) ================= */
// Résolution ligne par ligne, partagée avec tools/nono/build.js : une grille est acceptée si la logique seule suffit (donc solution unique)
const NonoLogic=(()=>{
  const clue=a=>{const o=[];let n=0;for(const v of a){if(v===1)n++;else if(n){o.push(n);n=0}}if(n)o.push(n);return o};
  // s : 0 inconnu, 1 plein, 2 vide → cases sûres ; null si contradiction
  function line(s,c){const n=s.length,k=c.length,memo={};const can1=new Uint8Array(n),can2=new Uint8Array(n);
    function f(i,j){if(i>=n)return j===k;const q=i*32+j;if(memo[q]!==undefined)return memo[q];let ok=false;
      if(s[i]!==1&&f(i+1,j)){can2[i]=1;ok=true}
      if(j<k&&i+c[j]<=n){let fit=true;for(let x=i;x<i+c[j];x++)if(s[x]===2){fit=false;break}const e=i+c[j];if(fit&&e<n&&s[e]===1)fit=false;
        if(fit&&f(e<n?e+1:e,j+1)){for(let x=i;x<e;x++)can1[x]=1;if(e<n)can2[e]=1;ok=true}}
      return memo[q]=ok}
    if(!f(0,0))return null;return s.map((v,i)=>v||(can1[i]&&can2[i]?0:can1[i]?1:2))}
  function clues(sol,n){const R=[],C=[];for(let i=0;i<n;i++){R.push(clue(sol.slice(i*n,i*n+n)));C.push(clue([...Array(n)].map((_,r)=>sol[r*n+i])))}return{R,C}}
  function solve(sol,n){const{R,C}=clues(sol,n),g=new Array(n*n).fill(0);for(let ch=true;ch;){ch=false;
      for(let i=0;i<n;i++)for(const row of[true,false]){const ix=[...Array(n)].map((_,q)=>row?i*n+q:q*n+i),a=ix.map(q=>g[q]),b=line(a,row?R[i]:C[i]);if(!b)return g;b.forEach((v,q)=>{if(v!==a[q]){g[ix[q]]=v;ch=true}})}}
    return g}
  // modifie le moins de cases possible jusqu'à ce que la logique suffise ; ok(i) = case modifiable
  function repair(sol,n,R,max,ok){sol=sol.slice();for(let k=0;k<=max;k++){const g=solve(sol,n),u=[];g.forEach((v,i)=>{if(!v&&(!ok||ok(i,sol[i])))u.push(i)});if(!g.includes(0))return{sol,k};if(!u.length)return null;const i=u[Math.floor(R()*u.length)];sol[i]=1-sol[i]}return null}
  return{clue,clues,solve,repair}
})();
if(typeof module!=='undefined')module.exports=NonoLogic;else window.Nono=(()=>{
  const cv=$('#non-cv'),ctx=cv.getContext('2d'),stage=$('#non-stage'),ov=$('#non-ov'),msgEl=$('#non-msg');
  const SZ=[5,10,15],en=()=>I18N.lang==='en';
  // P : grille ouverte {k, n, sol, px (couleurs), name, R, C, m (0 vide, 1 plein, 2 croix), t, help}
  let P=null,tool=1,hist=[],stroke=null,over=false,rev=0,tab=store.get('bb.nonTab',5),W=300,H=300,cell=20,gx=0,gy=0,gut=60,gtop=60,bad=null,shown=-1;if(!SZ.includes(tab))tab=5;
  const dayKey=()=>{const d=new Date();return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
  const dayIdx=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
  const done=()=>store.get('bb.nonDone',{});const prog=()=>store.get('bb.nonProg',{});
  function rng(a){return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function unpack(x){const n=x.n,sol=[...x.f].map(Number),px=[...x.c].map(c=>c==='.'?null:'#'+x.p[parseInt(c,16)]);return{n,sol,px,name:x.e+' '+(en()?x.en:x.fr)}}
  // grille au hasard : motif symétrique, retouché jusqu'à être logique
  function random(n,seed){const R=rng(seed),hue=Math.floor(R()*360);for(;;){const s=new Array(n*n).fill(0);for(let r=0;r<n;r++)for(let c=0;c<Math.ceil(n/2);c++){const v=R()<.6?1:0;s[r*n+c]=v;s[r*n+n-1-c]=v}
      const z=NonoLogic.repair(s,n,R,n*2);if(z&&z.sol.filter(x=>x).length>n*n*.35)return{n,sol:z.sol,px:z.sol.map((v,i)=>v?`hsl(${(hue+Math.floor(i/n)*9)%360},75%,${55+8*((i%n+Math.floor(i/n))%2)}%)`:null),name:null}}}
  function get(k){const[a,b,c]=k.split('-');if(a==='d'){const x=NONOLV.day[dayIdx()%NONOLV.day.length];return unpack(x)}if(a==='r')return random(+b,+c);const x=(NONOLV[a]||[])[+b];return x?unpack(x):null}
  function openK(k){park();const g=get(k);if(!g)return;const s=prog()[k];P=Object.assign(g,{k,m:new Array(g.n*g.n).fill(0),t:0,help:0},NonoLogic.clues(g.sol,g.n));
    if(s&&s.m&&s.m.length===g.n*g.n){P.m=[...s.m].map(Number);P.t=s.t||0;P.help=s.h||0}hist=[];stroke=null;over=false;rev=0;bad=null;shown=-1;ov.hidden=true;store.set('bb.nonLast',k);resize();ui()}
  // range la grille en cours pour la reprendre plus tard (8 au plus)
  function park(){if(!P)return;const g=prog();delete g[P.k];if(!over&&P.m.some(x=>x))g[P.k]={m:P.m.join(''),t:Math.round(P.t),h:P.help};const ks=Object.keys(g);while(ks.length>8)delete g[ks.shift()];store.set('bb.nonProg',g)}
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  const rowOk=r=>same(NonoLogic.clue(P.m.slice(r*P.n,r*P.n+P.n)),P.R[r]);
  const colOk=c=>same(NonoLogic.clue([...Array(P.n)].map((_,r)=>P.m[r*P.n+c])),P.C[c]);
  function check(){if(over||!P.m.every((v,i)=>(v===1)===(P.sol[i]===1)))return;over=true;const D=done(),k=P.k,old=D[k],t=Math.max(1,Math.round(P.t)),first=!old;let rec=false;
    if(k[0]==='r'){D['r'+P.n]=(D['r'+P.n]||0)+1}else{if(!old||t<old){D[k]=t;rec=!!old}}
    // on garde les 40 dernières grilles du jour
    const ds=Object.keys(D).filter(x=>x[0]==='d').sort();while(ds.length>40)delete D[ds.shift()];store.set('bb.nonDone',D);
    if(k[0]==='d'){if(first)window._duel&&window._duel.report('nonD',1,'inc')}else window._duel&&window._duel.report('nonL',k[0]==='r'?1:first?1:0,'inc');
    park();ui();snd(2);const title=P.name||'Grille terminée !',sub='En '+fmt(t)+(P.help?' · '+P.help+(P.help>1?' aides':' aide'):'')+(rec?' · nouveau record':old&&k[0]!=='r'?' · record '+fmt(Math.min(old,t)):'');
    setTimeout(()=>{if(active!=='non'||!over||P.k!==k)return;Celebrate.run('confetti',title,()=>Celebrate.ask(title,sub,k[0]==='d'?'Menu':'Grille suivante','Revoir le dessin',()=>next(k),null))},1500)}
  function next(k){const[a,b]=k.split('-');if(a==='d'){menu();return}if(a==='r'){openK('r-'+b+'-'+(1+rnd(1e9)));return}const L=NONOLV[a],D=done();for(let i=1;i<=L.length;i++){const j=(+b+i)%L.length;if(!D[a+'-'+j]){openK(a+'-'+j);return}}menu()}
  const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function title(){const[a,b]=P.k.split('-');return a==='d'?'📅 Grille du jour':a==='r'?'🎲 Au hasard':'Grille '+(+b+1)}
  function ui(){if(!P)return;$('#non-t').textContent=title();msgEl.textContent=over&&P.name?P.name:fmt(P.t)+' · '+P.n+'×'+P.n;$('#non-fill').classList.toggle('sel1',tool===1);$('#non-x').classList.toggle('sel1',tool===2);$('#non-undo').disabled=!hist.length||over;$('#non-help').disabled=over}
  function undo(){if(over||!hist.length)return;for(const[i,v]of hist.pop())P.m[i]=v;bad=null;ui()}
  // aide : efface les cases fausses, sinon révèle une case pleine
  function help(){if(over||!P)return;const W=P.m.map((v,i)=>v&&(v===1)!==(P.sol[i]===1)?i:-1).filter(i=>i>=0),S=[];
    if(W.length){for(const i of W){S.push([i,P.m[i]]);P.m[i]=0}bad={c:W,t:1.2};snd(3)}
    else{const E=P.sol.map((v,i)=>v&&P.m[i]!==1?i:-1).filter(i=>i>=0);if(!E.length)return;const i=E[rnd(E.length)];S.push([i,P.m[i]]);P.m[i]=1;bad={c:[i],t:1.2,ok:true};snd(1)}
    P.help++;hist.push(S);ui();check()}

  /* ---------- menu ---------- */
  function menu(){park();const D=done(),G=prog(),L=NONOLV[tab],dk='d-'+dayKey(),n=L.filter((_,i)=>D[tab+'-'+i]).length;
    ov.innerHTML=`<div class="card bsum jmenu"><h2>Nonogramme</h2><p>Chaque chiffre donne une série de cases pleines, dans l’ordre. Un dessin apparaît.</p>
      <div class="qcol"><button class="btn" id="non-day"><span>📅 Grille du jour</span>${D[dk]?' ✓':G[dk]?' …':''}</button></div>
      <div class="jtabs">${SZ.map(k=>`<button class="btn${k===tab?'':' alt'}" data-s="${k}">${k}×${k}</button>`).join('')}</div>
      <p class="tdet">${n} / ${L.length}</p>
      <div class="jgrid">${L.map((x,i)=>{const k=tab+'-'+i;return`<button class="jl${D[k]?' ok':''}${G[k]?' cur':''}" data-k="${k}">${D[k]?`<canvas data-i="${i}" width="${tab}" height="${tab}"></canvas>`:`<b>${i+1}</b>`}<i>${D[k]?fmt(D[k]):G[k]?'…':'?'}</i></button>`}).join('')}</div>
      <div class="qcol"><button class="btn alt" id="non-rnd"><span>🎲 Au hasard</span> ${tab}×${tab}</button></div>
      <div class="brow">${P?'<button class="btn" id="non-close">Fermer</button>':''}</div></div>`;ov.hidden=false;
    ov.querySelectorAll('canvas[data-i]').forEach(c=>{const x=unpack(L[+c.dataset.i]),g=c.getContext('2d');x.px.forEach((q,i)=>{if(q){g.fillStyle=q;g.fillRect(i%x.n,Math.floor(i/x.n),1,1)}})});
    ov.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{tab=+b.dataset.s;store.set('bb.nonTab',tab);menu()});ov.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>openK(b.dataset.k));
    $('#non-day').onclick=()=>openK(dk);$('#non-rnd').onclick=()=>openK('r-'+tab+'-'+(1+rnd(1e9)));const c=$('#non-close');if(c)c.onclick=()=>{ov.hidden=true}}

  /* ---------- saisie : toucher ou glisser sur une ligne ou une colonne ---------- */
  const at=e=>{const b=cv.getBoundingClientRect(),c=Math.floor((e.clientX-b.left-gx)/cell),r=Math.floor((e.clientY-b.top-gy)/cell);return[r,c]};
  const inside=(r,c)=>r>=0&&c>=0&&r<P.n&&c<P.n;
  function paint(r,c){const i=r*P.n+c;if(P.m[i]!==stroke.from||P.m[i]===stroke.to)return;stroke.S.push([i,P.m[i]]);P.m[i]=stroke.to;snd(0)}
  cv.addEventListener('pointerdown',e=>{if(!P||over||stroke||Celebrate.active())return;const[r,c]=at(e);if(!inside(r,c))return;try{cv.setPointerCapture(e.pointerId)}catch(_){}
    const v=P.m[r*P.n+c];stroke={id:e.pointerId,from:v,to:v?0:tool,r,c,ax:null,lr:r,lc:c,S:[]};paint(r,c)});
  cv.addEventListener('pointermove',e=>{if(!stroke||e.pointerId!==stroke.id)return;let[r,c]=at(e);r=Math.max(0,Math.min(P.n-1,r));c=Math.max(0,Math.min(P.n-1,c));
    if(!stroke.ax&&(r!==stroke.r||c!==stroke.c))stroke.ax=Math.abs(c-stroke.c)>=Math.abs(r-stroke.r)?'r':'c';if(stroke.ax==='r')r=stroke.r;else if(stroke.ax==='c')c=stroke.c;
    while(stroke.lr!==r||stroke.lc!==c){stroke.lr+=Math.sign(r-stroke.lr);stroke.lc+=Math.sign(c-stroke.lc);paint(stroke.lr,stroke.lc)}});
  const up=()=>{if(!stroke)return;const s=stroke;stroke=null;if(s.S.length){hist.push(s.S);if(hist.length>200)hist.shift()}ui();check()};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  $('#non-fill').onclick=()=>{tool=1;ui()};$('#non-x').onclick=()=>{tool=2;ui()};$('#non-undo').onclick=undo;$('#non-help').onclick=help;$('#non-menu').onclick=menu;

  /* ---------- dessin ---------- */
  function frame(dt){if(P&&!over&&ov.hidden){P.t+=dt;const s=Math.floor(P.t);if(s!==shown){shown=s;ui()}}if(bad&&(bad.t-=dt)<=0)bad=null;if(over)rev=Math.min(1,rev+dt/1.1);
    const k=DPR();ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);if(!P)return;const n=P.n,S=n*cell;
    ctx.fillStyle='#f4efe2';ctx.fillRect(gx,gy,S,S);
    if(stroke){ctx.fillStyle='rgba(255,197,77,.16)';ctx.fillRect(gx-gut,gy+stroke.lr*cell,S+gut,cell);ctx.fillRect(gx+stroke.lc*cell,gy-gtop,cell,S+gtop)}
    for(let i=0;i<n*n;i++){const r=Math.floor(i/n),c=i%n,x=gx+c*cell,y=gy+r*cell,v=P.m[i];
      if(over&&(r+c)/(2*n)<rev*1.1){if(P.px[i]){ctx.fillStyle=P.px[i];ctx.fillRect(x,y,cell+.5,cell+.5)}continue}
      if(v===1){ctx.fillStyle='#26336a';ctx.fillRect(x+.5,y+.5,cell-1,cell-1)}
      else if(v===2&&!over){ctx.strokeStyle='#b0a68c';ctx.lineWidth=Math.max(1.2,cell*.08);const q=cell*.3;ctx.beginPath();ctx.moveTo(x+q,y+q);ctx.lineTo(x+cell-q,y+cell-q);ctx.moveTo(x+cell-q,y+q);ctx.lineTo(x+q,y+cell-q);ctx.stroke()}}
    if(bad)for(const i of bad.c){ctx.fillStyle=bad.ok?'rgba(79,214,122,.65)':'rgba(255,70,90,.55)';ctx.fillRect(gx+i%n*cell,gy+Math.floor(i/n)*cell,cell,cell)}
    if(!over||rev<1){ctx.globalAlpha=over?1-rev:1;for(let q=0;q<=n;q++){const b=q%5===0;ctx.fillStyle=b?'#5b6aa8':'#c9c0a6';const w=b?1.8:1;ctx.fillRect(gx+q*cell-w/2,gy,w,S);ctx.fillRect(gx,gy+q*cell-w/2,S,w)}ctx.globalAlpha=1}
    const fs=Math.min(cell*.62,17);ctx.font='700 '+fs.toFixed(1)+'px Fredoka, sans-serif';ctx.textBaseline='middle';const stp=fs*1.08;
    for(let q=0;q<n;q++){const hr=stroke&&stroke.lr===q,hc=stroke&&stroke.lc===q,a=P.R[q].length?P.R[q]:[0],b=P.C[q].length?P.C[q]:[0];
      ctx.textAlign='center';ctx.fillStyle=rowOk(q)?'#56639a':hr?'#ffc54d':'#eef2ff';a.forEach((v,i)=>ctx.fillText(v,gx-stp*.62-(a.length-1-i)*stp,gy+(q+.5)*cell+1));
      ctx.fillStyle=colOk(q)?'#56639a':hc?'#ffc54d':'#eef2ff';b.forEach((v,i)=>ctx.fillText(v,gx+(q+.5)*cell,gy-stp*.62-(b.length-1-i)*stp))}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;W=w;H=h;if(P){const n=P.n,a=Math.max(1,...P.R.map(x=>x.length)),b=Math.max(1,...P.C.map(x=>x.length));
      let c=64;for(;c>8;c-=.25){const st=Math.min(c*.62,17)*1.08;if(n*c+a*st+6<=w&&n*c+b*st+6<=h)break}cell=c;const st=Math.min(c*.62,17)*1.08;gut=a*st+4;gtop=b*st+4;gx=(w-n*c-gut)/2+gut;gy=(h-n*c-gtop)/2+gtop}
    cv.style.width=W+'px';cv.style.height=H+'px';cv.width=Math.round(W*DPR());cv.height=Math.round(H*DPR())}
  new ResizeObserver(resize).observe(stage);
  let AC=null;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),v=AC.createGain();o.type=k===3?'square':'triangle';o.frequency.value=[430,620,780,160][k];
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(k===0?.03:.06,t+.006);v.gain.exponentialRampToValueAtTime(.0001,t+(k===0?.05:.16));o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.2)}catch(e){}}
  return{frame,resize,save(){park();return P&&!over&&P.m.some(x=>x)?{k:P.k}:null},load(o){if(o&&typeof o.k==='string'&&!(o.k[0]==='d'&&o.k!=='d-'+dayKey()))openK(o.k)},pause(){up()},resume(){},_random:random,dayDone:()=>!!done()['d-'+dayKey()],goDay(){if(!P||over||P.k!=='d-'+dayKey())openK('d-'+dayKey())},
    enter(){if(!P||over||P.k[0]==='d'&&P.k!=='d-'+dayKey()){P=null;menu()}},
    sub:()=>{const D=done(),n=Object.keys(D).filter(k=>/^\d/.test(k)).length;return(D['d-'+dayKey()]?'📅 ✓':'📅 Grille du jour')+(n?' · '+n+' 🖼':'')}}
})();
