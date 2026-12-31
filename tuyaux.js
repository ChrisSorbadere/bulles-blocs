/* ================= TUYAUX (tourne les pièces pour amener l'eau partout · niveaux illimités) ================= */
const Pipes=(()=>{
  const cv=$('#tuy-cv'),ctx=cv.getContext('2d'),stage=$('#tuy-stage'),msgEl=$('#tuy-msg'),ov=$('#tuy-ov');
  // directions : 0 haut, 1 droite, 2 bas, 3 gauche ; pièce = masque de bits de ses ouvertures
  const DR=[-1,0,1,0],DC=[0,1,0,-1],rot=(m,k)=>{k&=3;return((m<<k)|(m>>4-k))&15};
  let lv=1,R=0,C=0,src=0,sol=[],cur=[],ang=[],lock=[],taps=0,par=0,hist=[],over=false,wet=[],dist=[],fill=[],clock=0,W=300,H=300,cell=50,ox=0,oy=0,press=null,hint=null;
  const best=()=>store.get('bb.tuyStars',[]);
  const maxLv=()=>best().length+1; // niveaux réussis dans l'ordre + le suivant
  function rng(a){return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  const size=n=>n<=2?[4,3]:n<=5?[5,4]:n<=12?[6,5]:n<=22?[7,6]:n<=36?[9,7]:[11,8];
  // arbre couvrant au hasard : chaque case est reliée, sans boucle ; peu de croisements à 4 sorties
  function make(n){const g=rng(n*9176+31);[R,C]=size(n);const N=R*C;src=Math.floor(R/2)*C+Math.floor(C/2);sol=new Array(N).fill(0);const inn=new Uint8Array(N);inn[src]=1;const F=[src];
    while(F.length){const q=g()<.68?F.length-1:Math.floor(g()*F.length),i=F[q],r=Math.floor(i/C),c=i%C,deg=[0,1,2,3].filter(d=>sol[i]>>d&1).length,D=deg>=3?[]:[0,1,2,3].filter(d=>{const a=r+DR[d],b=c+DC[d];return a>=0&&b>=0&&a<R&&b<C&&!inn[a*C+b]});
      if(!D.length){F.splice(q,1);continue}const d=D[Math.floor(g()*D.length)],j=(r+DR[d])*C+c+DC[d];sol[i]|=1<<d;sol[j]|=1<<(d+2&3);inn[j]=1;F.push(j)}
    // cases oubliées (voisines de pièces à 3 sorties) : on les raccroche
    for(let ch=true;ch;){ch=false;for(let i=0;i<N;i++)if(!inn[i]){const r=Math.floor(i/C),c=i%C,D=[0,1,2,3].filter(d=>{const a=r+DR[d],b=c+DC[d];return a>=0&&b>=0&&a<R&&b<C&&inn[a*C+b]});if(D.length){const d=D[Math.floor(g()*D.length)],j=(r+DR[d])*C+c+DC[d];sol[i]|=1<<d;sol[j]|=1<<(d+2&3);inn[i]=1;ch=true}}}
    cur=sol.map(m=>rot(m,Math.floor(g()*4)));if(flood().every(x=>x))cur[0]=rot(cur[0],1);
    par=sol.reduce((a,m,i)=>{let k=0;while(rot(cur[i],k)!==m)k++;return a+k},0)}
  function flood(){const d=new Array(R*C).fill(0),Q=[src];dist=new Array(R*C).fill(0);d[src]=1;for(let q=0;q<Q.length;q++){const i=Q[q],r=Math.floor(i/C),c=i%C;for(let k=0;k<4;k++){if(!(cur[i]>>k&1))continue;const a=r+DR[k],b=c+DC[k];if(a<0||b<0||a>=R||b>=C)continue;const j=a*C+b;if(!d[j]&&cur[j]>>(k+2&3)&1){d[j]=1;dist[j]=dist[i]+1;Q.push(j)}}}return d}
  function start(n){lv=Math.max(1,n);make(lv);ang=cur.map(()=>0);lock=cur.map(()=>0);taps=0;hist=[];over=false;hint=null;wet=flood();fill=wet.map((w,i)=>i===src?1:0);ov.hidden=true;store.set('bb.tuyLv',lv);resize();ui()}
  const lim=()=>[Math.ceil(par*1.1)+1,Math.ceil(par*1.5)+2];
  const starsFor=()=>taps<=lim()[0]?3:taps<=lim()[1]?2:1;
  function turn(i,k){cur[i]=rot(cur[i],k);ang[i]-=k*90;wet=flood();for(let q=0;q<wet.length;q++)if(!wet[q])fill[q]=0;ui();if(wet.every(x=>x))win()}
  function tap(i){if(over)return;if(lock[i]){snd(3);return}const m=cur[i];if(m===15)return;hist.push(i);taps++;hint=null;snd(0);turn(i,1)}
  function undo(){if(over||!hist.length)return;const i=hist.pop();taps--;lock[i]=0;turn(i,3)}
  function win(){over=true;const st=starsFor(),S=best(),old=S[lv-1]||0;S[lv-1]=Math.max(old,st);store.set('bb.tuyStars',S);if(window._duel){window._duel.report('tuyL',S.length,'tot');window._duel.report('tuyS',S.reduce((a,b)=>a+(b||0),0),'tot')}
    const n=lv,t=taps,far=Math.max(...dist)*.05+.6;ui();setTimeout(()=>{if(active!=='tuy'||!over||lv!==n)return;snd(2);Celebrate.run(st===3?'fireworks':'confetti','⭐'.repeat(st),()=>Celebrate.ask('Niveau '+n+' réussi !',t+' rotations'+(st<3?' · 3 étoiles en '+lim()[0]:''),'Niveau suivant','Recommencer',()=>start(n+1),()=>start(n)))},far*1000)}
  // aide : tourne et verrouille une pièce mal placée, reliée à l'eau de préférence
  function help(){if(over)return;const bad=cur.map((m,i)=>m!==sol[i]?i:-1).filter(i=>i>=0);if(!bad.length)return;const near=bad.filter(i=>wet[i]),L=near.length?near:bad,i=L[rnd(L.length)];let k=0;while(rot(cur[i],k)!==sol[i])k++;taps+=3;hist=[];lock[i]=1;hint={i,t:1.4};snd(1);turn(i,k)}
  function ui(){$('#tuy-lv').textContent=lv;$('#tuy-mv').textContent=taps;$('#tuy-goal').textContent='★★★ ≤ '+lim()[0];const n=wet.filter(x=>x).length;msgEl.textContent=over?'💧 Tout est relié !':'💧 '+n+' / '+wet.length;$('#tuy-undo').disabled=!hist.length||over;$('#tuy-help').disabled=over}
  let page=-1;
  function menu(p){const S=best(),mx=maxLv(),last=Math.floor((mx+4)/30);if(p==null)p=Math.floor((lv-1)/30);page=Math.max(0,Math.min(last,p));const a=page*30+1;
    ov.innerHTML=`<div class="card bsum jmenu"><h2>Tuyaux</h2><p>Touche une pièce pour la tourner. L’eau doit arriver partout. Appui long : verrouiller.</p><p class="tdet">⭐ ${S.reduce((x,y)=>x+(y||0),0)}</p>
      <div class="jtabs"><button class="btn alt" id="tuy-p"${page?'':' disabled'}>◀</button><button class="btn alt" id="tuy-n"${page<last?'':' disabled'}>▶</button></div>
      <div class="jgrid">${[...Array(30)].map((_,i)=>{const n=a+i,o=n<=mx;return`<button class="jl${S[n-1]?' ok':''}${n===mx?' cur':''}" data-n="${n}"${o?'':' disabled'}><b>${n}</b><i>${o?S[n-1]?'★'.repeat(S[n-1]):'·':'🔒'}</i></button>`}).join('')}</div>
      <div class="brow"><button class="btn" id="tuy-close">Fermer</button></div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>start(+b.dataset.n));$('#tuy-p').onclick=()=>menu(page-1);$('#tuy-n').onclick=()=>menu(page+1);$('#tuy-close').onclick=()=>{ov.hidden=true}}
  $('#tuy-menu').onclick=()=>menu();$('#tuy-undo').onclick=undo;$('#tuy-help').onclick=()=>Celebrate.ask('Une aide ?','Une pièce est bien placée et verrouillée, pour 3 rotations de plus.','Oui','Annuler',help,null);$('#tuy-re').onclick=()=>{if(taps||over)start(lv)};

  /* ---------- saisie ---------- */
  const at=e=>{const b=cv.getBoundingClientRect(),c=Math.floor((e.clientX-b.left-ox)/cell),r=Math.floor((e.clientY-b.top-oy)/cell);return r>=0&&c>=0&&r<R&&c<C?r*C+c:-1};
  cv.addEventListener('pointerdown',e=>{if(over||Celebrate.active())return;const i=at(e);press=i<0?null:{i,t:0,x:e.clientX,y:e.clientY}});
  cv.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>cell*.6)press=null});
  cv.addEventListener('pointerup',()=>{const p=press;press=null;if(p&&!p.done)tap(p.i)});cv.addEventListener('pointercancel',()=>{press=null});

  /* ---------- dessin ---------- */
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
  function path(m){const h=cell/2,A=[0,1,2,3].filter(d=>m>>d&1);ctx.beginPath();
    if(A.length===2&&(A[1]-A[0])%2){const[a,b]=A;ctx.moveTo(DC[a]*h,DR[a]*h);ctx.quadraticCurveTo(0,0,DC[b]*h,DR[b]*h)}else for(const d of A){ctx.moveTo(0,0);ctx.lineTo(DC[d]*h,DR[d]*h)}}
  function frame(dt){clock+=dt;if(press&&!press.done&&(press.t+=dt)>.45){press.done=true;lock[press.i]=lock[press.i]?0:1;snd(1)}if(hint&&(hint.t-=dt)<=0)hint=null;
    for(let i=0;i<ang.length;i++)if(ang[i]){const s=Math.sign(ang[i]),v=Math.max(Math.abs(ang[i])*14,240)*dt;ang[i]=Math.abs(ang[i])<=v?0:ang[i]-s*v}
    // l'eau avance de proche en proche
    const q=[];for(let i=0;i<wet.length;i++)if(wet[i]&&fill[i]<1){let ok=false;const r=Math.floor(i/C),c=i%C;for(let k=0;k<4;k++){if(!(cur[i]>>k&1))continue;const a=r+DR[k],b=c+DC[k];if(a<0||b<0||a>=R||b>=C)continue;const j=a*C+b;if(wet[j]&&dist[j]<dist[i]&&fill[j]>=1&&cur[j]>>(k+2&3)&1){ok=true;break}}if(ok)q.push(i)}
    for(const i of q)fill[i]=Math.min(1,fill[i]+dt/.05);
    const k=DPR();ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);rr(ox-6,oy-6,C*cell+12,R*cell+12,14);ctx.fillStyle='#0e1530';ctx.fill();
    for(let i=0;i<cur.length;i++){const r=Math.floor(i/C),c=i%C,x=ox+c*cell,y=oy+r*cell;rr(x+1.2,y+1.2,cell-2.4,cell-2.4,cell*.12);ctx.fillStyle=hint&&hint.i===i?'#3d6b3f':lock[i]?'#151d42':'#1d2856';ctx.fill()}
    ctx.lineCap='butt';ctx.lineJoin='round';
    for(let i=0;i<cur.length;i++){const r=Math.floor(i/C),c=i%C,m=cur[i],w=wet[i]&&fill[i]>=1,n=[0,1,2,3].filter(d=>m>>d&1).length;ctx.save();ctx.translate(ox+(c+.5)*cell,oy+(r+.5)*cell);if(ang[i])ctx.rotate(ang[i]*Math.PI/180);
      path(m);ctx.strokeStyle='#0a0f26';ctx.lineWidth=cell*.42;ctx.stroke();path(m);ctx.strokeStyle='#8d9bc9';ctx.lineWidth=cell*.34;ctx.stroke();path(m);ctx.strokeStyle=w?'#2aa9ff':'#38457f';ctx.lineWidth=cell*.22;ctx.stroke();
      if(w){path(m);ctx.strokeStyle='rgba(200,240,255,.75)';ctx.lineWidth=cell*.05;ctx.setLineDash([cell*.13,cell*.27]);ctx.lineDashOffset=-clock*cell*.5;ctx.stroke();ctx.setLineDash([])}
      if(n===1||i===src){const R0=cell*(i===src?.3:.25);ctx.beginPath();ctx.arc(0,0,R0,0,7);ctx.fillStyle='#0a0f26';ctx.fill();ctx.beginPath();ctx.arc(0,0,R0*.86,0,7);ctx.fillStyle=i===src?'#ffc54d':'#8d9bc9';ctx.fill();ctx.beginPath();ctx.arc(0,0,R0*.6,0,7);ctx.fillStyle=w?'#2aa9ff':'#38457f';ctx.fill()}
      ctx.restore();
      if(lock[i]&&!over){ctx.fillStyle='#ffc54d';ctx.beginPath();ctx.arc(ox+(c+.86)*cell,oy+(r+.14)*cell,cell*.07,0,7);ctx.fill()}}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!R)return;W=w;H=h;cell=Math.min((w-14)/C,(h-14)/R,84);ox=(w-C*cell)/2;oy=(h-R*cell)/2;cv.style.width=W+'px';cv.style.height=H+'px';cv.width=Math.round(W*DPR());cv.height=Math.round(H*DPR())}
  new ResizeObserver(resize).observe(stage);
  let AC=null;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),v=AC.createGain();o.type=k===3?'square':'triangle';o.frequency.setValueAtTime([260,560,700,150][k],t);if(!k)o.frequency.exponentialRampToValueAtTime(390,t+.05);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.05,t+.006);v.gain.exponentialRampToValueAtTime(.0001,t+(k===0?.08:.18));o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.22)}catch(e){}}
  start(Math.min(maxLv(),store.get('bb.tuyLv',1)||1));
  return{frame,resize,save(){return over||!taps?null:{lv,cur,lock,taps,hist}},load(o){if(!o||!(o.lv>=1)||!Array.isArray(o.cur))return;start(o.lv);if(o.cur.length!==cur.length||o.cur.some((m,i)=>![0,1,2,3].some(k=>rot(m,k)===sol[i])))return;cur=o.cur;lock=o.lock||lock;taps=o.taps||0;hist=o.hist||[];wet=flood();ui()},
    pause(){press=null},resume(){},enter(){if(over)start(Math.min(maxLv(),lv+1))},sub:()=>{const S=best();return'Niveau '+maxLv()+(S.length?' · ⭐ '+S.reduce((a,b)=>a+(b||0),0):'')}}
})();
