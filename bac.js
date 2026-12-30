/* ================= PETIT BAC (une lettre, 5 catégories, 2 minutes · seul ou en défi, réponses validées par l'autre) ================= */
const Bac=(()=>{
  const box=$('#bac-main'),msgEl=$('#bac-msg');
  const LET='ABCDEFGHJLMNOPRSTV',DUR=120,CAT=['pre','ani','pay','met','ali'];
  const CN={pre:'👤 Prénom',ani:'🐾 Animal',pay:'🌍 Pays ou ville',met:'🧰 Métier',ali:'🍎 Aliment'};
  const FLAG={fr:'🇫🇷',es:'🇪🇸',en:'🇬🇧'},LN={fr:'Français',es:'Español',en:'English'};
  const me=()=>Duel.me()||'Moi',rivals=()=>Duel.others().filter(p=>p!=='Manou'); // Manou n'a que le Pavé
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const raw=t=>`<span data-raw>${esc(t)}</span>`; // texte saisi par un joueur : jamais traduit
  let lang=store.get('bb.bacLang',null);if(!LN[lang])lang=me()==='Blanca'?'es':'fr';
  // R : manche en cours {id|null, L, l, end (heure de fin), a[5], ready (heure de début)} ; view : écran affiché
  let R=null,view='menu',shown=-1,watching=false,pollT=0,busy=false,DATA=null;

  /* ---------- mots ---------- */
  const norm=w=>String(w||'').replace(/œ/gi,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
  const bare=w=>norm(w).replace(/^(l'|le |la |les |un |une |el |los |las |una |the |an |a )/,'').trim();
  const starts=(w,L)=>{const k=L.toLowerCase();return norm(w).length>1&&(norm(w)[0]===k||bare(w).length>1&&bare(w)[0]===k)};
  async function data(){if(DATA)return DATA;const r=await fetch('bac-data.json');if(!r.ok)throw 0;const j=await r.json(),D={};
    for(const l in j){D[l]={};for(const c in j[l]){const w=j[l][c].split(',');D[l][c]={w,s:new Set(w.map(norm))}}}return DATA=D}
  // le mot figure-t-il dans la liste de la catégorie ? (article et pluriel tolérés)
  const known=(l,c,w)=>{const S=DATA&&DATA[l]&&DATA[l][c].s;if(!S)return false;for(const x of[norm(w),bare(w)])if(S.has(x)||S.has(x.replace(/e?s$/,''))||S.has(x.replace(/s$/,'')))return true;return false};
  function ideas(l,c,L){if(!DATA)return[];const a=DATA[l][c].w.filter(w=>norm(w)[0]===L.toLowerCase()).slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,4)}

  /* ---------- défis : {id, by, to, L, l, a (mes réponses), v (mon avis sur les siennes), o:{l,a,v}, w (compté), t} ; publiés dans `bac` du résumé ---------- */
  const games=()=>{const g=store.get('bb.bacG',null);return Array.isArray(g)?g:[]};
  const foe=g=>g.by===me()?g.to:g.by;
  const closed=g=>!!(g.a&&g.v&&g.o&&g.o.a&&g.o.v);
  function putG(L){const on=L.filter(g=>!closed(g)).slice(-8),off=L.filter(closed).sort((a,b)=>a.t-b.t).slice(-6);store.set('bb.bacG',off.concat(on).sort((a,b)=>a.id-b.id))}
  const keep=g=>{g.t=Date.now();putG(games().filter(x=>x.id!==g.id).concat(g))};
  const okA=a=>Array.isArray(a)&&a.length===5&&a.every(x=>typeof x==='string')?a.map(x=>x.slice(0,30)):null;
  const okV=v=>typeof v==='string'&&/^[01]{5}$/.test(v)?v:null;
  function ingest(){const r=store.get('bb.duelCache',{})||{},L=games();let ch=false;
    for(const p of rivals()){const d=r[p]&&r[p].d&&r[p].d.bac;if(!d||!Array.isArray(d.g))continue;
      for(const x of d.g){if(!x||typeof x.id!=='number'||typeof x.L!=='string'||x.L.length!==1||!LET.includes(x.L)||!(x.by===p&&x.to===me()||x.by===me()&&x.to===p))continue;
        const o={l:LN[x.l]?x.l:'fr',a:okA(x.a),v:okV(x.v)};let g=L.find(y=>y.id===x.id);
        if(!g){if(x.by!==p||o.v)continue;g={id:x.id,by:x.by,to:x.to,L:x.L,l:null,a:null,v:null,o,t:Date.now()};L.push(g);ch=true;continue}
        if(o.a&&!(g.o&&g.o.a)||o.v&&!(g.o&&g.o.v)){g.o={l:o.l,a:o.a||g.o&&g.o.a||null,v:o.v||g.o&&g.o.v||null};g.t=Date.now();ch=true}}
      // défi retiré par son auteur avant d'être joué (lancé en même temps que le mien)
      for(let i=L.length-1;i>=0;i--){const g=L[i];if(g.by===p&&!g.a&&!(g.o&&g.o.a)&&!d.g.some(x=>x&&x.id===g.id)&&!(R&&R.g&&R.g.id===g.id)){L.splice(i,1);ch=true}}}
    for(const g of L)if(closed(g)&&!g.w){g.w=1;ch=true;const s=score(g);if(s.me>s.o)window._duel&&window._duel.report('bacR',1,'inc')}
    if(ch)putG(L);return ch}
  // 10 points par réponse acceptée, 15 si l'autre n'a rien de valable, 5 si vous avez écrit le même mot
  function score(g){const A=[],B=[];for(let i=0;i<5;i++){const x=g.o.v[i]==='1'&&!!g.a[i],y=g.v[i]==='1'&&!!g.o.a[i],same=x&&y&&bare(g.a[i])===bare(g.o.a[i]);
      A.push(x?same?5:y?10:15:0);B.push(y?same?5:x?10:15:0)}
    const sum=a=>a.reduce((p,q)=>p+q,0);return{A,B,me:sum(A),o:sum(B)}}
  const push=()=>Duel.push().catch(()=>{});
  window._bac={export:()=>({live:V,g:games().filter(g=>g.a||g.by===me()).map(({id,by,to,L,l,a,v})=>({id,by,to,L,l,a,v}))})};
  const game=id=>games().find(g=>g.id===id);
  async function poll(){if(busy)return;busy=true;try{const t0=Date.now(),r=await Duel.fetchAll(),t1=Date.now(),m=r&&r[me()];
      if(m&&m.t){const d=Date.parse(m.t)-(t0+t1)/2;off=Math.abs(d)>2500?d:0}onRemote(r,ingest())}catch(e){}finally{busy=false}}

  /* ---------- direct : V = mon état publié (champ `live` de `bac`) {id, by, to, L, st, start} ; st : inv · ready · no · go · off ---------- */
  let V=null,off=0,cur=null,invShown=null;const declined=new Set(),sNow=()=>Date.now()+off;
  const pending=()=>V&&(V.st==='inv'||V.st==='ready');
  function theirV(r,p){const o=r&&r[p],x=o&&o.d&&o.d.bac&&o.d.bac.live;if(!x||typeof x.id!=='number'||typeof x.L!=='string'||x.L.length!==1||!LET.includes(x.L)||x.to!==me()&&x.by!==me())return null;
    return Object.assign({},x,{_p:p,_fresh:!!o.t&&sNow()-Date.parse(o.t)<60000})}
  const invFor=r=>rivals().map(p=>theirV(r,p)).find(O=>O&&O.st==='inv'&&O.by===O._p&&O._fresh&&!declined.has(O.id));
  // état de l'autre joueur : en ligne, dernière synchro, version de l'appli
  function who(){const n=Duel.netTxt();if(n)return[n];const r=store.get('bb.duelCache',{})||{};if(rivals().some(p=>r[p]&&r[p].d&&r[p].d.ver>VERSION))return['⚠️ Ton appli n’est pas à jour : ferme-la et rouvre-la.'];
    return rivals().map(p=>{const o=r[p];if(!o||!o.d||!o.t)return'⚪ '+p+' : pas encore synchronisé';const m=Math.max(0,(sNow()-Date.parse(o.t))/60000);
      return(m<1.25?'🟢 '+p+' : en ligne':'⚪ '+p+' : dernière synchro il y a '+(m<60?Math.max(2,Math.round(m))+' min':m<1440?Math.round(m/60)+' h':Math.round(m/1440)+' j'))+(!(o.d.ver>=VERSION)?' · ⚠️ appli pas à jour':'')})}
  const whoHtml=()=>`<p class="tdet" id="bac-who">${who().map(t=>`<small>${t}</small>`).join('<br>')}</p>`;
  const whoUp=()=>{const e=$('#bac-who'),h=who().map(t=>`<small>${t}</small>`).join('<br>');if(e&&e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}};
  function liveHost(p){const I=invFor(store.get('bb.duelCache',{}));if(I&&I._p===p){accept(I);return}
    V={id:Date.now(),by:me(),to:p,L:draw(),st:'inv',start:0};view='live';
    show(`<h2 class="bh">⚡ Défi en direct</h2><p class="tdet">En attente de ${p}…</p><p class="tdet"><small>${p} doit ouvrir Petit bac sur son téléphone, avec l’appli à jour : l’invitation y apparaît en quelques secondes.</small></p>${whoHtml()}<div class="jtabs"><button class="btn alt" id="bac-lx">Annuler</button></div>`);
    $('#bac-lx').onclick=liveStop;pollT=1.5;poll()}
  function liveStop(){if(pending()){V.st='off';push()}menu()}
  function invite(I){view='invite';invShown=I.id;show(`<h2 class="bh">⚡ ${I._p} t’invite</h2><p class="tdet">La même lettre démarre en même temps sur les deux téléphones.</p><div class="jtabs"><button class="btn" id="bac-ly">Je suis prêt·e</button><button class="btn alt" id="bac-ln">Pas maintenant</button></div>`);
    $('#bac-ly').onclick=()=>accept(I);$('#bac-ln').onclick=()=>{declined.add(I.id);V={id:I.id,by:I.by,to:me(),L:I.L,st:'no',start:0};push();menu()}}
  function accept(I){V={id:I.id,by:I.by,to:me(),L:I.L,st:'ready',start:0};view='live';invShown=null;
    show(`<h2 class="bh">⚡ Prêt·e !</h2><p class="tdet">Départ dans quelques secondes…</p><div class="jtabs"><button class="btn alt" id="bac-lx">Annuler</button></div>`);$('#bac-lx').onclick=liveStop;pollT=1.5;push().then(poll)}
  function go(start){V.st='go';V.start=start;const g=game(V.id)||{id:V.id,by:V.by,to:V.to,L:V.L,l:lang,a:null,v:null,o:null};g.live=1;keep(g);startRound(V.L,g,start-off)}
  const gone=t=>{V=null;push();view='done';show(`<h2 class="bh">${t}</h2><div class="jtabs"><button class="btn" id="bac-m">Menu</button></div>`);$('#bac-m').onclick=menu};
  function onRemote(r,ch){whoUp();
    if(view==='live'&&pending()){const p=V.by===me()?V.to:V.by,O=theirV(r,p);if(!O)return;
      if(V.st==='inv'){if(O.id===V.id&&O.st==='ready'){go(sNow()+8000);push()}else if(O.id===V.id&&O.st==='no')gone(p+' ne peut pas jouer maintenant');
        else if(O.st==='inv'&&O.by===p&&O._fresh&&!declined.has(O.id)&&O.id<V.id)accept(O)} // invitations croisées : la plus ancienne compte
      else if(O.id===V.id){if(O.st==='go'&&O.start)go(O.start);else if(O.st==='off')gone('Défi annulé par '+p)}
      return}
    // défis en différé lancés en même temps : au début de la manche, on passe sur le plus ancien
    if((view==='play'||view==='spin')&&R&&R.g&&!R.g.live&&R.g.by===me()&&Date.now()-R.ready<25000){const p=R.g.to,x=games().find(g=>g.by===p&&!g.a&&!(g.o&&g.o.a)&&!g.live&&g.id<R.g.id&&R.g.id-g.id<120000);
      if(x){const id=R.g.id;putG(games().filter(g=>g.id!==id));startRound(x.L,x);note=p+' a lancé un défi en même temps : même lettre pour vous deux.';render();push()}return}
    const z=cur&&game(cur);
    if(view==='sent'&&z&&z.o&&z.o.a&&!z.v){judge(z);return}
    if(view==='wait'&&z&&closed(z)){result(z,true);return}
    if(view==='menu'||view==='invite'){const I=invFor(r);if(I){if(invShown!==I.id||view==='menu')invite(I)}else if(view==='invite'||ch)menu()}}

  /* ---------- manche ---------- */
  function draw(){const last=store.get('bb.bacLast',[]);let L;do L=LET[rnd(LET.length)];while(last.includes(L));store.set('bb.bacLast',last.concat(L).slice(-6));return L}
  let note='';
  function startRound(L,g,at){const t=at||Date.now()+1700;note='';cur=null;R={g:g||null,L,l:lang,ready:t,end:t+DUR*1000,a:['','','','','']};keepR();view='spin';shown=-1;render()}
  const keepR=()=>store.set('bb.bacCur',R);
  function finish(){if(!R||view==='done')return;read();const a=R.a.map(x=>{x=x.replace(/\s+/g,' ').trim().slice(0,30);return starts(x,R.L)?x:''}),left=Math.max(0,Math.round((R.end-Date.now())/1000));
    const r=R;R=null;store.set('bb.bacCur',null);snd(2);if(document.activeElement)document.activeElement.blur();
    if(r.g){const g=games().find(x=>x.id===r.g.id)||r.g;g.a=a;g.l=r.l;keep(g);push().then(poll);if(V&&V.id===g.id)V=null;if(g.o&&g.o.a&&!g.v)judge(g);else sent(g)}
    else solo({L:r.L,l:r.l,a,left})}
  function read(){if(R)box.querySelectorAll('[data-c]').forEach(e=>{R.a[+e.dataset.c]=e.value})}

  /* ---------- écrans ---------- */
  const show=h=>{box.innerHTML=h;box.scrollTop=0};
  const on=(q,f)=>box.querySelectorAll(q).forEach(b=>b.onclick=()=>f(b));
  const idea=(l,i,L)=>{const w=ideas(l,CAT[i],L);return w.length?`<small class="bidea">💡 ${raw(w.join(' · '))}</small>`:''};
  function render(){msgEl.textContent='';
    if(view==='spin'){show(`<div class="bletter spin" id="bac-L">?</div><p class="tdet">La lettre est…</p><p class="tdet" id="bac-cd"></p>${note?`<p class="tdet">${note}</p>`:''}`);return}
    show(`<div class="btop"><div class="bletter" data-raw>${R.L}</div><div class="btime"><b id="bac-t"></b><div class="tbar"><i id="bac-bar"></i></div></div><button class="btn" id="bac-end">Terminé</button></div>
      ${CAT.map((c,i)=>`<label class="brow1"><span>${CN[c]}</span><input data-c="${i}" type="text" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences" enterkeyhint="${i<4?'next':'done'}" value="${esc(R.a[i])}"></label>`).join('')}`);
    const I=[...box.querySelectorAll('[data-c]')];I.forEach((e,i)=>{const mark=()=>{const v=e.value.trim();e.classList.toggle('bad',!!v&&!(starts(v,R.L)||norm(v)===R.L.toLowerCase()||/^(l|le|la|les|un|une|el|los|las|una|the|an|a)'?$/.test(norm(v))));e.classList.toggle('good',starts(v,R.L))};
      e.oninput=()=>{R.a[i]=e.value;mark();keepR()};e.onkeydown=k=>{if(k.key==='Enter'){k.preventDefault();const n=I.slice(i+1).concat(I.slice(0,i)).find(x=>!x.value.trim());if(n)n.focus();else if(i<4)I[i+1].focus();else e.blur()}};mark()});
    $('#bac-end').onclick=finish;tick();(I.find(e=>!e.value)||I[0]).focus()}
  function tick(){const s=Math.ceil((R.end-Date.now())/1000);if(s===shown)return;shown=s;const t=$('#bac-t');if(!t)return;t.textContent=Math.floor(Math.max(0,s)/60)+':'+String(Math.max(0,s)%60).padStart(2,'0');t.classList.toggle('hot',s<=10);$('#bac-bar').style.width=Math.max(0,s/DUR*100)+'%';if(s<=10&&s>0)snd(5)}
  // lignes de réponses à accepter ou refuser ; V = tableau d'avis
  function rows(a,l,L,V){return a.map((w,i)=>`<div class="bans"><span class="bcat">${CN[CAT[i]]}</span><div class="bw">${w?raw(w):'<i>–</i>'}${w?known(l,CAT[i],w)?' <small class="bk">📗 connu</small>':` <a target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(w)}">🔎</a>`:''}</div>${w?`<button class="btn bv${V[i]?'':' no'}" data-v="${i}" aria-label="Accepter ou refuser">${V[i]?'✓':'✗'}</button>`:'<span></span>'}${V.ideas?idea(l,i,L):''}</div>`).join('')}
  const toggles=(V,f)=>on('[data-v]',b=>{const i=+b.dataset.v;V[i]=!V[i];b.textContent=V[i]?'✓':'✗';b.classList.toggle('no',!V[i]);f&&f()});
  async function ready(){try{await data()}catch(e){}}
  async function solo(r){view='done';await ready();const V=r.a.map(x=>!!x);V.ideas=true;const n=()=>V.filter((x,i)=>x===true&&r.a[i]).length,bonus=()=>n()===5?Math.floor(r.left/4):0,pts=()=>n()*10+bonus();
    show(`<h2 class="bh">Lettre <span data-raw>${r.L}</span></h2><p class="tdet"><small>À toi de juger : touche ✓ pour refuser une réponse.</small></p>${rows(r.a,r.l,r.L,V)}<p class="bpts" id="bac-p"></p><div class="jtabs"><button class="btn" id="bac-ok">Confirmer</button></div>`);
    const p=()=>{$('#bac-p').textContent=n()+' / 5 · '+pts()+' points'+(bonus()?' · bonus temps +'+bonus():'')};p();toggles(V,p);
    $('#bac-ok').onclick=()=>{const s=pts(),B=store.get('bb.bacBest',{}),rec=s>(B[r.l]||0);if(rec){B[r.l]=s;store.set('bb.bacBest',B)}window._duel&&window._duel.report('bacS',s,'hi');
      const q=()=>Celebrate.ask(rec?'Nouveau record !':s+' points','Record '+FLAG[r.l]+' : '+(B[r.l]||0)+' points','Rejouer','Menu',()=>startRound(draw()),menu);if(rec&&s)Celebrate.run('confetti','Nouveau record !',q);else q()}}
  async function sent(g){view='sent';cur=g.id;pollT=3;await ready();if(view!=='sent'||cur!==g.id)return;show(`<h2 class="bh">Lettre <span data-raw>${g.L}</span></h2><p class="tdet">${g.live?`Réponses envoyées. En attente des réponses de ${foe(g)}…`:`Réponses envoyées. ${foe(g)} doit jouer la même lettre.`}</p>${g.a.map((w,i)=>`<div class="bans"><span class="bcat">${CN[CAT[i]]}</span><div class="bw">${w?raw(w):'<i>–</i>'}</div><span></span>${idea(g.l,i,g.L)}</div>`).join('')}<div class="jtabs"><button class="btn" id="bac-m">Menu</button></div>`);$('#bac-m').onclick=menu}
  async function judge(g){view='done';cur=g.id;await ready();const V=g.o.a.map(x=>!!x);
    show(`<h2 class="bh">Réponses de ${foe(g)}</h2><p class="tdet"><span>${FLAG[g.o.l]}</span> <span>Lettre</span> <span data-raw>${g.L}</span></p><p class="tdet"><small>Touche ✓ pour refuser une réponse.</small></p>${rows(g.o.a,g.o.l,g.L,V)}<div class="jtabs"><button class="btn" id="bac-ok">Confirmer</button><button class="btn alt" id="bac-m">Plus tard</button></div>`);
    toggles(V);$('#bac-m').onclick=menu;
    $('#bac-ok').onclick=()=>{const q=games().find(x=>x.id===g.id)||g;q.v=V.map((x,i)=>x&&q.o.a[i]?'1':'0').join('');keep(q);push();ingest();const z=games().find(x=>x.id===g.id);if(z&&closed(z))result(z,true);else{view='wait';cur=g.id;show(`<h2 class="bh">C’est noté !</h2><p class="tdet">Le résultat arrivera quand ${foe(g)} aura validé tes réponses.</p><div class="jtabs"><button class="btn" id="bac-m">Menu</button></div>`);$('#bac-m').onclick=menu;pollT=4}}}
  function result(g,fresh){view='done';const s=score(g),t=s.me===s.o?'Égalité !':(s.me>s.o?me():foe(g))+' gagne !';g.seen=1;keep(g);
    show(`<h2 class="bh">${t}</h2><p class="tdet"><span>Lettre</span> <span data-raw>${g.L}</span></p><div class="bres"><b></b><b>${me()} ${FLAG[g.l]||''}</b><b>${foe(g)} ${FLAG[g.o.l]||''}</b>
      ${CAT.map((c,i)=>`<span class="bcat">${CN[c].slice(0,2)}</span>${[[g.a[i],s.A[i]],[g.o.a[i],s.B[i]]].map(([w,n])=>`<div class="${n?'':'ko'}">${w?raw(w):'–'}<small>${n?'+'+n:'0'}</small></div>`).join('')}`).join('')}
      <b></b><b class="bt">${s.me}</b><b class="bt">${s.o}</b></div><p class="tdet"><small>15 si l’autre n’a rien, 10 sinon, 5 si c’est le même mot.</small></p>
      <div class="jtabs"><button class="btn" id="bac-again">Revanche</button><button class="btn alt" id="bac-m">Menu</button></div>`);
    $('#bac-m').onclick=menu;$('#bac-again').onclick=()=>g.live?liveHost(foe(g)):challenge(foe(g));if(fresh&&s.me>s.o)Celebrate.run('fireworks',t,()=>{})}
  // un seul défi à la fois : on regarde d'abord si l'autre n'en a pas déjà lancé un ; sinon le mien est publié tout de suite
  async function challenge(p){view='prep';show('<h2 class="bh">📩 Défi en différé</h2><p class="tdet">Préparation du défi…</p>');
    try{await Promise.race([Duel.fetchAll(),new Promise(f=>setTimeout(f,7000))])}catch(e){}
    if(view!=='prep')return;ingest();const I=invFor(store.get('bb.duelCache',{}));if(I&&I._p===p){accept(I);return}
    const x=games().find(g=>foe(g)===p&&!g.a);if(x){startRound(x.L,x);return}
    const L=draw(),g={id:Date.now(),by:me(),to:p,L,l:lang,a:null,v:null,o:null,t:Date.now()};keep(g);startRound(L,g);pollT=2.5;push()}
  function menu(){view='menu';R=null;cur=null;invShown=null;if(V&&!pending()&&V.st!=='no'&&V.st!=='off')V=null;msgEl.textContent='';ingest();const G=games(),r=store.get('bb.duelCache',{})||{},B=store.get('bb.bacBest',{}),ps=rivals().filter(p=>r[p]&&r[p].d);
    const todo=G.filter(g=>!g.a),val=G.filter(g=>g.a&&g.o&&g.o.a&&!g.v),wait=G.filter(g=>g.a&&!closed(g)&&!val.includes(g)),done=G.filter(closed).sort((a,b)=>b.id-a.id).slice(0,5);
    show(`<h2 class="bh">Petit bac</h2><p class="tdet">Une lettre, 5 catégories, 2 minutes. Chacun joue dans sa langue et valide les réponses de l’autre.</p>
      <div class="jtabs">${Object.keys(LN).map(k=>`<button class="btn${k===lang?'':' alt'}" data-l="${k}">${FLAG[k]} ${k.toUpperCase()}</button>`).join('')}</div>
      <div class="qcol">${todo.map(g=>`<button class="btn" data-play="${g.id}">${g.by===me()?`▶️ Défi contre ${foe(g)} à terminer`:`⚔️ Défi de ${foe(g)} à relever`}</button>`).join('')}${val.map(g=>`<button class="btn" data-val="${g.id}"><span>✅ Réponses de ${foe(g)} à valider</span> · <span data-raw>${g.L}</span></button>`).join('')}
      ${done.filter(g=>!g.seen).map(g=>`<button class="btn" data-res="${g.id}"><span>🏁 Résultat contre ${foe(g)}</span> · <span data-raw>${g.L}</span></button>`).join('')}</div>
      <div class="qcol">${ps.map(p=>`<button class="btn${todo.length||val.length?' alt':''}" data-live="${p}">⚡ En direct avec ${p}</button>${todo.some(g=>foe(g)===p)?'':`<button class="btn alt" data-ch="${p}">📩 En différé avec ${p}</button>`}`).join('')}<button class="btn alt" id="bac-solo"><span>🙂 Seul</span>${B[lang]?` · <span>record ${B[lang]} points</span>`:''}</button></div>
      ${ps.length?whoHtml():'<p class="tdet"><small>Aucun joueur joignable pour l’instant.</small></p>'}
      ${wait.length?`<p class="tdet">En attente</p>${wait.map(g=>`<p class="tdet"><small><span data-raw>${g.L}</span> · <span>${g.o&&g.o.a?foe(g)+' doit valider tes réponses':foe(g)+' doit jouer'}</span></small></p>`).join('')}`:''}
      ${done.length?`<p class="tdet">Derniers défis</p><div class="qcol">${done.map(g=>{const s=score(g);return`<button class="btn alt" data-res="${g.id}"><span data-raw>${g.L}</span> · <span>${me()} ${s.me}${s.me>s.o?' 👑':''} – ${s.o}${s.o>s.me?' 👑':''} ${foe(g)}</span></button>`}).join('')}</div>`:''}
      <div class="qcol"><button class="btn alt" id="bac-sync">🔄 Actualiser</button></div>`);
    const f=b=>games().find(g=>String(g.id)===Object.values(b.dataset)[0]);
    on('[data-l]',b=>{lang=b.dataset.l;store.set('bb.bacLang',lang);menu()});on('[data-play]',b=>{const g=f(b);if(g)startRound(g.L,g)});on('[data-val]',b=>{const g=f(b);if(g)judge(g)});on('[data-res]',b=>{const g=f(b);if(g)result(g,!g.seen)});
    on('[data-live]',b=>liveHost(b.dataset.live));on('[data-ch]',b=>challenge(b.dataset.ch));$('#bac-solo').onclick=()=>startRound(draw());$('#bac-sync').onclick=()=>{$('#bac-sync').textContent='…';poll().then(()=>{if(view==='menu')menu()})}}
  $('#bac-menu').onclick=()=>{if(view==='live'){liveStop();return}if(view==='play'||view==='spin')Celebrate.ask('Abandonner la manche ?',R&&R.g?'Tes réponses actuelles seront envoyées.':'Elle ne sera pas comptée.','Abandonner','Continuer',()=>{if(R&&R.g)finish();else{store.set('bb.bacCur',null);menu()}},null);else menu()};

  /* ---------- horloge : l'heure de fin est fixe, quitter l'appli n'arrête pas le temps ---------- */
  let spinT=0;
  function frame(dt){if(view==='spin'&&R){const e=$('#bac-L');if(Date.now()>=R.ready){view='play';snd(3);render()}else if(e&&(spinT-=dt)<=0){spinT=.07+.12*Math.max(0,1-(R.ready-Date.now())/1700);const w=R.ready-Date.now(),c=$('#bac-cd');e.textContent=w<450?R.L:LET[rnd(LET.length)];if(w<1800)snd(0);if(c)c.textContent=w>1800?'Départ dans '+Math.ceil(w/1000)+' s':''}
      if(R&&R.g&&!R.g.live)early(dt)}
    else if(view==='play'&&R){tick();early(dt);if(Date.now()>=R.end)finish()}
    else if(watching&&(pollT-=dt)<=0){pollT=view==='live'?2.5:view==='wait'||view==='sent'?4:6;if(['menu','wait','sent','live','invite'].includes(view))poll()}}
  // début d'un défi en différé que j'ai lancé : l'autre en a-t-il lancé un au même moment ?
  function early(dt){if(R&&R.g&&!R.g.live&&R.g.by===me()&&Date.now()-R.ready<25000&&(pollT-=dt)<=0){pollT=4;poll()}}
  let AC=null;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),v=AC.createGain();o.type='triangle';o.frequency.value={0:340,2:660,3:520,5:880}[k];
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(k===0?.025:.06,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.15)}catch(e){}}
  return{frame,resize(){},free:()=>view==='menu'||view==='done',save(){read();if(R)keepR();return null},load(){},pause(){watching=false;read();if(R)keepR()},resume(){watching=true},
    enter(){watching=true;pollT=6;if(pending()){V.st='off';push()}data().catch(()=>{});const c=R||store.get('bb.bacCur',null);
      if(c&&c.a&&c.L){R=c;lang=LN[c.l]?c.l:lang;view=Date.now()<c.ready?'spin':'play';shown=-1;render();if(Date.now()>=c.end)finish()}else menu();poll()},
    sub:()=>{ingest();const I=invFor(store.get('bb.duelCache',{}));if(I)return'⚡ '+I._p+' t’invite';const G=games(),a=G.find(g=>!g.a&&g.by!==me()),b=G.find(g=>g.a&&g.o&&g.o.a&&!g.v),c=G.find(g=>closed(g)&&!g.seen);if(a)return'⚔️ Défi de '+foe(a)+' à relever';if(b)return'✅ Réponses de '+foe(b)+' à valider';if(c)return'🏁 Résultat contre '+foe(c);
      const B=store.get('bb.bacBest',{});return FLAG[lang]+(B[lang]?' record '+B[lang]+' points':' 5 catégories, 2 min')}}
})();
