/* ================= ENGRENAGES (l'atelier des automates : relier le moteur aux automates dans le bon sens, sans réveiller les chats · machines dans engrenages-lv.js et engrenages-lv2.js) ================= */
const Gears=(()=>{
  const cv=$('#eng-cv'),ctx=cv.getContext('2d'),stage=$('#eng-stage'),ov=$('#eng-ov'),msgEl=$('#eng-msg');
  // tailles : 0 petite, 1 moyenne, 2 grande ; RAD en cases, TOUCH = d² entre centres quand les dents se touchent, MIN2 = d² minimum sans chevauchement (comme tools/engrenages-gen.c)
  const RAD=[.5,.957,1.5,.957],TEETH=[8,16,24,16],TOUCH=[[1,2,4],[2,4,-1],[4,-1,9]],MIN2=[[1,2,4,1],[2,4,6,2],[4,6,9,4],[1,2,4,4]];
  // taille 3 = roue double : une petite (devant) et une moyenne (derrière) sur le même axe, chacune engrène à sa distance ; règles identiques dans tools/engrenages2-gen.c
  const PART=[[0],[1],[2],[0,1]],apart=(s,t,d2)=>d2>=MIN2[s][t]&&!(d2===5&&s+t===5&&s!==t);
  const mesh=(s,t,d2)=>{for(const a of PART[s])for(const b of PART[t])if(d2===TOUCH[a][b])return[a,b];return null};
  // leviers : L[8] = [[n° de la roue fixe, position de départ, [[roue commandée, position qui l'engage]], position de la solution]] ; un moteur commandé change de sens
  const levers=()=>L[8]||[],LC=['#5fd0ff','#ffd95a','#ff9de0'];
  const COL=['#e8b83a','#d98148','#7fa3c7','#2fa596'],AUTO=['💃','🤖','🦜','🎠','🐵','🕺','🤡','🐤'],NOTE=[523,587,659,784,880,1047,1175,1319];
  const WN=['Premiers tours','Le bon sens','Le chat dort','Deux chats','Les courroies','Deux moteurs','La grande horloge','L’usine','Les leviers','Les vitesses','Les cliquets','Le grand atelier'];
  const WT=['Pose des roues sur les axes pour relier le moteur ⚡ à l’automate. Les roues qui se touchent s’entraînent.','Deux roues qui se touchent tournent en sens contraire. Chaque automate a une flèche : il doit tourner dans ce sens. Les roues moyennes se touchent en diagonale : pratique pour inverser le sens.','😴 Un chat dort sur sa roue. Elle ne doit pas tourner, sinon il se réveille !','Deux chats, et moins d’axes libres. Contourne-les.','La courroie relie deux axes à distance : les deux roues posées dessus tournent dans le même sens.','Deux moteurs qui tournent en sens contraire. S’ils se contredisent, la machine se bloque.','Tout ensemble : sens, chats et courroies.','Deux moteurs, trois chats, une courroie. Bon courage !','Touche un levier pour le basculer. Il inverse un moteur, ou il engage et retire une roue bleue : suis les pointillés pour voir ce qu’il commande.','Entre roues simples, les dents avancent toutes à la vitesse du moteur : ×1. La roue double, une petite et une moyenne sur le même axe, change cette vitesse. 🐢 veut ×½ ou moins, 🐇 veut ×2 ou plus.','Une roue à cliquet ne tourne que dans le sens de sa flèche. Dans l’autre sens, elle bloque toute la machine.','Leviers, roues doubles, cliquets, courroies : tout l’atelier est là !'];
  const FL=ENGLV.w.flatMap((w,i)=>w.map((g,j)=>({g,w:i,j}))),NL=FL.length,first=i=>ENGLV.w.slice(0,i).reduce((a,w)=>a+w.length,0)+1;
  // k : 'n' (niveau 1 à NL) ou 'd-AAAAMMJJ' ; P : roues posées {q (axe), s} ; M : toutes les roues avec leur état
  let k=1,L=null,W=5,H=6,P=[],V=[],M=[],hist=[],hints=0,over=false,won=0,turn=0,sel=-1,drag=null,jam=false,cw=300,ch=300,cell=50,ox=0,oy=0,trayY=0,SPR={},clock=0,spark=[],seen=0,flash=null,mel=[];
  const day=()=>{const d=new Date();return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()},dayK=()=>'d-'+day(),isDay=()=>typeof k==='string';
  const dayG=()=>{const d=new Date();const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5),A=ENGLV.day,B=ENGLV.day2;
    return day()<20270101?A[n%A.length]:n%2?B[(n>>1)%B.length]:A[(n>>1)%A.length]}; // depuis 2027 : un jour sur deux avec leviers, vitesses ou cliquets
  const stars=()=>{const s=store.get('bb.engStars',null);return Array.isArray(s)?s:[]},
    // les 8 premiers mondes se suivent ; chacun des mondes 9 à 12 (w ≥ 8) est ouvert dès le début
    curB=w=>{const s=stars(),e=w<8?first(8)-1:first(w+1)-1;let i=w<8?0:first(w)-1;while(i<e&&s[i])i++;return Math.min(e,i+1)},
    cur=()=>{const w=isDay()?0:FL[k-1].w,s=stars(),n=curB(w);if(!s[n-1])return n;const o=[0,8,9,10,11].find(x=>!s[curB(x)-1]);return o==null?n:curB(o)},open=n=>n<=curB(FL[n-1].w)+2||!!stars()[n-1];
  const left=s=>L[5][s]-P.filter(p=>p.s===s).length;

  /* ---------- mécanique ---------- */
  function legal(q,s,skip){if(L[4][q]!=='1')return false;const x=q%W,y=Math.floor(q/W),m=s?1:0;if(x<m||y<m||x>=W-m||y>=H-m)return false;
    for(const f of L[2])if(!apart(s,f[3],(x-f[1])**2+(y-f[2])**2))return false;for(const p of P)if(p!==skip&&!apart(s,p.s,(x-p.q%W)**2+(y-Math.floor(p.q/W))**2))return false;return true}
  // vitesses par parcours depuis les moteurs ; une contradiction de sens ou de vitesse bloque tout le groupe
  function solve(){const old=new Map(M.map(g=>[g.id,g.a]));M=L[2].map((f,i)=>({id:'f'+i,t:f[0],x:f[1],y:f[2],s:f[3],d:f[4],sp:f[5]||0,w:0,i,on:f[0]!==5})).concat(P.map(p=>({id:'p'+p.q+'.'+p.s,t:3,x:p.q%W,y:Math.floor(p.q/W),s:p.s,w:0,p,on:true})));
    levers().forEach((l,n)=>l[2].forEach(([i,m])=>{const g=M[i];g.lev=n;if(g.t===0){if(V[n])g.d=-g.d}else g.on=V[n]===m}));
    for(const g of M){g.b=0;g.jam=false;g.nb=[];g.a=old.get(g.id)||0;g.live=false}
    for(const a of M)for(const b of M)if(a!==b&&a.on&&b.on){const e=mesh(a.s,b.s,(a.x-b.x)**2+(a.y-b.y)**2);if(e)a.nb.push([b,-1,e]);else if(L[3].some(c=>c.includes(a.y*W+a.x)&&c.includes(b.y*W+b.x)&&a.t===3&&b.t===3))a.nb.push([b,1])}
    jam=false;for(const m of M)if(m.t===0&&!m.live){const G=[m];m.live=true;m.w=m.d;let bad=false;for(let i=0;i<G.length;i++){const a=G[i];for(const[b,k,e]of a.nb){const ta=e?TEETH[e[0]]:1,tb=e?TEETH[e[1]]:1,w=k*a.w*ta/tb;
          if(b.live){if(Math.abs(b.w-w)>1e-9)bad=true}else if(b.t===0&&Math.abs(b.d-w)>1e-9){bad=true;b.live=true;b.w=w;G.push(b)}else{b.live=true;b.w=w;G.push(b);if(k>0)b.b=a.b;else{const f=Math.atan2(b.y-a.y,b.x-a.x);b.b=f+Math.PI+(Math.PI-(a.b-f)*ta)/tb}}}}
        for(const g of G)if(g.t===6&&g.w*g.d<0)g.stop=bad=true; // cliquet pris à l'envers
        if(bad){jam=true;for(const g of G){g.jam=true;g.w=0}}}
    for(const g of M)if(g.t===1){const v=Math.abs(g.w)*TEETH[g.s]/8;g.slow=g.w!==0&&(g.sp===1&&v>.51||g.sp===2&&v<1.99);g.ok=!g.jam&&g.w!==0&&(!g.d||g.w*g.d>0)&&!g.slow}else if(g.t===2)g.up=g.w!==0||g.jam}
  const good=()=>!jam&&M.every(g=>g.t===1?g.ok:g.t===2?!g.up:true);
  function changed(){solve();const n=M.filter(g=>g.t===1&&g.ok).length;if(jam)snd('jam');else if(M.some(g=>g.up))snd('cat');else if(n>seen)snd('ok');else snd('put');seen=n;ui();if(good()&&!over)win()}

  /* ---------- partie ---------- */
  function start(n){k=n;L=isDay()?dayG():FL[n-1].g;[W,H]=L;P=[];V=levers().map(l=>l[1]);M=[];hist=[];hints=0;over=false;won=0;sel=-1;drag=null;spark=[];seen=0;flash=null;mel=[];turn=0;if(!isDay())store.set('bb.engLv',n);ov.hidden=true;solve();resize();ui();
    if(!isDay()&&n===first(FL[n-1].w)&&!stars()[n-1])tip(FL[n-1].w)}
  function tip(w){ov.innerHTML=`<div class="card bsum"><h2>${WN[w]}</h2><p>${WT[w]}</p><div class="brow"><button class="btn" id="eng-go">C’est parti</button></div></div>`;ov.hidden=false;$('#eng-go').onclick=()=>{ov.hidden=true}}
  const moved=()=>P.length>0||levers().some((l,i)=>V[i]!==l[1]);
  const snap=()=>{hist.push({P:P.map(p=>({q:p.q,s:p.s})),V:V.slice()});if(hist.length>100)hist.shift()};
  function put(q,s,from){if(over||!legal(q,s,from)||!from&&left(s)<1)return false;snap();P=P.filter(p=>p!==from).concat({q,s});if(left(s)<1&&sel===s)sel=-1;changed();return true}
  function take(p){if(over)return;snap();P=P.filter(x=>x!==p);changed()}
  function undo(){if(over||!hist.length)return;({P,V}=hist.pop());sel=-1;changed()}
  function flip(n){if(over)return;snap();V[n]=1-V[n];snd('lev');changed()}
  // aide : retire les roues qui ne sont pas dans la solution, puis en pose une bonne
  function help(){if(over)return;const S=L[7].map(([q,s])=>({q,s})),has=(A,p)=>A.some(x=>x.q===p.q&&x.s===p.s);snap();P=P.filter(p=>has(S,p));V=levers().map(l=>l[3]);const n=S.find(p=>!has(P,p));if(n){P=P.concat(n);flash={q:n.q,t:1.4}}hints++;changed()}
  const st=()=>Math.max(1,(P.length<=L[6]?3:P.length<=L[6]+1?2:1)-hints);
  function win(){over=true;won=0;sel=-1;drag=null;const n=k,s=st(),pn=P.length;ui();mel=[0,2,4,7,4,5,7].map((x,i)=>[i*.19,NOTE[(x+(isDay()?day():n))%8]]);
    let first=false;if(isDay()){const D=store.get('bb.engDay',{});first=!D[day()];D[day()]=Math.max(D[day()]||0,s);const ks=Object.keys(D).sort();while(ks.length>40)delete D[ks.shift()];store.set('bb.engDay',D);if(first&&window._duel)window._duel.report('engD',1,'inc')}
    else{const S=stars();for(let i=0;i<n;i++)S[i]=S[i]||0;S[n-1]=Math.max(S[n-1],s);store.set('bb.engStars',S);if(window._duel){window._duel.report('engL',S.filter(x=>x).length,'tot');window._duel.report('engS',S.reduce((a,b)=>a+b,0),'tot')}}
    setTimeout(()=>{if(active!=='eng'||!over||k!==n)return;const sub=pn+' roues'+(pn>L[6]?' · possible avec '+L[6]:'')+(hints?' · '+hints+(hints>1?' aides':' aide'):''),nx=typeof n==='number'&&n<NL;
      Celebrate.run(s===3?'fireworks':'confetti','⭐'.repeat(s),()=>Celebrate.ask(typeof n==='number'?'Machine '+n+' réparée !':'Machine du jour réparée !',sub,nx?'Machine suivante':'Menu','Recommencer',()=>nx?start(n+1):menu(),()=>start(n)))},2600)}
  function ui(){if(!L)return;$('#eng-lv').textContent=isDay()?'📅':k;$('#eng-n').textContent=P.length;$('#eng-goal').textContent='★★★ ≤ '+L[6];$('#eng-undo').disabled=!hist.length||over;$('#eng-help').disabled=over;$('#eng-re').disabled=!moved()||over;
    const T=M.filter(g=>g.t===1);msgEl.textContent=over?'🎵 La machine tourne !':jam?M.some(g=>g.stop)?'⚠️ Un cliquet bloque : mauvais sens':'⚠️ Ça coince : des roues se contredisent':M.some(g=>g.up)?'🙀 Un chat est réveillé !':T.some(g=>g.slow&&!(g.d&&g.w*g.d<0))?T.some(g=>g.slow&&g.sp===1)?'🐢 Trop vite pour la tortue':'🐇 Trop lent pour le lapin':T.some(g=>g.w&&!g.ok)?'🔄 Un automate tourne à l’envers':T.filter(g=>g.ok).length+' / '+T.length+' en marche'}
  function menu(){const S=stars(),D=store.get('bb.engDay',{}),c=cur();ov.innerHTML=`<div class="card bsum jmenu"><h2>Engrenages</h2><p>Mets les automates en marche sans réveiller les chats.</p>
      <div class="qcol"><button class="btn" id="eng-day"><span>📅 Machine du jour</span>${D[day()]?' '+'★'.repeat(D[day()]):''}</button></div><p class="tdet">${S.filter(x=>x).length} / ${NL} · ⭐ ${S.reduce((a,b)=>a+(b||0),0)}</p>${S.slice(first(8)-1).some(x=>x)?'':'<div class="qcol"><button class="btn alt" id="eng-new">🆕 Leviers, vitesses et cliquets</button></div>'}
      ${ENGLV.w.map((w,i)=>`<p class="tdet ewn" data-w="${i}">${WN[i]}</p><div class="jgrid">${w.map((_,j)=>{const n=first(i)+j,o=open(n);return`<button class="jl${S[n-1]?' ok':''}${n===c?' cur':''}" data-n="${n}"${o?'':' disabled'}><b>${n}</b><i>${o?S[n-1]?'★'.repeat(S[n-1]):'·':'🔒'}</i></button>`}).join('')}</div>`).join('')}
      <div class="brow"><button class="btn" id="eng-close">Fermer</button></div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>start(+b.dataset.n));$('#eng-day').onclick=()=>start(dayK());const nw=$('#eng-new');if(nw)nw.onclick=()=>{ov.querySelector('.card').scrollTop=ov.querySelector('[data-w="8"]').offsetTop-8};$('#eng-close').onclick=()=>{if(over)start(cur());else ov.hidden=true};
    const e=ov.querySelector('.cur');if(e&&c>18){const cd=ov.querySelector('.card');cd.scrollTop=e.offsetTop-cd.clientHeight/2}}
  $('#eng-menu').onclick=menu;$('#eng-undo').onclick=undo;$('#eng-re').onclick=()=>{if(moved()&&!over){snap();P=[];V=levers().map(l=>l[1]);changed()}};
  $('#eng-help').onclick=()=>Celebrate.ask('Une aide ?',levers().length?'Les leviers sont bien réglés, les roues mal placées sont retirées et une bonne est posée. Cela coûte une étoile.':'Les roues mal placées sont retirées et une bonne est posée. Cela coûte une étoile.','Oui','Annuler',help,null);

  /* ---------- saisie : glisser une roue depuis la réserve, ou la choisir puis toucher un axe ; toucher une roue posée la retire ---------- */
  const X=x=>ox+(x+.5)*cell,Y=y=>oy+(y+.5)*cell,nT=()=>L[5].length,gapT=()=>Math.min(112,(cw-8)/nT()),tx=s=>cw/2+(s-(nT()-1)/2)*gapT(),TR=[15,21,28,21];
  const pt=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  function near(x,y,s,skip,max){let r=-1,d=max*cell;for(let q=0;q<W*H;q++)if(legal(q,s,skip)){const h=Math.hypot(x-X(q%W),y-Y(Math.floor(q/W)));if(h<d){d=h;r=q}}return r}
  const hit=(x,y)=>{let r=null,d=1e9;for(const p of P){const h=Math.hypot(x-X(p.q%W),y-Y(Math.floor(p.q/W)))/RAD[p.s];if(h<cell*1.05&&h<d){d=h;r=p}}return r};
  const lift=()=>drag.touch?cell*.95:0; // la roue flotte au-dessus du doigt
  cv.addEventListener('pointerdown',e=>{if(over||drag||Celebrate.active())return;const[x,y]=pt(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}const B={x,y,x0:x,y0:y,on:false,touch:e.pointerType==='touch',id:e.pointerId};
    if(y>trayY){for(let s=0;s<nT();s++)if(Math.abs(x-tx(s))<Math.min(50,gapT()/2)&&left(s)>0)drag=Object.assign(B,{s,from:null});return}
    for(let n=0;n<levers().length;n++){const f=L[2][levers()[n][0]];if(Math.hypot(x-X(f[1]),y-Y(f[2]))<cell*.6){flip(n);return}}
    if(sel>=0){const q=near(x,y,sel,null,.42);if(q>=0){put(q,sel);return}} // axe libre sous le bord d'une roue double
    const p=hit(x,y);if(sel>=0&&!p){const q=near(x,y,sel,null,.62);if(q>=0)put(q,sel);else{snd('no')}return}
    if(p)drag=Object.assign(B,{s:p.s,from:p})});
  cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const[x,y]=pt(e);drag.x=x;drag.y=y;if(!drag.on&&Math.hypot(x-drag.x0,y-drag.y0)>9){drag.on=true;sel=-1;if(drag.from){const f=drag.from;P=P.filter(p=>p!==f);solve();ui()}}});
  cv.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;if(d.on){const q=near(d.x,d.y-lift(),d.s,null,.8);drag=null;if(d.from)P=P.concat(d.from);
      if(q>=0){if(d.from&&q===d.from.q){solve();ui()}else put(q,d.s,d.from)}else if(d.from){take(d.from)}else snd('no')}
    else{drag=null;if(d.from)take(d.from);else{sel=sel===d.s?-1:d.s;snd('put')}}});
  cv.addEventListener('pointercancel',()=>{if(!drag)return;const d=drag;drag=null;if(d.on&&d.from){P=P.concat(d.from);solve();ui()}});

  /* ---------- dessin ---------- */
  function mix(h,t,q){const a=[1,3,5].map(i=>parseInt(h.substr(i,2),16));return'rgb('+a.map(v=>Math.round(v+(t-v)*q)).join(',')+')'}
  // roue dessinée une fois par taille et couleur, puis tournée
  function sprite(s,c,r){const key=s+c+r.toFixed(1);if(SPR[key])return SPR[key];const dp=DPR(),R=r+r/RAD[s]*.09+2,o=document.createElement('canvas');o.width=o.height=Math.ceil(R*2*dp);const g=o.getContext('2d');g.scale(dp,dp);g.translate(R,R);
    const n=TEETH[s],u=r/RAD[s],ro=r+u*.075,ri=r-u*.085;g.beginPath();for(let i=0;i<n;i++){const a=i*2*Math.PI/n,h=Math.PI/n;for(const[f,q]of[[-.62,ri],[-.34,ro],[.34,ro],[.62,ri]])g.lineTo(Math.cos(a+f*h)*q,Math.sin(a+f*h)*q)}g.closePath();
    const G=g.createRadialGradient(-r*.3,-r*.35,r*.1,0,0,r*1.1);G.addColorStop(0,mix(c,255,.4));G.addColorStop(.6,c);G.addColorStop(1,mix(c,0,.28));g.fillStyle=G;g.fill();g.strokeStyle=mix(c,0,.55);g.lineWidth=Math.max(1,u*.03);g.stroke();
    if(s){const m=s===1?5:6,a0=r*.3,a1=r*.76;g.fillStyle='rgba(10,14,34,.5)';for(let i=0;i<m;i++){const a=i*2*Math.PI/m,h=Math.PI/m*.62;g.beginPath();g.arc(0,0,a1,a-h,a+h);g.arc(0,0,a0,a+h*.55,a-h*.55,true);g.closePath();g.fill()}}
    else{g.fillStyle='rgba(10,14,34,.35)';for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.beginPath();g.arc(Math.cos(a)*r*.56,Math.sin(a)*r*.56,r*.13,0,7);g.fill()}}
    g.beginPath();g.arc(0,0,Math.min(r*.24,u*.17),0,7);g.fillStyle=mix(c,0,.45);g.fill();return SPR[key]={o,R}}
  function wheel(x,y,s,c,a,r,al){const p=sprite(s,c,r||RAD[s]*cell);ctx.save();if(al!=null)ctx.globalAlpha=al;ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(p.o,-p.R,-p.R,p.R*2,p.R*2);ctx.restore()}
  // roue double : la moyenne derrière, la petite devant
  const small='#8fe3d6';function gear(x,y,s,c,a,r,al){if(s!==3){wheel(x,y,s,c,a,r,al);return}const R=r||RAD[1]*cell;wheel(x,y,1,c,a,R,al);wheel(x,y,0,small,a,R*.522,al)}
  function lever(n){const l=levers()[n],f=L[2][l[0]],x=X(f[1]),y=Y(f[2]),z=cell,c=LC[n],e=V[n]?1:-1;rr(x-z*.4,y-z*.34,z*.8,z*.72,z*.14);ctx.fillStyle='#2b3566';ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();rr(x-z*.24,y+z*.1,z*.48,z*.13,z*.06);ctx.fillStyle='#0c1230';ctx.fill();
    ctx.strokeStyle='#dfe5ff';ctx.lineCap='round';ctx.lineWidth=z*.09;ctx.beginPath();ctx.moveTo(x,y+z*.16);ctx.lineTo(x+e*z*.21,y-z*.2);ctx.stroke();ctx.beginPath();ctx.arc(x+e*z*.21,y-z*.2,z*.13,0,7);ctx.fillStyle=c;ctx.fill()}
  const VT=v=>({.25:'×¼',.33:'×⅓',.5:'×½',.67:'×⅔'})[Math.round(v*100)/100]||'×'+String(Math.round(v*10)/10).replace('.',',');
  function arrow(x,y,r,d,c){ctx.save();ctx.translate(x,y);ctx.scale(d,1);ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=Math.max(2.4,cell*.07);ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,r,-2.5,-.75);ctx.stroke();const a=-.62,q=cell*.13;ctx.translate(Math.cos(a)*r,Math.sin(a)*r);ctx.rotate(a+Math.PI/2);ctx.beginPath();ctx.moveTo(q*1.2,0);ctx.lineTo(-q*.7,-q);ctx.lineTo(-q*.7,q);ctx.closePath();ctx.fill();ctx.restore()}
  function emoji(t,x,y,z,r){ctx.save();ctx.translate(x,y);ctx.rotate(r||0);ctx.font=Math.round(z)+'px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(t,0,z*.06);ctx.restore()}
  function belt(c){const[a,b]=c,x1=X(a%W),y1=Y(Math.floor(a/W)),x2=X(b%W),y2=Y(Math.floor(b/W)),r=cell*.2,f=Math.atan2(y2-y1,x2-x1),n=[-Math.sin(f)*r,Math.cos(f)*r],g=M.find(g=>g.t===3&&(g.y*W+g.x===a||g.y*W+g.x===b)&&g.w);
    ctx.strokeStyle='#ff9f6b';ctx.lineWidth=Math.max(2.5,cell*.075);ctx.setLineDash([cell*.16,cell*.09]);ctx.lineDashOffset=g?-turn*g.w*r:0;ctx.beginPath();ctx.moveTo(x1-n[0],y1-n[1]);ctx.lineTo(x2-n[0],y2-n[1]);ctx.arc(x2,y2,r,f-Math.PI/2,f+Math.PI/2);ctx.lineTo(x1+n[0],y1+n[1]);ctx.arc(x1,y1,r,f+Math.PI/2,f+Math.PI*1.5);ctx.stroke();ctx.setLineDash([]);
    for(const[x,y]of[[x1,y1],[x2,y2]]){ctx.beginPath();ctx.arc(x,y,r*.6,0,7);ctx.fillStyle='#ff9f6b';ctx.fill();ctx.beginPath();ctx.arc(x,y,r*.28,0,7);ctx.fillStyle='#3a1c10';ctx.fill()}}
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
  function frame(dt){clock+=dt;if(!L)return;const sp=over?Math.min(3.4,1.5+won):1.5;turn+=dt*sp;if(over)won+=dt;
    for(const g of M)if(g.w){const a=g.b+g.w*turn;if(g.t===1&&g.ok&&!over){const v=Math.floor(Math.abs(g.w*turn)/(Math.PI*2));if(g.v!=null&&v>g.v)note(NOTE[(g.i*2+g.s)%8],.03);g.v=v}g.a=a}
    while(mel.length&&won>=mel[0][0])note(mel.shift()[1],.07);
    if(flash&&(flash.t-=dt)<=0)flash=null;
    const dp=DPR();ctx.setTransform(dp,0,0,dp,0,0);ctx.clearRect(0,0,cw,ch);rr(ox-4,oy-4,W*cell+8,H*cell+8,14);ctx.fillStyle='#1b2349';ctx.fill();
    const ds=drag&&drag.on?drag.s:sel;let gq=-1;if(drag&&drag.on)gq=near(drag.x,drag.y-lift(),drag.s,null,.8);
    for(let q=0;q<W*H;q++)if(L[4][q]==='1'){const x=X(q%W),y=Y(Math.floor(q/W));ctx.beginPath();ctx.arc(x,y,cell*.1,0,7);ctx.fillStyle='#0c1230';ctx.fill();ctx.beginPath();ctx.arc(x,y,cell*.06,0,7);ctx.fillStyle='#6d7bb4';ctx.fill();}
    levers().forEach((l,n)=>{const f=L[2][l[0]];ctx.strokeStyle=LC[n];ctx.globalAlpha=.55;ctx.lineWidth=2.5;ctx.setLineDash([2,6]);ctx.lineCap='round';for(const[i]of l[2]){ctx.beginPath();ctx.moveTo(X(f[1]),Y(f[2]));ctx.lineTo(X(L[2][i][1]),Y(L[2][i][2]));ctx.stroke()}ctx.setLineDash([]);ctx.globalAlpha=1});
    for(const g of M)if(g.s===3)wheel(X(g.x)+(g.jam?Math.sin(clock*60+g.x)*cell*.025:0),Y(g.y),1,COL[3],g.a);
    const O=M.filter(g=>g.t!==5).sort((a,b)=>(a.s===3)-(b.s===3)||b.s-a.s),speed=L[2].some(f=>f[5]);
    for(const g of O){const j=g.jam?Math.sin(clock*60+g.x*3+g.y)*cell*.025:0,x=X(g.x)+j,y=Y(g.y),c=g.t===0?'#e5484d':g.t===1?(g.ok?'#3fae63':g.w||g.jam?'#b4475a':'#5d6aa6'):g.t===2?(g.up?'#c0428a':'#7a5bb8'):g.t===4?'#7f8fce':g.t===6?'#a9794f':COL[g.s];
      if(!g.on){wheel(x,y,g.s,c,g.a,RAD[g.s]*cell*.78,.3)}else if(g.s===3)wheel(x,y,0,small,g.a);else wheel(x,y,g.s,c,g.a);
      if(g.lev!=null){ctx.beginPath();ctx.arc(x,y,RAD[g.s]*cell*(g.on?.78:.6),0,7);ctx.strokeStyle=LC[g.lev];ctx.globalAlpha=g.on?.95:.5;ctx.lineWidth=2.5;ctx.setLineDash(g.on?[]:[4,4]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
      if(g.jam){ctx.beginPath();ctx.arc(x,y,RAD[g.s]*cell*.98,0,7);ctx.strokeStyle='rgba(255,70,80,'+(.45+.3*Math.sin(clock*9))+')';ctx.lineWidth=3;ctx.stroke()}
      if(flash&&g.p&&g.p.q===flash.q){ctx.beginPath();ctx.arc(x,y,RAD[g.s]*cell*1.05,0,7);ctx.strokeStyle='rgba(79,214,122,'+Math.min(1,flash.t)+')';ctx.lineWidth=4;ctx.stroke()}}
    for(const c of L[3])belt(c);
    // axes cachés par une roue double, et axes possibles pour la roue choisie
    for(const g of M)if(g.s===3)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=g.x+a,v=g.y+b,q=v*W+u;if(u>=0&&v>=0&&u<W&&v<H&&L[4][q]==='1'&&!P.some(p=>p.q===q)){ctx.beginPath();ctx.arc(X(u),Y(v),cell*.06,0,7);ctx.fillStyle='#d6def8';ctx.fill()}}
    if(ds>=0&&!over)for(let q=0;q<W*H;q++)if(legal(q,ds,null)){ctx.beginPath();ctx.arc(X(q%W),Y(Math.floor(q/W)),cell*(.17+.02*Math.sin(clock*5)),0,7);ctx.strokeStyle='rgba(255,197,77,.75)';ctx.lineWidth=2;ctx.stroke()}
    // points de contact entre roues entraînées
    for(const a of M)if(a.w)for(const[b,q,e]of a.nb)if(q<0&&(b.x>a.x||b.x===a.x&&b.y>a.y)){const f=RAD[e[0]]/(RAD[e[0]]+RAD[e[1]]);ctx.beginPath();ctx.arc(X(a.x+(b.x-a.x)*f),Y(a.y+(b.y-a.y)*f),cell*.05,0,7);ctx.fillStyle='rgba(255,240,170,.85)';ctx.fill()}
    for(const g of M){const x=X(g.x),y=Y(g.y);if(g.t===0){emoji('⚡',x,y,cell*.42);arrow(x,y,cell*.62,g.d,'#ff9da0')}
      else if(g.t===1){const z=cell*(g.s?.8:.56),b=g.ok?Math.sin(clock*(over?11:7)+g.i)*.22:0;emoji(g.w&&!g.ok?'😵':g.sp?g.sp===1?'🐢':'🐇':AUTO[(g.i+(isDay()?day():k))%8],x,y-(g.ok?Math.abs(Math.sin(clock*(over?8:5)+g.i))*cell*.1:0),z,b);if(g.d)arrow(x,y,RAD[g.s]*cell+cell*.12,g.d,g.ok?'#7dffa5':g.w?'#ff7a86':'#eef2ff')}
      else if(g.t===6){const e=g.jam&&g.stop;arrow(x,y,RAD[g.s]*cell*.62,g.d,e?'#ff7a86':'#ffe9c9');ctx.save();ctx.translate(x,y-RAD[g.s]*cell*1.02);ctx.scale(g.d,1);ctx.beginPath();ctx.moveTo(-cell*.2,-cell*.14);ctx.lineTo(cell*.13,cell*.05);ctx.lineTo(cell*.02,-cell*.17);ctx.closePath();ctx.fillStyle=e?'#ff5a68':'#ffd27a';ctx.fill();ctx.restore()}
      else if(g.t===2){emoji(g.up?'🙀':'😺',x,y,cell*(g.s?.8:.56));if(!g.up){const q=clock*.7%1;ctx.globalAlpha=1-q;ctx.font='700 '+Math.round(cell*.26)+'px Fredoka, sans-serif';ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText('z',x+cell*(.2+q*.15),y-cell*(.25+q*.3));ctx.globalAlpha=1}}}
    if(speed)for(const g of M)if(g.w&&g.s!==3&&g.on){const v=Math.abs(g.w)*TEETH[g.s]/8;if(g.t!==1&&Math.abs(v-1)<.02||g.t===1&&!g.sp&&Math.abs(v-1)<.02)continue;const x=X(g.x)+RAD[g.s]*cell*.55,y=Y(g.y)+RAD[g.s]*cell*.6,t=VT(v);ctx.font='700 '+Math.round(cell*.27)+'px Fredoka, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+cell*.16;rr(x-w/2,y-cell*.17,w,cell*.34,cell*.12);ctx.fillStyle=g.t===1&&g.sp?g.slow?'#b4304a':'#1f7a48':'#0c1230';ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,x,y+1)}
    levers().forEach((l,n)=>lever(n));
    if(over&&Math.random()<dt*9){const T=M.filter(g=>g.t===1),g=T[rnd(T.length)];spark.push({x:X(g.x),y:Y(g.y)-cell*.3,t:1.2,e:'🎵🎶✨'.match(/./gu)[rnd(3)],v:(Math.random()-.5)*40})}
    spark=spark.filter(s=>(s.t-=dt)>0);for(const s of spark){s.y-=48*dt;s.x+=s.v*dt;ctx.globalAlpha=Math.min(1,s.t);emoji(s.e,s.x,s.y,cell*.4);ctx.globalAlpha=1}
    // réserve
    rr(4,trayY,cw-8,ch-trayY-2,14);ctx.fillStyle='#10173a';ctx.fill();
    const four=nT()>3,tw=four?gapT()-6:100,tr=s=>TR[s]*(four?.78:1);for(let s=0;s<nT();s++){const n=left(s)-(drag&&drag.on&&!drag.from&&drag.s===s?1:0)-(drag&&drag.on&&drag.from&&drag.s===s?1:0),x=tx(s)-(four?11:12),y=(trayY+ch-2)/2;if(sel===s){rr(tx(s)-tw/2,trayY+4,tw,ch-trayY-10,12);ctx.fillStyle='rgba(255,197,77,.22)';ctx.fill();ctx.strokeStyle='#ffc54d';ctx.lineWidth=2;ctx.stroke()}
      gear(x,y,s,COL[s],n>0?clock*.25*(s%2?-1:1):0,tr(s),n>0?1:.25);ctx.font='700 17px Fredoka, sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=n>0?'#eef2ff':'#5a659a';ctx.fillText('×'+n,x+tr(s)+(four?5:7),y+1)}
    if(drag&&drag.on){const x=drag.x,y=drag.y-lift();if(gq>=0){const a=X(gq%W),b=Y(Math.floor(gq/W));gear(a,b,drag.s,COL[drag.s],0,null,.5);ctx.beginPath();ctx.arc(a,b,RAD[drag.s]*cell,0,7);ctx.strokeStyle='#7dffa5';ctx.lineWidth=2.5;ctx.stroke()}gear(x,y,drag.s,COL[drag.s],0,null,gq>=0?.55:.85)}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!L)return;cw=w;ch=h;const t=Math.max(66,Math.min(76,h*.16));trayY=h-t;cell=Math.min((w-10)/W,(trayY-16)/H,74);ox=(w-W*cell)/2;oy=(trayY-H*cell)/2;SPR={};cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*DPR());cv.height=Math.round(h*DPR())}
  new ResizeObserver(resize).observe(stage);

  let AC=null;
  const ac=()=>{if(store.get('bb.mute',false))return null;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}};
  function tone(f,type,v,d,f2){const A=ac();if(!A)return;try{const t=A.currentTime,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(A.destination);o.start(t);o.stop(t+d+.03)}catch(e){}}
  const note=(f,v)=>{tone(f,'sine',v,.9);tone(f*3,'sine',v*.25,.35)}; // boîte à musique
  function snd(n){if(n==='put')tone(300,'triangle',.07,.07,190);else if(n==='ok')note(784,.07);else if(n==='lev')tone(230,'square',.03,.06,330);else if(n==='jam')tone(140,'sawtooth',.05,.28,70);else if(n==='cat')tone(520,'triangle',.07,.35,880);else tone(170,'square',.025,.08)}

  {const n=store.get('bb.engLv',1);start(n>=1&&n<=NL&&open(n)?n:cur())}ov.hidden=true;
  return{frame,resize,_solve:(g,p,v)=>{const o=[L,W,H,P,M,jam,V];L=g;[W,H]=g;P=[];M=[];V=v||levers().map(l=>l[3]);let ok=true;for(const[q,s]of p){if(!legal(q,s,null)||left(s)<1)ok=false;P.push({q,s})}solve();ok=ok&&good();[L,W,H,P,M,jam,V]=o;return ok},
    save(){return over||!moved()?null:{k,p:P.map(p=>[p.q,p.s]),h:hints,v:V}},
    load(o){if(!o||!Array.isArray(o.p)||(typeof o.k==='string'?o.k!==dayK():!(o.k>=1&&o.k<=NL)))return;start(o.k);ov.hidden=true;if(Array.isArray(o.v)&&o.v.length===V.length)V=o.v.map(x=>x?1:0);for(const[q,s]of o.p)if(legal(q,s,null)&&left(s)>0)P.push({q,s});hints=o.h||0;solve();seen=M.filter(g=>g.t===1&&g.ok).length;ui()},
    pause(){if(drag&&drag.on&&drag.from)P=P.concat(drag.from);drag=null},resume(){solve()},
    dayDone:()=>!!store.get('bb.engDay',{})[day()],goDay(){if(over||k!==dayK())start(dayK())},
    enter(){if(over||isDay()&&k!==dayK())start(cur());else if(k===1&&!P.length&&!stars()[0])tip(0)},
    sub:()=>{const S=stars(),n=S.filter(x=>x).length;return n?n+' / '+NL+' · ⭐ '+S.reduce((a,b)=>a+(b||0),0):'L’atelier des automates'}}
})();
