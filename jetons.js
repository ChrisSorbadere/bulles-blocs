/* ================= JETONS (jetons de couleur à trier sur des supports en bois · niveaux dans jetons-lv.js) ================= */
const Tokens=(()=>{
  const cv=$('#jet-cv'),ctx=cv.getContext('2d'),stage=$('#jet-stage'),ov=$('#jet-ov'),msgEl=$('#jet-msg');
  const COL=['#f4c91c','#2fa84a','#2f7fe0','#e5383b','#f58220','#8e4fd1','#f277b0','#27c2c4'];
  const RN={lib:'Libre',cla:'Couleurs'};
  const RX={lib:'Pose un jeton sur n’importe quel support qui a de la place.',cla:'Un jeton se pose seulement sur la même couleur ou sur un support vide.'};
  const NL=JETLV.lib.length;
  let mode='lib',lv=1,pegs=[],cap=5,par=0,nC=0,moves=0,hist=[],extra=false,over=false,sel=-1,anim=null,drag=null,shake=null,note='',noteT=0,spark=[];
  let W=300,H=300,cols=4,rows=1,cw=70,rh=200,rx=28,ry=9,th=14,SPR={};
  const stars=()=>{const s=store.get('bb.jetStars',null);return s&&s.lib&&s.cla?s:{lib:[],cla:[]}};
  const lim=()=>[Math.ceil(par*1.15),Math.ceil(par*1.5)];
  const starsFor=m=>extra?1:m<=lim()[0]?3:m<=lim()[1]?2:1;
  const done=m=>stars()[m].filter(x=>x).length;
  const cur=m=>{const s=stars()[m];let i=0;while(i<NL&&s[i])i++;return Math.min(NL,i+1)}; // premier niveau non réussi
  const open=(m,n)=>n<=cur(m)+1;

  function start(m,n){finishAnim();mode=m;lv=Math.max(1,Math.min(NL,n));const[c,p,k]=JETLV[mode][lv-1].split('|');cap=+c;par=+k;
    pegs=p.split(',').map(x=>[...x].map(y=>y.charCodeAt(0)-97));nC=new Set(pegs.flat()).size;
    moves=0;hist=[];extra=false;over=false;sel=-1;anim=null;drag=null;note='';noteT=0;spark=[];store.set('bb.jetSel',{mode,n:lv});ov.hidden=true;resize();ui()}
  const top=p=>pegs[p][pegs[p].length-1];
  const can=(a,b)=>a!==b&&pegs[a].length>0&&pegs[b].length<cap&&(mode==='lib'||!pegs[b].length||top(b)===top(a));
  const full=p=>pegs[p].length>0&&pegs[p].every(c=>c===pegs[p][0])&&pegs.every((q,i)=>i===p||!q.includes(pegs[p][0]));
  const solved=()=>pegs.every((p,i)=>!p.length||full(i));
  const stuck=()=>!pegs.some((p,a)=>pegs.some((q,b)=>can(a,b)));
  function finishAnim(){if(anim){const a=anim;anim=null;landed(a)}}
  function landed(a){snd(1);if(over||a.undo)return;
    if(full(a.b)){const[x,y]=pos(a.b,pegs[a.b].length-1);for(let i=0;i<14;i++)spark.push({x,y,vx:(Math.random()-.5)*170,vy:-60-Math.random()*130,t:.7,c:COL[pegs[a.b][0]]});snd(2)}
    if(solved()){win();return}
    if(stuck())tell('Plus de coup possible : ↶ ou ➕',6)}
  function move(a,b,from){finishAnim();if(over||!can(a,b))return false;const c=pegs[a].pop();const A=from||hover(a);pegs[b].push(c);hist.push([a,b]);moves++;sel=-1;
    anim={c,a,b,x0:A[0],y0:A[1],t:0};ui();return true}
  function undo(){finishAnim();if(over||!hist.length)return;const[a,b]=hist.pop();const h=hover(b),c=pegs[b].pop();pegs[a].push(c);moves--;sel=-1;anim={c,a:b,b:a,x0:h[0],y0:h[1],t:0,undo:true};noteT=0;ui()}
  function addPeg(){if(over||extra)return;finishAnim();Celebrate.ask('Ajouter un support ?','Un support vide en plus pour ce niveau, mais une seule étoile au maximum.','Ajouter','Annuler',()=>{extra=true;pegs.push([]);noteT=0;resize();ui()},null)}
  function restart(){if(!moves&&!extra)return;start(mode,lv)}
  function win(){over=true;sel=-1;const st=starsFor(moves),S=stars(),old=S[mode][lv-1]||0;S[mode][lv-1]=Math.max(old,st);for(let i=0;i<NL;i++)S[mode][i]=S[mode][i]||0;store.set('bb.jetStars',S);
    const B=store.get('bb.jetBest',{}),k=mode+lv,rec=!B[k]||moves<B[k];if(rec){B[k]=moves;store.set('bb.jetBest',B)}
    if(window._duel){const all=S.lib.concat(S.cla);window._duel.report('jetL',all.filter(x=>x).length,'tot');window._duel.report('jetS',all.reduce((a,b)=>a+b,0),'tot')}
    ui();const last=lv>=NL,m=moves,b=B[k];
    Celebrate.run(st===3?'fireworks':'confetti','⭐'.repeat(st),()=>Celebrate.ask('Niveau '+lv+' réussi !',m+' coups · record '+b+(st<3?' · 3 étoiles en '+lim()[0]+' coups':''),last?'Niveaux':'Niveau suivant','Recommencer',()=>last?menu():start(mode,lv+1),()=>start(mode,lv)))}
  function tell(t,s){note=t;noteT=s||2;ui()}
  function ui(){const B=store.get('bb.jetBest',{})[mode+lv];
    $('#jet-lv').textContent=lv;$('#jet-mv').textContent=moves;$('#jet-goal').textContent='★★★ ≤ '+lim()[0];
    msgEl.textContent=noteT>0?note:RN[mode]+(B?' · record '+B+' coups':'');
    $('#jet-undo').disabled=!hist.length||over;$('#jet-add').disabled=extra||over;$('#jet-re').disabled=!moves&&!extra}

  /* ---------- menu des niveaux ---------- */
  function menu(m){m=m||mode;const S=stars()[m],c=cur(m);
    ov.innerHTML=`<div class="card bsum jmenu"><h2>Jetons</h2><p>Range les jetons : une seule couleur par support, un jeton à la fois.</p>
      <div class="jtabs">${Object.keys(RN).map(k=>`<button class="btn${k===m?'':' alt'}" data-m="${k}">${RN[k]}</button>`).join('')}</div><p><small>${RX[m]}</small></p>
      <p class="tdet">${done(m)} / ${NL} · ⭐ ${S.reduce((a,b)=>a+b,0)}</p>
      <div class="jgrid">${[...Array(NL)].map((_,i)=>{const n=i+1,o=open(m,n);return`<button class="jl${S[i]?' ok':''}${n===c?' cur':''}" data-n="${n}"${o?'':' disabled'}><b>${n}</b><i>${o?S[i]?'★'.repeat(S[i]):'·':'🔒'}</i></button>`}).join('')}</div>
      <div class="brow"><button class="btn" id="jet-close">Fermer</button></div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>menu(b.dataset.m));
    ov.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>start(m,+b.dataset.n));
    $('#jet-close').onclick=()=>{if(m!==mode)start(m,c);else ov.hidden=true};
    const k=ov.querySelector('.cur');if(k&&c>12){const cd=ov.querySelector('.card');cd.scrollTop=k.offsetTop-cd.clientHeight/2}}

  /* ---------- géométrie ---------- */
  const rowOf=p=>Math.floor(p/cols);
  function base(p){const r=rowOf(p),n=Math.min(cols,pegs.length-r*cols);return[W/2+(p%cols-(n-1)/2)*cw,(H-rows*rh)/2+(r+1)*rh-ry*1.5-12]} // centre de la face supérieure du socle
  const pos=(p,i)=>{const[x,y]=base(p);return[x,y-(i+1)*th]}; // centre de la face supérieure du jeton i
  const hover=p=>{const[x,y]=base(p);return[x,y-cap*th-th*1.7]};
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;W=w;H=h;const n=pegs.length||4;
    rows=n<=4||n===5&&w>h?1:2;cols=Math.ceil(n/rows);cw=Math.min(w/cols,120);rx=cw*.43;ry=rx*.34;
    rh=Math.min(h/rows,1e4);th=Math.min((rh-ry*3-16)/(cap+2.4),rx*.62);rh=Math.min(rh,th*(cap+2.4)+ry*3+34);
    cv.style.width=W+'px';cv.style.height=H+'px';cv.width=Math.round(W*DPR());cv.height=Math.round(H*DPR());SPR={}}
  new ResizeObserver(resize).observe(stage);

  /* ---------- saisie : toucher un support puis un autre, ou glisser ---------- */
  function hit(x,y){let best=-1,d=1e9;for(let p=0;p<pegs.length;p++){const[bx,by]=base(p);if(Math.abs(x-bx)>cw/2||y>by+ry*2+14||y<by-rh+ry)continue;const q=Math.abs(x-bx);if(q<d){d=q;best=p}}return best}
  const pt=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  function refuse(b){shake={p:b,t:.35};snd(3);tell(pegs[b].length>=cap?'Ce support est plein':'Il faut la même couleur ou un support vide')}
  cv.addEventListener('pointerdown',e=>{if(over||Celebrate.active())return;const[x,y]=pt(e),p=hit(x,y);if(p<0){sel=-1;return}finishAnim();if(over)return;
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    if(sel>=0&&p!==sel){if(move(sel,p))return;if(mode==='lib'||!pegs[p].length){refuse(p);return}sel=p;snd(0);drag={p,x0:x,y0:y,x,y,on:false,fresh:true};return} // règle Couleurs : toucher un autre support change la sélection
    const fresh=sel<0;if(!pegs[p].length)return;if(fresh)snd(0);sel=p;drag={p,x0:x,y0:y,x,y,on:false,fresh}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const[x,y]=pt(e);drag.x=x;drag.y=y;if(!drag.on&&Math.hypot(x-drag.x0,y-drag.y0)>14)drag.on=true});
  cv.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;
    if(d.on){const b=hit(d.x,d.y);if(b>=0&&b!==d.p){if(!move(d.p,b,[d.x,d.y-th])){refuse(b);sel=-1}}else sel=-1}
    else if(!d.fresh)sel=-1});
  cv.addEventListener('pointercancel',()=>{drag=null;sel=-1});

  /* ---------- dessin ---------- */
  function mix(h,t,k){const a=[1,3,5].map(i=>parseInt(h.substr(i,2),16));return'rgb('+a.map(v=>Math.round(v+(t-v)*k)).join(',')+')'}
  function ell(g,x,y,a,b){g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2)}
  // un jeton : cylindre de bois peint, percé, dessiné une fois par couleur puis recopié
  function sprite(c){if(SPR[c])return SPR[c];const k=DPR(),w=rx*2+4,h=th+ry*2+4,o=document.createElement('canvas');o.width=Math.ceil(w*k);o.height=Math.ceil(h*k);const g=o.getContext('2d');g.scale(k,k);
    const x=w/2,y=ry+2,K=COL[c],e=th*.97;
    const sg=g.createLinearGradient(x-rx,0,x+rx,0);sg.addColorStop(0,mix(K,0,.34));sg.addColorStop(.28,mix(K,255,.12));sg.addColorStop(.6,mix(K,0,.1));sg.addColorStop(1,mix(K,0,.45));
    g.beginPath();g.moveTo(x-rx,y);g.lineTo(x-rx,y+e);g.ellipse(x,y+e,rx,ry,0,Math.PI,0,true);g.lineTo(x+rx,y);g.closePath();g.fillStyle=sg;g.fill();g.save();g.clip();
    g.strokeStyle='rgba(0,0,0,.09)';g.lineWidth=1;for(let i=0;i<9;i++){const q=x-rx+rx*2*((i*.618+c*.13)%1);g.beginPath();g.moveTo(q,y);g.lineTo(q+1.5,y+e+ry);g.stroke()}g.restore();
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();g.ellipse(x,y+e,rx-.5,ry,0,0,Math.PI);g.stroke();
    const tg=g.createLinearGradient(x-rx,y-ry,x+rx,y+ry);tg.addColorStop(0,mix(K,255,.34));tg.addColorStop(1,mix(K,255,.04));ell(g,x,y,rx,ry);g.fillStyle=tg;g.fill();g.save();g.clip();
    g.strokeStyle='rgba(0,0,0,.08)';for(let i=1;i<6;i++){ell(g,x-rx*.5,y-ry*.2,rx*.3*i,ry*.3*i);g.stroke()}g.restore();
    g.strokeStyle=mix(K,255,.5);g.globalAlpha=.7;ell(g,x,y,rx-.8,ry-.8);g.stroke();g.globalAlpha=1;
    ell(g,x,y,rx*.27,ry*.3);g.fillStyle=mix(K,0,.62);g.fill();return SPR[c]=o}
  const token=(c,x,y)=>{const o=sprite(c),k=DPR();ctx.drawImage(o,x-rx-2,y-ry-2,o.width/k,o.height/k)};
  function rod(x,y0,y1){const r=rx*.2;const g=ctx.createLinearGradient(x-r,0,x+r,0);g.addColorStop(0,'#b98e5e');g.addColorStop(.35,'#f2d8b0');g.addColorStop(1,'#a87b4c');ctx.fillStyle=g;
    ctx.beginPath();ctx.moveTo(x-r,y1);ctx.lineTo(x-r,y0);ctx.ellipse(x,y0,r,r*.36,0,Math.PI,0,true);ctx.lineTo(x+r,y1);ctx.closePath();ctx.fill();ell(ctx,x,y1,r,r*.36);ctx.fillStyle='#f7e6c8';ctx.fill()}
  function board(r){const n=Math.min(cols,pegs.length-r*cols),y=base(r*cols)[1],w=n*cw/2-1,d=ry*1.35,s=Math.min(10,cw*.1);
    ctx.fillStyle='rgba(0,0,0,.35)';ell(ctx,W/2,y+d+14,w*1.0,8);ctx.fill();
    let g=ctx.createLinearGradient(0,y-d,0,y+d);g.addColorStop(0,'#d9b384');g.addColorStop(1,'#efd2a6');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(W/2-w+s,y-d);ctx.lineTo(W/2+w-s,y-d);ctx.lineTo(W/2+w,y+d);ctx.lineTo(W/2-w,y+d);ctx.closePath();ctx.fill();
    g=ctx.createLinearGradient(0,y+d,0,y+d+13);g.addColorStop(0,'#c99a66');g.addColorStop(1,'#93683e');ctx.fillStyle=g;ctx.fillRect(W/2-w,y+d,w*2,12);
    ctx.strokeStyle='rgba(110,70,30,.25)';ctx.lineWidth=1;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(W/2-w+3,y+d+i*3);ctx.lineTo(W/2+w-3,y+d+i*3+(i%2?1:-1));ctx.stroke()}}
  function frame(dt){if(noteT>0){noteT-=dt;if(noteT<=0)ui()}if(shake&&(shake.t-=dt)<=0)shake=null;
    if(anim){anim.t+=dt/.26;if(anim.t>=1)finishAnim()}
    const k=DPR();ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);
    for(let r=0;r<rows;r++)if(r*cols<pegs.length)board(r);
    for(let p=0;p<pegs.length;p++){let[x,y]=base(p);if(shake&&shake.p===p)x+=Math.sin(shake.t*45)*4;const P=pegs[p];
      let n=P.length;if(anim&&anim.b===p)n--;const up=sel===p&&n>0&&!(anim&&anim.b===p);if(up)n--;
      const ok=sel>=0&&sel!==p&&can(sel,p);if(ok){ctx.globalAlpha=.55;ctx.strokeStyle='#ffe14d';ctx.lineWidth=2.5;ell(ctx,x,y,rx*.98,ry*1.05);ctx.stroke();ctx.globalAlpha=1}
      ctx.fillStyle='rgba(60,30,5,.28)';ell(ctx,x,y+1,n?rx*1.04:rx*.32,n?ry*1.08:ry*.4);ctx.fill();
      if(!n)rod(x,y,y-cap*th-th*.55);
      for(let i=0;i<n;i++)token(P[i],x,y-(i+1)*th);
      if(n)rod(x,y-n*th,y-cap*th-th*.55);
      if(full(p)&&n===P.length){ctx.font='700 '+Math.round(rx*.62)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe14d';ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=3;const yy=y-n*th/2+ry;ctx.strokeText('✓',x,yy);ctx.fillText('✓',x,yy)}
      if(up&&!(drag&&drag.on)){const h=hover(p);token(P[P.length-1],h[0],h[1]+Math.sin(performance.now()/260)*1.5)}}
    if(sel>=0&&drag&&drag.on&&pegs[sel].length)token(top(sel),drag.x,drag.y-th);
    if(anim){const h=hover(anim.b),e=pos(anim.b,pegs[anim.b].length-1),t=anim.t;let x,y;
      if(t<.6){const u=t/.6,s=u*u*(3-2*u);x=anim.x0+(h[0]-anim.x0)*s;y=anim.y0+(h[1]-anim.y0)*s-Math.sin(u*Math.PI)*th*.6}else{const u=(t-.6)/.4;x=h[0];y=h[1]+(e[1]-h[1])*u*u}token(anim.c,x,y)}
    spark=spark.filter(s=>(s.t-=dt)>0);for(const s of spark){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=420*dt;ctx.globalAlpha=Math.min(1,s.t*2);ctx.fillStyle=s.c;ctx.beginPath();ctx.arc(s.x,s.y,3,0,7);ctx.fill()}ctx.globalAlpha=1}

  let AC=null;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t0=AC.currentTime;
    // bois : petit choc sec ; 2 = support terminé
    (k===2?[660,880]:[[520,300,0,140][k]]).forEach((f,i)=>{const o=AC.createOscillator(),v=AC.createGain(),t=t0+i*.09;o.type=k===3?'square':'triangle';o.frequency.setValueAtTime(f,t);if(k<2)o.frequency.exponentialRampToValueAtTime(f*.6,t+.06);
      v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(k===3?.025:.08,t+.005);v.gain.exponentialRampToValueAtTime(.0001,t+(k===2?.2:.09));o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.25)})}catch(e){}}

  $('#jet-undo').onclick=undo;$('#jet-add').onclick=addPeg;$('#jet-re').onclick=restart;$('#jet-menu').onclick=()=>menu();
  function save(){if(over||!moves&&!extra)return null;return{mode,lv,pegs,moves,hist,extra}}
  function load(o){if(!RN[o.mode]||!Array.isArray(o.pegs)||!(o.lv>=1&&o.lv<=NL))return;start(o.mode,o.lv);pegs=o.pegs;moves=o.moves||0;hist=o.hist||[];extra=!!o.extra;resize();ui()}
  const s0=store.get('bb.jetSel',null);start(s0&&RN[s0.mode]?s0.mode:'lib',s0&&s0.n||1);
  return{frame,resize,save,load,pause(){drag=null},resume(){},enter(){if(over)start(mode,Math.min(NL,cur(mode)));if(!store.get('bb.jetSeen',false)){store.set('bb.jetSeen',true);menu()}},
    sub:()=>'Niveau '+cur(mode)+' · ⭐ '+[...stars().lib,...stars().cla].reduce((a,b)=>a+b,0)}
})();
