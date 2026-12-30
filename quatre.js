/* ================= ALIGNE 4 (4 jetons alignés · ordi, à deux, à distance au tour par tour) ================= */
const Four=(()=>{
  const cv=$('#qua-cv'),ctx=cv.getContext('2d'),stage=$('#qua-stage'),ov=$('#qua-ov'),msgEl=$('#qua-msg');
  const NC=7,NR=6,COL=['#ec4141','#f8c823'],DOT=['🔴','🟡'],LV=['Facile','Moyen','Difficile'],UNDO=3;
  const me=()=>Duel.me()||'Moi';
  const rivals=()=>Duel.others().filter(p=>p!=='Manou'); // Manou n'a que le Pavé

  /* ---------- règles : une partie = la suite des colonnes jouées ("3342…") ; case = ligne*7+colonne, ligne 0 en bas ---------- */
  const LINES=[],BY=[...Array(NC*NR)].map(()=>[]);
  for(let r=0;r<NR;r++)for(let c=0;c<NC;c++)for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){const R=r+3*dr,C=c+3*dc;if(R>=NR||C<0||C>=NC)continue;
    const L=[0,1,2,3].map(k=>(r+k*dr)*NC+c+k*dc);for(const i of L)BY[i].push(LINES.length);LINES.push(L)}
  // rejoue une suite de coups ; null si elle est illégale
  function replay(m){const B=new Int8Array(NC*NR).fill(-1),h=new Array(NC).fill(0);let win=null;
    for(let k=0;k<m.length;k++){const c=+m[k];if(!(c>=0&&c<NC)||win||h[c]>=NR)return null;const i=h[c]++*NC+c;B[i]=k%2;
      const w=BY[i].filter(l=>LINES[l].every(j=>B[j]===k%2));if(w.length)win={p:k%2,cells:[...new Set(w.flatMap(l=>LINES[l]))]}}
    return{B,h,win,draw:!win&&m.length===NC*NR}}

  /* ---------- ordinateur : alpha-bêta, score tenu à jour ligne par ligne ---------- */
  const ORD=[3,2,4,1,5,0,6],VAL=[0,1,7,36,0];
  function think(m,lvl,ms){const S=replay(m),B=S.B,h=S.h,n=[new Int8Array(LINES.length),new Int8Array(LINES.length)];
    for(let i=0;i<B.length;i++)if(B[i]>=0)for(const l of BY[i])n[B[i]][l]++;
    const val=l=>n[1][l]?n[0][l]?0:-VAL[n[1][l]]:VAL[n[0][l]];let score=0;for(let l=0;l<LINES.length;l++)score+=val(l);
    const t0=performance.now();let nodes=0,stop=false;
    function put(c,p){const i=h[c]++*NC+c;let w=false;for(const l of BY[i]){score-=val(l);if(++n[p][l]===4)w=true;score+=val(l)}return w}
    function take(c,p){const i=--h[c]*NC+c;for(const l of BY[i]){score-=val(l);n[p][l]--;score+=val(l)}}
    function ab(p,d,a,b,k){if(k===NC*NR)return 0;if(!d)return p?-score:score;if(!(++nodes&1023)&&performance.now()-t0>ms){stop=true;return 0}
      for(const c of ORD){if(h[c]>=NR)continue;const w=put(c,p),v=w?1e5-k:-ab(1-p,d-1,-b,-a,k+1);take(c,p);if(stop)return 0;if(v>a){a=v;if(a>=b)break}}
      return a}
    const p=m.length%2,free=ORD.filter(c=>h[c]<NR),deep=[2,4,14][lvl];let best=free[0],res=null;
    for(let d=lvl===2?4:deep;d<=deep&&!stop;d++){const R=[];
      for(const c of free){const w=put(c,p),v=w?1e6:-ab(1-p,d-1,-1e9,1e9,m.length+1);take(c,p);if(stop)break;R.push([c,v])}
      if(stop&&res)break;if(R.length){res=R;R.sort((x,y)=>y[1]-x[1]);free.sort((x,y)=>{const f=q=>(R.find(z=>z[0]===q)||[0,-1e9])[1];return f(y)-f(x)})}
      if(res[0][1]>9e4||res[0][1]<-9e4&&d>=6)break}
    const top=res[0][1];if(lvl===0&&top<9e4&&Math.random()<.3)return free[rnd(free.length)]; // Facile : se trompe parfois
    const tol=lvl===0?6:lvl===1?2:0,eq=res.filter(x=>x[1]>=top-tol);best=eq[rnd(eq.length)][0];return best}

  /* ---------- état ---------- */
  // G : {mode:'cpu'|'duo'|'net', lvl, names:[premier, second], m, left (annulations), id (à distance)}
  let G=null,S=null,anim=null,wait=0,aim=-1,down=false,pollT=0,busy=false,ended=false,W=300,H=300,cell=40,ox=0,oy=0,BG=null,clock=0;
  const mySide=()=>G.mode==='duo'?G.m.length%2:G.names.indexOf(me());
  const over=()=>!!(S&&(S.win||S.draw||G.r));
  const myTurn=()=>G&&!over()&&!anim&&(G.mode==='duo'||G.names[G.m.length%2]===me());
  const wins=()=>{const w=store.get('bb.quaW',null);return Array.isArray(w)?w:[0,0,0]};
  function begin(g){G=g;S=replay(G.m);anim=null;wait=0;aim=-1;down=false;ended=false;pollT=2;ov.hidden=true;resize();ui()}
  function local(mode,lvl){const f=store.get('bb.quaF',0);store.set('bb.quaF',1-f); // on commence chacun son tour
    if(mode==='cpu')store.set('bb.quaL',lvl);const a=mode==='cpu'?[me(),'Ordi']:['Rouge','Jaune'];
    begin({mode,lvl,names:mode==='cpu'&&f?a.reverse():a,m:'',left:UNDO})}
  function play(c){if(!S||over()||S.h[c]>=NR)return false;const p=G.m.length%2,r=S.h[c];G.m+=c;S=replay(G.m);anim={c,r,p,y:-1,v:0,n:0};aim=-1;
    if(G.mode==='net'){const q=games().find(x=>x.id===G.id);if(q&&q.m.length<G.m.length){q.m=G.m;q.t=Date.now();keep(q)}Duel.push().catch(()=>{});pollT=4}
    ui();return true}
  function landed(){anim=null;ui();if(over())finish();else if(G.mode==='cpu'&&G.names[G.m.length%2]!==me())wait=.25}
  function undo(){if(!G)return;if(anim)landed();if(G.mode==='net'||over()||wait>0)return;const n=G.mode==='cpu'?2:1;if(G.m.length<n||G.mode==='cpu'&&(!G.left||!myTurn()))return;
    if(G.mode==='cpu'&&G.m.length-n<(G.names[0]===me()?0:1))return;G.m=G.m.slice(0,-n);G.left--;S=replay(G.m);snd(0);ui()}
  function finish(){if(ended)return;ended=true;const again=()=>G.mode==='net'?challenge(foe(G)):local(G.mode,G.lvl);
    if(G.mode==='net')count();
    const w=S.win?G.names[S.win.p]:G.r?G.names.find(x=>x!==G.r):null;
    if(!w){Celebrate.run('confetti','Égalité !',()=>Celebrate.ask('Égalité !','La grille est pleine.','Revanche','Voir la grille',again,null));return}
    if(G.mode==='cpu'){const W=wins();if(w===me()){W[G.lvl]++;store.set('bb.quaW',W);window._duel&&window._duel.report('quaV',1,'inc')}
      const t='Contre l’ordi '+LV[G.lvl].toLowerCase()+' : '+W[G.lvl]+(W[G.lvl]>1?' victoires':' victoire');
      const q=()=>Celebrate.ask(w===me()?'Gagné !':'L’ordi gagne',t,'Revanche','Voir la grille',again,null);
      if(w===me())Celebrate.run('fireworks','Gagné !',q);else{snd(3);setTimeout(()=>{if(active==='qua'&&G&&ended)q()},1400)}return}
    const sub=G.r?G.r+' a abandonné.':G.m.length+' jetons joués',q=()=>Celebrate.ask(w+' gagne !',sub,'Revanche','Voir la grille',again,null);
    if(G.mode==='duo'||w===me())Celebrate.run('fireworks',w+' gagne !',q);else{snd(3);setTimeout(()=>{if(active==='qua'&&G&&ended)q()},1400)}}
  function ui(){const o=over(),t=G?G.m.length%2:0;
    [0,1].forEach(i=>{const e=$('#qua-p'+i);e.innerHTML=G?'<span></span> <b></b>':'';if(!G)return;e.children[0].textContent=DOT[i];e.children[1].textContent=G.names[i];
      e.classList.toggle('on',o?!!S.win&&S.win.p===i:i===t)});
    const u=$('#qua-undo');u.hidden=!!G&&G.mode==='net';u.textContent='↶'+(G&&G.mode==='cpu'?G.left:'');u.disabled=!G||o||!G.m||G.mode==='cpu'&&!G.left;
    const al=G&&G.mode==='net'&&!o&&Duel.netTxt();msgEl.textContent=!G?'':al?al:tip?tip:o?'Partie terminée · ☰ pour rejouer':G.mode==='duo'?'':G.names[t]===me()?'À toi de jouer':G.mode==='cpu'?'L’ordi réfléchit…':'En attente du coup de '+G.names[t]+'…'}

  /* ---------- parties à distance : chaque joueur publie sa copie (champ `qua` du résumé du Duel), la suite de coups la plus longue l'emporte ---------- */
  // bb.quaG = [{id, by, to, f (qui commence), m, r (abandon), t, w (victoire comptée)}]
  const games=()=>{const g=store.get('bb.quaG',null);return Array.isArray(g)?g:[]};
  const foe=g=>{const a=g.names||[g.by,g.to];return a.find(x=>x!==me())};
  const closed=g=>{const s=replay(g.m);return!s||!!g.r||!!s.win||s.draw};
  const order=g=>g.f===g.by?[g.by,g.to]:[g.to,g.by];
  const turnOf=g=>order(g)[g.m.length%2];
  function put(L){const on=L.filter(g=>!closed(g)).slice(-8),off=L.filter(closed).sort((a,b)=>a.t-b.t).slice(-6);store.set('bb.quaG',off.concat(on).sort((a,b)=>a.id-b.id))}
  function keep(q){put(games().filter(x=>x.id!==q.id).concat(q))}
  const okGame=x=>x&&typeof x.id==='number'&&/^[0-6]{0,42}$/.test(x.m)&&Duel.PLAYERS.includes(x.by)&&Duel.PLAYERS.includes(x.to)&&x.by!==x.to&&(x.f===x.by||x.f===x.to)&&replay(x.m);
  function ingest(){const r=store.get('bb.duelCache',{})||{},L=games();let ch=false;
    const X=store.get('bb.quaX',[]);let sw=null;
    for(const p of rivals()){const d=r[p]&&r[p].d&&r[p].d.qua;if(!d||!Array.isArray(d.g))continue;
      for(const x of d.g){if(!okGame(x)||X.includes(x.id)||!(x.by===p&&x.to===me()||x.by===me()&&x.to===p))continue;const q=L.find(y=>y.id===x.id),gone=x.r===p?p:null;
        if(!q){const n={id:x.id,by:x.by,to:x.to,f:x.f,m:x.m,r:gone,t:Date.now()};if(!closed(n)){L.push(n);ch=true}continue}
        if(x.m.length>q.m.length&&x.m.startsWith(q.m)&&!q.r){q.m=x.m;q.t=Date.now();ch=true}
        if(gone&&!q.r&&!closed(q)){q.r=gone;q.t=Date.now();ch=true}}}
    // deux parties lancées en même temps : la plus ancienne reste, sur les deux téléphones (bb.quaX = parties écartées)
    for(const g of L.filter(g=>!closed(g)&&g.m.length<4)){const k=L.find(o=>!closed(o)&&o.by!==g.by&&foe(o)===foe(g)&&o.id<g.id&&g.id-o.id<120000);
      if(k){L.splice(L.indexOf(g),1);X.push(g.id);ch=true;if(G&&G.id===g.id)sw=k}}
    if(ch){put(L);store.set('bb.quaX',X.slice(-20))}count();
    if(sw){openNet(games().find(x=>x.id===sw.id)||sw);say(foe(sw)+' a lancé une partie en même temps : vous jouez la même.');Duel.push().catch(()=>{})}
    if(G&&G.mode==='net'&&!anim){const q=games().find(x=>x.id===G.id);
      if(q&&q.m.length>G.m.length){G.m=q.m;S=replay(G.m);const c=+G.m[G.m.length-1];anim={c,r:S.h[c]-1,p:(G.m.length-1)%2,y:-1,v:0,n:0};ui()}
      if(q&&q.r&&!G.r){G.r=q.r;ui();if(!anim)finish()}}
    return ch}
  // victoires à distance : comptées une seule fois par partie
  function count(){const L=games();let ch=false;for(const g of L){if(g.w||!closed(g))continue;const s=replay(g.m),w=s.win?order(g)[s.win.p]:g.r?(g.r===g.by?g.to:g.by):null;g.w=1;ch=true;if(w===me())window._duel&&window._duel.report('quaR',1,'inc')}
    if(ch)store.set('bb.quaG',L)}
  // un joueur est joignable s'il est déjà synchronisé et n'utilise pas la version « Pavé seul »
  const reach=p=>{const o=(store.get('bb.duelCache',{})||{})[p];return!!(o&&o.d)&&!(o.d.qua&&o.d.qua.on===false)};
  const openNet=g=>begin({mode:'net',id:g.id,names:order(g),m:g.m,r:g.r||null});
  let tip='',tipT=0;const say=t=>{tip=t;clearTimeout(tipT);tipT=setTimeout(()=>{tip='';ui()},6000);ui()};
  // on regarde d'abord si l'autre n'a pas déjà lancé une partie
  async function challenge(p){ov.innerHTML='<div class="card bsum" id="qua-prep"><h2>Aligne 4</h2><p>Préparation de la partie…</p></div>';ov.hidden=false;
    try{await Promise.race([Duel.fetchAll(),new Promise(f=>setTimeout(f,7000))])}catch(e){}
    if(ov.hidden||!$('#qua-prep'))return;ingest();const L=games(),cur=L.find(g=>!closed(g)&&foe(g)===p);if(cur){openNet(cur);return}
    const last=L.filter(g=>foe(g)===p).pop(),g={id:Duel.newId(),by:me(),to:p,f:last?(last.f===me()?p:me()):Math.random()<.5?me():p,m:'',r:null,t:Date.now()};keep(g);Duel.push().catch(()=>{});openNet(g);pollT=4}
  function giveUp(){const q=games().find(x=>x.id===G.id);if(q&&!closed(q)){q.r=me();q.t=Date.now();keep(q);count();Duel.push().catch(()=>{})}G=null;S=null;anim=null;wait=0;aim=-1;down=false;ui();menu()}
  async function poll(){if(busy)return;busy=true;try{await Duel.fetchAll();ingest();if(!ov.hidden&&$('#qua-list'))menu();else if(G&&G.mode==='net'&&!anim)ui()}catch(e){}finally{busy=false}}
  window._qua={export:()=>({on:store.get('bb.only',null)!=='pav',g:games().map(({id,by,to,f,m,r})=>({id,by,to,f,m,r}))})};

  /* ---------- menu ---------- */
  function menu(){const W=wins(),lv=store.get('bb.quaL',0),L=games(),A=L.filter(g=>!closed(g)).sort((a,b)=>(turnOf(b)===me())-(turnOf(a)===me())),D=L.filter(closed).sort((a,b)=>b.t-a.t).slice(0,4),ps=rivals().filter(reach);
    ov.innerHTML=`<div class="card bsum jmenu"><h2>Aligne 4</h2><p>Aligne 4 jetons de ta couleur : en ligne, en colonne ou en diagonale.</p>
      ${A.length?`<p class="tdet">Parties en cours</p><div class="qcol">${A.map(g=>`<button class="btn${turnOf(g)===me()?'':' alt'}" data-g="${g.id}"><span>${foe(g)}</span> · <span>${turnOf(g)===me()?'à toi de jouer':'en attente'}</span></button>`).join('')}</div>`:''}
      <p class="tdet">Contre l’ordi</p><div class="jtabs">${LV.map((n,i)=>`<button class="btn${i===lv?'':' alt'}" data-l="${i}"><span>${n}</span><small>${W[i]} 👑</small></button>`).join('')}</div>
      <p class="tdet">Sur ce téléphone</p><div class="jtabs"><button class="btn" id="qua-duo">👥 À deux</button></div>
      <p class="tdet">À distance avec</p>${ps.length?`<div class="jtabs">${ps.map(p=>`<button class="btn" data-p="${p}">${p}</button>`).join('')}</div><p><small>Chacun joue quand il veut : la partie attend.</small></p>${Duel.whoHtml(ps)}`:'<p><small>Aucun joueur joignable pour l’instant.</small></p>'}
      <div id="qua-list" class="qcol">${D.length?'<p class="tdet">Dernières parties</p>':''}${D.map(g=>{const s=replay(g.m),w=s.win?order(g)[s.win.p]:g.r?(g.r===g.by?g.to:g.by):null;return`<button class="btn alt" data-g="${g.id}"><span>${foe(g)}</span> · <span>${w?w===me()?'gagné 👑':'perdu':'égalité'}</span></button>`}).join('')}</div>
      <div class="brow"><button class="btn alt" id="qua-sync">🔄 Actualiser</button>${G?'<button class="btn alt" id="qua-close">Fermer</button>':''}</div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>local('cpu',+b.dataset.l));$('#qua-duo').onclick=()=>local('duo',0);
    ov.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>challenge(b.dataset.p));
    ov.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=games().find(x=>String(x.id)===b.dataset.g);if(g){openNet(g);ended=closed(g)}});
    $('#qua-sync').onclick=()=>{$('#qua-sync').textContent='…';poll().then(()=>{if(!ov.hidden)menu()})};const c=$('#qua-close');if(c)c.onclick=()=>{ov.hidden=true}}
  $('#qua-menu').onclick=()=>{if(!G||over()||!G.m){menu();return}
    if(G.mode==='net')Celebrate.ask('Quitter la partie ?','Elle reste en attente dans le menu. Abandonner donne la victoire à '+foe(G)+'.','Menu','Abandonner',menu,giveUp);
    else menu()};
  $('#qua-undo').onclick=undo;

  /* ---------- saisie : toucher une colonne, ou glisser puis relâcher ---------- */
  const colAt=e=>{const b=cv.getBoundingClientRect(),c=Math.floor((e.clientX-b.left-ox)/cell);return c>=-1&&c<=NC?Math.max(0,Math.min(NC-1,c)):-1};
  cv.addEventListener('pointerdown',e=>{if(Celebrate.active())return;if(anim)landed();if(!myTurn()||wait>0)return;down=true;aim=colAt(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(down)aim=colAt(e)});
  cv.addEventListener('pointerup',()=>{if(!down)return;down=false;const c=aim;aim=-1;if(c>=0&&myTurn()&&!play(c))snd(3)});
  cv.addEventListener('pointercancel',()=>{down=false;aim=-1});

  /* ---------- dessin ---------- */
  const cx=c=>ox+(c+.5)*cell,cy=r=>oy+(NR-r-.5)*cell;
  function disc(x,y,p,a){const r=cell*.43,g=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,p?'#fff0a8':'#ff9a92');g.addColorStop(.45,COL[p]);g.addColorStop(1,p?'#b98700':'#a11f22');
    ctx.globalAlpha=a||1;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.strokeStyle=p?'rgba(120,80,0,.45)':'rgba(90,0,0,.45)';ctx.lineWidth=Math.max(1.5,cell*.045);ctx.beginPath();
    if(p)ctx.arc(x,y,r*.58,0,7);else{const q=r*.34;ctx.moveTo(x-q,y-q);ctx.lineTo(x+q,y+q);ctx.moveTo(x+q,y-q);ctx.lineTo(x-q,y+q)}ctx.stroke();ctx.globalAlpha=1}
  function board(){const k=DPR(),o=document.createElement('canvas');o.width=Math.ceil(W*k);o.height=Math.ceil(H*k);const g=o.getContext('2d');g.scale(k,k);const w=NC*cell,h=NR*cell,p=cell*.1,R=cell*.28;
    g.beginPath();g.moveTo(ox-p+R,oy-p);g.arcTo(ox+w+p,oy-p,ox+w+p,oy+h+p,R);g.arcTo(ox+w+p,oy+h+p,ox-p,oy+h+p,R);g.arcTo(ox-p,oy+h+p,ox-p,oy-p,R);g.arcTo(ox-p,oy-p,ox+w+p,oy-p,R);g.closePath();
    const q=g.createLinearGradient(0,oy,0,oy+h);q.addColorStop(0,'#3d7cf0');q.addColorStop(1,'#1f4fc0');g.fillStyle=q;g.fill();
    g.globalCompositeOperation='destination-out';for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){g.beginPath();g.arc(cx(c),cy(r),cell*.4,0,7);g.fill()}
    g.globalCompositeOperation='source-over';g.lineWidth=cell*.05;for(let r=0;r<NR;r++)for(let c=0;c<NC;c++){const y=cy(r);const l=g.createLinearGradient(0,y-cell*.4,0,y+cell*.4);l.addColorStop(0,'rgba(8,20,70,.75)');l.addColorStop(1,'rgba(150,190,255,.55)');g.strokeStyle=l;g.beginPath();g.arc(cx(c),y,cell*.415,0,7);g.stroke()}
    return o}
  function frame(dt){clock+=dt;
    if(anim){anim.v+=34*dt;anim.y+=anim.v*dt;const end=NR-1-anim.r;if(anim.y>=end){anim.y=end;if(anim.n===0)snd(1);if(anim.n>=2||anim.v<3)landed();else{anim.v*=-.28;anim.n++}}}
    else if(wait>0&&(wait-=dt)<=0){wait=0;if(G&&G.mode==='cpu'&&!over())play(think(G.m,G.lvl,450))}
    if(watching){pollT-=dt;if(pollT<=0){const w=G&&G.mode==='net'&&!over()&&!anim;pollT=w&&!myTurn()?5:8;if(w||!ov.hidden)poll()}}
    const k=DPR();ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#0c1330';ctx.fillRect(ox,oy,NC*cell,NR*cell);
    if(aim>=0&&G){const p=G.m.length%2;ctx.fillStyle='rgba(255,255,255,.1)';ctx.fillRect(ox+aim*cell,oy,cell,NR*cell);disc(cx(aim),oy-cell*.62,p);if(S.h[aim]<NR)disc(cx(aim),cy(S.h[aim]),p,.3)}
    if(S)for(let i=0;i<S.B.length;i++){if(S.B[i]<0)continue;const r=Math.floor(i/NC),c=i%NC;if(anim&&anim.c===c&&anim.r===r)continue;disc(cx(c),cy(r),S.B[i])}
    if(anim)disc(cx(anim.c),oy+(anim.y+.5)*cell,anim.p);
    if(BG)ctx.drawImage(BG,0,0,W,H);
    if(S&&!anim){if(S.win){ctx.lineWidth=cell*.1;ctx.strokeStyle='rgba(255,255,255,'+(.6+.4*Math.sin(clock*6))+')';for(const i of S.win.cells){ctx.beginPath();ctx.arc(cx(i%NC),cy(Math.floor(i/NC)),cell*.4,0,7);ctx.stroke()}}
      else if(G.m){const c=+G.m[G.m.length-1];ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx(c),cy(S.h[c]-1),cell*.07,0,7);ctx.fill()}}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;W=w;H=h;cell=Math.min((w-4)/(NC+.24),(h-4)/(NR+1.35),84);ox=(w-NC*cell)/2;oy=(h-(NR+1.2)*cell)/2+cell*1.1;
    cv.style.width=W+'px';cv.style.height=H+'px';cv.width=Math.round(W*DPR());cv.height=Math.round(H*DPR());BG=board()}
  new ResizeObserver(resize).observe(stage);
  let AC=null,watching=false;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),v=AC.createGain();
    o.type=k===3?'square':'triangle';o.frequency.setValueAtTime([300,420,0,150][k],t);if(k===1)o.frequency.exponentialRampToValueAtTime(190,t+.08);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(k===3?.03:.09,t+.006);v.gain.exponentialRampToValueAtTime(.0001,t+.13);
    o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.16)}catch(e){}}

  function save(){if(!G||G.mode==='net'||over()||!G.m)return null;return{mode:G.mode,lvl:G.lvl,names:G.names,m:G.m,left:G.left}}
  function load(o){if(!o||!/^[0-6]*$/.test(o.m)||!replay(o.m)||!Array.isArray(o.names)||!['cpu','duo'].includes(o.mode))return;begin({mode:o.mode,lvl:[0,1,2].includes(o.lvl)?o.lvl:0,names:o.names,m:o.m,left:o.left||0})}
  // (re)lance l'ordi si c'est à lui de jouer : début de partie ou reprise
  const kick=()=>{if(G&&G.mode==='cpu'&&!over()&&!anim&&!wait&&G.names[G.m.length%2]!==me())wait=.5};
  const frame_=dt=>{kick();frame(dt)};
  ui();
  return{frame:frame_,resize,save,load,_ai:think,_replay:replay,pause(){watching=false;down=false;aim=-1},resume(){watching=true},
    enter(){watching=true;pollT=20;ingest();if(!G||over())menu();poll()},
    sub:()=>{ingest();const g=games().filter(x=>!closed(x)),t=g.find(x=>turnOf(x)===me());if(t)return'⚔️ À toi contre '+foe(t);const w=wins();return g.length?'En attente de '+foe(g[0]):w[0]+w[1]+w[2]?w[0]+w[1]+w[2]+' 👑':'Ordi, à deux ou à distance'}}
})();
