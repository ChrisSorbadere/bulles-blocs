/* ================= PAVÉ (mots à relier dans une grille 5×5 / 6×6 · FR / ES / EN) ================= */
const Pave=(()=>{
  const cv=$('#pav-cv'),ctx=cv.getContext('2d'),stage=$('#pav-stage'),msgEl=$('#pav-msg'),wordEl=$('#pav-word'),listEl=$('#pav-list'),ov=$('#pav-ov');
  const langSel=$('#pav-lang'),sizeSel=$('#pav-size'),durSel=$('#pav-dur');
  const LN={fr:'Français',es:'Español',en:'English'},FLAG={fr:'🇫🇷',es:'🇪🇸',en:'🇬🇧'};
  const DICO={fr:w=>'https://www.larousse.fr/dictionnaires/francais/'+w,es:w=>'https://dle.rae.es/'+w,en:w=>'https://www.collinsdictionary.com/dictionary/english/'+w};
  // Sacs de lettres (répartition du Scrabble de chaque langue) ; Q donne la case « Qu »
  const BAG={fr:'E15A9I8N6O6R6S6T6U6L5D3M3C2P2B2F2G2H2V2J1K1Q1W1X1Y1Z1',
    en:'E12A9I9O8N6R6T6L4S4U4D4G3B2C2M2P2F2H2V2W2Y2K1J1X1Q1Z1',
    es:'A12E12O9I6S6N5R5U5D5L4T4C4B2G2M2P2H2F1V1Y1J1Ñ1Q1X1Z1'};
  const VOW=new Set(['A','E','I','O','U']),RARE=new Set(['K','W','X','Y','Z','J','Q','Ñ']);
  const MINW={5:120,6:250};
  const pts=n=>n<=3?1:n===4?2:n===5?3:n===6?5:n===7?7:10+(n-8)*3;
  // Règle de victoire : mot (1 par mot), let (nombre de lettres), bon (bonus mots longs)
  const RN={mot:'Mots',let:'Lettres',bon:'Bonus'};
  const RX={mot:'Mots : chaque mot vaut 1 point.',let:'Lettres : chaque mot vaut son nombre de lettres.',bon:'Bonus : les mots longs rapportent beaucoup plus (3 lettres 1 pt, 5 lettres 3, 8 lettres 10…).'};
  const val=(w,r)=>r==='mot'?1:r==='let'?w.length:pts(w.length);
  const tot=(f,r)=>f.reduce((a,w)=>a+val(w,r),0);
  const sc=(n,r)=>r==='mot'?n+(n>1?' mots':' mot'):r==='let'?n+' lettres':n+' pts';
  const all3=f=>sc(f.length,'mot')+' · '+sc(tot(f,'let'),'let')+' · '+sc(tot(f,'bon'),'bon');
  const fmt=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
  const me=()=>(typeof Duel!=='undefined'&&Duel.me())||'Chris',others=()=>typeof Duel!=='undefined'&&Duel.others?Duel.others():[me()==='Blanca'?'Chris':'Blanca'];
  let OP=null; // adversaire de la partie ou du défi en cours (Chris, Blanca ou Manou)
  const other=()=>OP||others()[0];

  let lang=store.get('bb.pavLang',null);if(!LN[lang])lang=me()==='Blanca'?'es':'fr';
  let size=store.get('bb.pavSize',5);if(size!==5&&size!==6)size=5;
  let rule=store.get('bb.pavRule','let');if(!RN[rule])rule='let';
  const DURS=[120,180,300,600,0]; // 0 = temps illimité
  const fmtD=d=>d?Math.round(d/60)+' min':'∞';
  let dur=store.get('bb.pavDur',180);if(!DURS.includes(dur))dur=180;
  langSel.innerHTML=Object.keys(LN).map(l=>`<option value="${l}">${FLAG[l]} ${LN[l]}</option>`).join('');
  langSel.value=lang;sizeSel.value=String(size);durSel.value=String(dur);

  /* ---------- dictionnaire : liste triée codée par préfixe commun → octets ---------- */
  const DICT={};
  const code=ch=>ch===241?27:ch-96; // a..z → 1..26, ñ → 27
  const ABC=' ABCDEFGHIJKLMNOPQRSTUVWXYZÑ';
  function decode(s){let n=0,tot=0,prev=0;
    for(let i=0;i<s.length;){const k=s.charCodeAt(i++)-65;let j=i;while(j<s.length){const c=s.charCodeAt(j);if(c>=65&&c<=80)break;j++}n++;prev=k+(j-i);tot+=prev;i=j}
    const buf=new Uint8Array(tot),off=new Uint32Array(n+1);let p=0,w=0,pl=0,po=0;
    for(let i=0;i<s.length;){const k=s.charCodeAt(i++)-65;off[w]=p;for(let q=0;q<k;q++)buf[p+q]=buf[po+q];let q=k;
      while(i<s.length){const c=s.charCodeAt(i);if(c>=65&&c<=80)break;buf[p+q++]=code(c);i++}po=p;pl=q;p+=q;w++}
    off[n]=p;return{buf,off,n}}
  async function dict(l){if(DICT[l])return DICT[l];const r=await fetch('pave-'+l+'.txt');if(!r.ok)throw new Error('dico');return DICT[l]=decode(await r.text())}
  // compare le mot i à key[0..len) : <0, 0 (égal), >0 ; 99 = key est un préfixe strict du mot
  function cmp(D,i,key,len){const a=D.off[i],L=D.off[i+1]-a,m=Math.min(L,len);
    for(let q=0;q<m;q++){const d=D.buf[a+q]-key[q];if(d)return d}return L===len?0:L<len?-1:99}
  function lower(D,key,len,lo){let hi=D.n;while(lo<hi){const mid=(lo+hi)>>1;const c=cmp(D,mid,key,len);if(c<0)lo=mid+1;else hi=mid}return lo}
  const toKey=w=>{const a=new Uint8Array(w.length);for(let i=0;i<w.length;i++)a[i]=ABC.indexOf(w[i]);return a};
  function has(D,w){const k=toKey(w),i=lower(D,k,k.length,0);return i<D.n&&cmp(D,i,k,k.length)===0}

  /* ---------- grille ---------- */
  function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function bag(l){const out=[];BAG[l].replace(/(\D)(\d+)/g,(m,c,n)=>{for(let i=0;i<+n;i++)out.push(c)});return out}
  const cellTxt=c=>c==='Q'?'QU':c;
  function nbrs(N){const A=[];for(let i=0;i<N*N;i++){const r=Math.floor(i/N),c=i%N,a=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc;if(rr>=0&&rr<N&&cc>=0&&cc<N)a.push(rr*N+cc)}A.push(a)}return A}
  function solve(D,cells,N){const NB=nbrs(N),found=new Map(),key=new Uint8Array(64),used=new Uint8Array(N*N),path=[];
    const cc=cells.map(c=>[...cellTxt(c)].map(x=>ABC.indexOf(x)));
    function dfs(i,len,lo){const add=cc[i];for(const k of add)key[len++]=k;
      const j=lower(D,key,len,lo);if(j>=D.n){return}const c=cmp(D,j,key,len);if(c!==0&&c!==99)return;
      used[i]=1;path.push(i);
      if(c===0&&len>=3){let w='';for(let q=0;q<len;q++)w+=ABC[key[q]];if(!found.has(w))found.set(w,path.slice())}
      for(const n of NB[i])if(!used[n])dfs(n,len,j);
      used[i]=0;path.pop()}
    for(let i=0;i<N*N;i++)dfs(i,0,0);return found}
  function makeGrid(D,l,N,seed){const R=rng(seed);let best=null;
    for(let t=0;t<60;t++){const b=bag(l);for(let i=b.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
      const cells=[],cnt={};let v=0;for(const c of b){if(cells.length>=N*N)break;if(RARE.has(c)&&cnt[c])continue;cnt[c]=(cnt[c]||0)+1;cells.push(c);if(VOW.has(c))v++}
      if(v<N*N*.3||v>N*N*.5)continue;const all=solve(D,cells,N);
      if(!best||all.size>best.all.size)best={cells,all};if(all.size>=MINW[N])break}
    return best}

  /* ---------- état ---------- */
  // G : {mode:'solo'|'duo'|'ch', seed, lang, size, dur, cells, all(Map), found[], score, left, phase, turn, res[], ch}
  let G=null,sel=[],drag=false,moved=false,flash=null,flashT=0,note='',noteT=0,showPath=null,busy=false,W=300,H=300,cell=50,gap=6,ox=0,oy=0;
  const N=()=>G?G.size:size;
  const exportCh=()=>store.get('bb.pavCh',[]);
  /* ---------- mots ajoutés à la main (liste partagée avec l'autre téléphone par la synchro du Duel) ---------- */
  // bb.pavPlus = {add:{fr:[],es:[],en:[]}, del:{…}} ; l'ensemble utilisé = (mes ajouts ∪ les siens) − (mes retraits ∪ les siens)
  const PL0=()=>({add:{fr:[],es:[],en:[]},del:{fr:[],es:[],en:[]}});
  const myPlus=()=>{const p=store.get('bb.pavPlus',null);return p&&p.add?p:PL0()};
  const words=a=>Array.isArray(a)?a.filter(w=>/^[A-ZÑ]{3,36}$/.test(w)):[];
  function plusSet(l){const a=myPlus(),r=store.get('bb.duelCache',{}),os=others().map(p=>r&&r[p]&&r[p].d&&r[p].d.pavPlus).filter(Boolean);
    const add=new Set([...(a.add[l]||[]),...os.flatMap(o=>words(o.add&&o.add[l]))]),del=new Set([...(a.del[l]||[]),...os.flatMap(o=>words(o.del&&o.del[l]))]);
    for(const w of del)add.delete(w);return add}
  function plusEdit(l,w,on){const p=myPlus();for(const k of ['add','del'])p[k][l]=(p[k][l]||[]).filter(x=>x!==w);(on?p.add:p.del)[l].push(w);
    p.add[l]=p.add[l].slice(-400);p.del[l]=p.del[l].slice(-400);store.set('bb.pavPlus',p);Duel.push().catch(()=>{})}
  function pathFor(w){if(!G)return null;const n=G.size,NB=nbrs(n),used=new Uint8Array(n*n),path=[];
    function dfs(i,k){const t=cellTxt(G.cells[i]);if(w.substr(k,t.length)!==t)return false;used[i]=1;path.push(i);if(k+t.length===w.length)return true;
      for(const j of NB[i])if(!used[j]&&dfs(j,k+t.length))return true;used[i]=0;path.pop();return false}
    for(let i=0;i<n*n;i++)if(dfs(i,0))return path.slice();return null}
  const LNF={fr:'français',es:'espagnol',en:'anglais'};
  // Mes résultats : gardés par adversaire, 8 derniers, plus ceux qui attendent encore son score (10 au plus, 60 jours)
  function keepCh(list){const r=store.get('bb.duelCache',{}),by={};for(const x of list)(by[oppOf(x)||'']=by[oppOf(x)||'']||[]).push(x);
    return Object.values(by).flatMap(L=>{L.sort((a,b)=>a.id-b.id);const last=new Set(L.slice(-8)),wait=new Set(L.filter(x=>!resOf(r,x)&&Date.now()-x.id<60*864e5).slice(-10));return L.filter(x=>last.has(x)||wait.has(x))}).sort((a,b)=>a.id-b.id)}
  // la liste de mots n'est utile à l'autre que pour un défi qu'il n'a pas fini
  const pubCh=()=>{const r=store.get('bb.duelCache',{}),L=keepCh(exportCh()),end=new Set(L.slice(-2));return L.map(x=>end.has(x)||!resOf(r,x)?x:Object.assign({},x,{w:''}))};
  window._pave={export:pubCh,req:()=>reqs(),live:()=>L,plus:()=>myPlus(),best:()=>myBest(),tot:()=>myTot()};

  function msg(t){msgEl.textContent=t}
  function status(){if(!G){msg('');return}
    if(noteT>0&&note){msg(note);return}
    const who=G.mode==='duo'?G.res.length?other()+' · ':me()+' · ':G.mode==='ch'?'Défi · ':G.mode==='live'?'⚡ ':'';
    if(G.phase==='play'&&G.mode==='live')msg(who+fmt(G.left)+' · '+sc(G.score,G.rule)+' · '+other()+' '+(opp?opp.off?'a abandonné':sc(opp.sc||0,G.rule):'…'));
    else if(G.phase==='play')msg(who+'⏱ '+(G.dur?fmt(G.left):'∞')+' · '+sc(G.score,G.rule)+(G.rule!=='mot'?' · '+sc(G.found.length,'mot'):''));
    else if(G.phase==='end')msg('Touche un mot pour le voir dans la grille');
    else msg('')}
  function wordOf(path){return path.map(i=>cellTxt(G.cells[i])).join('')}
  function renderWord(){if(!G){wordEl.textContent='';return}
    if(sel.length){wordEl.textContent=wordOf(sel);wordEl.className='pword'}
    else if(flash&&flashT>0){wordEl.textContent=flash.w+(flash.p?'  +'+flash.p:'');wordEl.className='pword '+flash.k}
    else{wordEl.textContent=G.phase==='play'?'':showPath?showPath.w:'';wordEl.className='pword'}}
  function renderList(){if(!G){listEl.innerHTML='';return}
    if(G.phase==='end'){const all=[...G.all.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b));const f=new Set(G.found),o=G.cmp?new Set(G.cmp):null;
      listEl.innerHTML=`<p class="plh">${G.found.length} / ${all.length} mots trouvés · ${sc(tot(G.found,'let'),'let')} · ${sc(tot(G.found,'bon'),'bon')}${o?' · <span class="pk ok">■</span> '+me()+' <span class="pk o">□</span> '+other():''}</p>`+all.map(w=>`<button class="pw${f.has(w)?' ok':''}${o&&o.has(w)?' o':''}" data-w="${w}">${w}</button>`).join('');
      listEl.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const w=b.dataset.w;showPath={w,p:G.all.get(w)};listEl.querySelectorAll('.cur').forEach(x=>x.classList.remove('cur'));b.classList.add('cur');
        let a=$('#pav-def');if(!a){a=document.createElement('a');a.id='pav-def';a.target='_blank';a.rel='noopener';listEl.prepend(a)}a.href=DICO[G.lang](w.toLowerCase());a.textContent='📖 '+w+' · définition';renderWord()})}
    else listEl.innerHTML=G.found.slice().reverse().map(w=>`<span class="pw ok" data-w="${w}">${w}</span>`).join('')}
  function ui(){$('#g-pav').classList.toggle('fin',!!G&&G.phase==='end');status();renderWord();renderList();[langSel,sizeSel,durSel].forEach(s=>s.disabled=!!G&&G.phase==='play')}

  /* ---------- parties ---------- */
  async function load_(l){if(DICT[l])return DICT[l];busy=true;msg('Chargement du dictionnaire…');try{return await dict(l)}finally{busy=false}}
  async function start(mode,opt){opt=opt||{};const l=opt.lang||lang,n=opt.size||size,d=opt.dur!=null?opt.dur:dur,seed=opt.seed||(1+Math.floor(Math.random()*2e9));
    let D;try{D=await load_(l)}catch(e){msg('Dictionnaire indisponible hors ligne. Ouvre ce jeu une fois avec une connexion.');return}
    const g=makeGrid(D,l,n,seed);
    G={mode,seed,lang:l,size:n,dur:d,rule:RN[opt.rule]?opt.rule:rule,cells:g.cells,all:g.all,found:[],score:0,left:d,phase:opt.phase||'play',res:[],ch:opt.ch||null};
    G.fair=mode==='ch'||mode==='live';if(!G.fair)for(const w of plusSet(l))if(!G.all.has(w)){const pth=pathFor(w);if(pth)G.all.set(w,pth)}
    refused=null;subUI();
    langSel.value=l;sizeSel.value=String(n);durSel.value=String(d);
    sel=[];showPath=null;flash=null;if(!opt.phase){ov.hidden=true;snd(3)}resize();ui()}
  /* ---------- mes scores : records, totaux et historique (bb.pavBest, bb.pavTot, bb.pavHist) ---------- */
  const HMAX=100,KEY=/^[56]-\d+-(mot|let|bon)$/;
  const longW=a=>a.reduce((m,w)=>w.length>m.length?w:m,'');
  const myBest=()=>{const b=store.get('bb.pavBest',{}),o={};for(const k in b)if(KEY.test(k)&&b[k]>0)o[k]=b[k];return o};
  const myHist=()=>{const h=store.get('bb.pavHist',null);return Array.isArray(h)?h:[]};
  // totaux de toujours (la « Nouvelle manche » du Duel ne les remet pas à zéro) : n mots, w victoires, ll longueur du plus long mot, L ce mot
  const myTot=()=>Object.assign({n:0,w:0,ll:0,L:''},store.get('bb.pavTot',null)||{});
  {// première ouverture : on reprend la manche du Duel et les derniers défis
    const C=store.get('bb.pavCh',[]).filter(x=>x&&x.p===me());
    if(!store.get('bb.pavTot',null)){const v=(store.get('bb.season',null)||{}).v||{},L=longW(C.flatMap(x=>x.w?x.w.split(' '):[]));
      store.set('bb.pavTot',{n:v.pavN||0,w:v.pavW||0,ll:Math.max(v.pavL||0,L.length),L:L.length>=(v.pavL||0)?L:''})}
    if(!store.get('bb.pavHist',null))store.set('bb.pavHist',C.map(x=>({id:x.id,t:x.id,m:'ch',l:x.lang,z:x.size,d:x.dur,r:RN[x.r]?x.r:'bon',s:x.s,n:x.n,o:x.by===x.p?x.to:x.by})))}
  function addWin(){window._duel&&window._duel.report('pavW',1,'inc');const t=myTot();t.w++;store.set('bb.pavTot',t)}
  // res : mon résultat ; x : {id, m (mode), o (adversaire), os (son score)}
  function record(res,x){const n=res.found.length,W=longW(res.found);
    window._duel&&window._duel.report('pavN',n,'inc');if(W)window._duel&&window._duel.report('pavL',W.length,'hi');
    const t=myTot();t.n+=n;if(W.length>t.ll||W.length===t.ll&&!t.L){t.ll=W.length;t.L=W}store.set('bb.pavTot',t);
    const k=G.size+'-'+G.dur+'-'+G.rule,b=store.get('bb.pavBest',{});if(res.score>(b[k]||0)){b[k]=res.score;store.set('bb.pavBest',b);res.rec=true}
    if(n){const h=myHist();h.push(Object.assign({t:Date.now(),l:G.lang,z:G.size,d:G.dur,r:G.rule,s:res.score,n},x));store.set('bb.pavHist',h.slice(-HMAX))}}
  function finish(){const res={p:G.mode==='duo'&&G.res.length?other():me(),found:G.found.slice(),score:G.score};
    if(G.mode==='duo'&&!G.res.length){G.res.push(res);G.found=[];G.score=0;G.left=G.dur;G.phase='wait';sel=[];ui();
      Celebrate.ask('Temps écoulé !',me()+' : '+sc(res.score,G.rule)+'. Passe le téléphone à '+other()+'.','C’est parti','Plus tard',()=>{G.phase='play';ui()},()=>{G.phase='wait';ui();waitCard()});return}
    if(G.mode==='solo')record(res,{m:'solo'});
    else if(G.mode==='ch')record(res,{m:'ch',id:G.ch.id,o:other()});
    else if(G.mode==='live')record(res,{m:'live',id:L.id,o:other()});
    else record(G.res[0],{m:'duo',o:other(),os:res.score});
    G.res.push(res);G.phase='end';sel=[];flash=null;flashT=0;snd(2);
    if(G.mode==='live'){liveEnd(res);return}
    if(G.mode==='duo'){const[a,b]=G.res;G.found=a.found;G.cmp=b.found;const win=a.score===b.score?'Égalité !':(a.score>b.score?a.p:b.p)+' gagne !';
      if(a.score>b.score)addWin();
      ui();Celebrate.run('fireworks',win,()=>Celebrate.ask(win,a.p+' : '+sc(a.score,G.rule)+' · '+b.p+' : '+sc(b.score,G.rule),'Revanche','Voir les mots',()=>start('duo',{lang:G.lang,size:G.size,dur:G.dur,rule:G.rule}),null));return}
    if(G.mode==='ch'){const c=G.ch,list=exportCh().filter(x=>x.id!==c.id);
      list.push({id:c.id,by:c.by,to:c.to,lang:G.lang,size:G.size,dur:G.dur,seed:G.seed,r:G.rule,p:me(),s:res.score,n:res.found.length,w:res.found.join(' ').slice(0,1200)});
      store.set('bb.pavCh',keepCh(list));dropReq(c.id);ui();
      Celebrate.run('confetti','Temps écoulé !',async()=>{msg('Envoi du résultat…');try{await Duel.sync()}catch(e){}
        const r=store.get('bb.duelCache',{}),o=resOf(r,{id:c.id,by:c.by,to:c.to});
        if(o){G.cmp=o.w?o.w.split(' '):[];settle(r);ui();const t=res.score===o.s?'Égalité !':res.score>o.s?'Tu gagnes le défi !':other()+' gagne le défi';
          Celebrate.ask(t,me()+' : '+sc(res.score,G.rule)+' · '+other()+' : '+sc(o.s,G.rule),'Voir les mots','Menu',null,menu)}
        else{ui();Celebrate.ask('Défi envoyé','Ton score : '+sc(res.score,G.rule)+'. '+other()+' va jouer la même grille.','Voir les mots','Menu',null,menu)}});return}
    ui();Celebrate.run(res.rec?'fireworks':'confetti',res.rec?'Nouveau record !':'Temps écoulé !',()=>Celebrate.ask(sc(res.score,G.rule),res.found.length+' mots sur '+G.all.size+' · '+sc(tot(res.found,'let'),'let')+' · '+sc(tot(res.found,'bon'),'bon')+' · record '+sc(store.get('bb.pavBest',{})[G.size+'-'+G.dur+'-'+G.rule]||0,G.rule),'Nouvelle grille','Voir les mots',()=>start('solo'),null))}
  function waitCard(){ov.innerHTML=`<div class="card"><h2>Au tour de ${other()}</h2><p>${G.dur?`Même grille, ${fmt(G.dur)} pour trouver le plus de mots.`:'Même grille, sans limite de temps : ☰ pour terminer.'}</p><div class="brow"><button class="btn" id="pav-go">C’est parti</button></div></div>`;ov.hidden=false;$('#pav-go').onclick=()=>{ov.hidden=true;G.phase='play';ui()}}

  /* ---------- défis à deux téléphones (via la synchro du Duel) ---------- */
  // résultats publiés par les autres joueurs, chacun marqué de son nom (_p)
  // tout ce qui vient d'un autre téléphone est vérifié avant usage
  const okG=x=>!!x&&typeof x.id==='number'&&!!LN[x.lang]&&(x.size===5||x.size===6)&&x.dur>=0&&x.dur<=600&&x.seed>0,okP=p=>p==null||Duel.PLAYERS.includes(p);
  const okCh=x=>okG(x)&&typeof x.s==='number'&&okP(x.by)&&okP(x.to);
  const theirs=r=>others().flatMap(p=>{const o=r&&r[p]&&r[p].d;return o&&Array.isArray(o.pavC)?o.pavC.filter(okCh).map(x=>Object.assign({},x,{w:typeof x.w==='string'?x.w:'',_p:p})):[]});
  const mine=()=>exportCh();
  const forMe=x=>x.to?x.to===me():me()!=='Manou'; // anciens défis sans destinataire : entre Chris et Blanca
  // bb.pavReq = mes défis en différé lancés mais pas terminés {id, by, to, lang, size, dur, r, seed}, publiés dès le départ (champ `pavReq`)
  const reqs=()=>{const a=store.get('bb.pavReq',null);return Array.isArray(a)?a.filter(x=>x.by===me()&&Date.now()-x.id<7*864e5):[]};
  const dropReq=id=>store.set('bb.pavReq',reqs().filter(x=>x.id!==id));
  const okReq=x=>x&&typeof x.id==='number'&&LN[x.lang]&&(x.size===5||x.size===6)&&x.dur>0&&x.dur<=600&&x.seed>0;
  const theirReqs=r=>others().flatMap(p=>{const o=r&&r[p]&&r[p].d;return o&&Array.isArray(o.pavReq)?o.pavReq.filter(x=>okReq(x)&&x.by===p&&x.to===me()).map(x=>({id:x.id,by:p,to:me(),lang:x.lang,size:x.size,dur:+x.dur,r:x.r,seed:+x.seed,s:null,_p:p})):[]});
  // défis à jouer : terminés par l'autre, encore en cours chez lui, ou lancés par moi et jamais terminés
  function pending(r){const T=theirs(r).filter(x=>x.by===x._p&&forMe(x)),todo=x=>!mine().some(m=>m.id===x.id);
    return T.concat(theirReqs(r).filter(x=>!T.some(t=>t.id===x.id)),reqs().filter(x=>!(G&&G.phase==='play'&&G.ch&&G.ch.id===x.id)).map(x=>Object.assign({},x,{s:null,_p:x.to}))).filter(todo)}
  const oppOf=m=>m.by===me()?m.to:m.by; // adversaire d'un de mes défis
  const resOf=(r,m)=>theirs(r).find(x=>x.id===m.id&&(!oppOf(m)||x._p===oppOf(m)));
  function settle(r){const won=store.get('bb.pavWon',[]);let ch=false;
    for(const m of mine()){const o=resOf(r,m);if(o&&m.s>o.s&&!won.includes(m.id)){won.push(m.id);ch=true;addWin()}}
    const h=myHist();let hc=false;for(const e of h)if(e.id&&e.os==null){const m=mine().find(x=>x.id===e.id),o=m&&resOf(r,m);if(o){e.os=o.s;hc=true}}
    // nom de l'adversaire toujours tiré du défi lui-même
    for(const e of h){const m=e.id&&mine().find(x=>x.id===e.id),p=m&&oppOf(m);if(p&&e.o!==p){e.o=p;hc=true}}
    if(hc)store.set('bb.pavHist',h);
    if(ch){store.set('bb.pavWon',won.slice(-120));Duel.push().catch(()=>{})}}
  const cr=c=>RN[c.r]?c.r:'bon';
  /* ---------- défi en direct : invitation, départ synchronisé, score de l'autre ---------- */
  // L = mon état publié dans le résumé du Duel (champ pavLive) : {id, by, lang, size, dur, rule, seed, st, start, sc, n, fin, w}
  // st : inv (invitation) · ready (invitée prête) · no (refus) · go (départ fixé) · end (score final) · off (annulé)
  let L=null,LP=null,opp=null,off=0,inflight=false,pollT=0,invShown=null,endT=0,cdLast=-1;const declined=new Set();
  const sNow=()=>Date.now()+off;
  function theirL(r,p){p=p||other();const o=r&&r[p];if(!o||!o.d||!o.d.pavLive)return null;{const x=o.d.pavLive;if(typeof x.id!=='number'||!okP(x.by)||!okP(x.to)||x.st==='inv'&&!(okG(x)&&x.dur>0&&RN[x.rule]))return null}const x=Object.assign({},o.d.pavLive,{_p:p});x._fresh=o.t&&sNow()-Date.parse(o.t)<60000;return x}
  // invitation en direct qui m'est adressée, venant de n'importe quel autre joueur
  const invFor=r=>others().map(p=>theirL(r,p)).find(O=>O&&O.st==='inv'&&O.by===O._p&&(O.to?O.to===me():me()!=='Manou')&&O._fresh&&!declined.has(O.id));
  async function poll(){if(inflight)return;inflight=true;try{const t0=Date.now(),r=await Duel.fetchAll(),t1=Date.now();
      const m=r&&r[me()];if(m&&m.t){const d=Date.parse(m.t)-(t0+t1)/2;off=Math.abs(d)>2500?d:0}onRemote(r)}catch(e){}finally{inflight=false}}
  const pushNow=()=>Duel.push().catch(()=>{});
  const liveTxt=x=>FLAG[x.lang]+' '+x.size+'×'+x.size+' · '+fmtD(x.dur)+' · '+RN[x.rule];
  function card(h){ov.innerHTML='<div class="card">'+h+'</div>';ov.hidden=false}
  // défi en différé : on regarde d'abord si l'autre n'en a pas déjà lancé un
  async function challenge(p){OP=p;card('<h2>📩 Défi en différé</h2><p class="tdet" id="pav-prep">Préparation du défi…</p>');
    try{await Promise.race([Duel.fetchAll(),new Promise(f=>setTimeout(f,7000))])}catch(e){}
    if(ov.hidden||!$('#pav-prep'))return;const r=store.get('bb.duelCache',{}),I=invFor(r);if(I&&I._p===p){invite(I);return}
    const x=pending(r).filter(c=>c._p===p&&c.by===p).pop();if(!x){launchCh(p);return}
    card(`<h2>${p} a déjà lancé un défi</h2><p>${chTxt(x)}</p><div class="brow"><button class="btn" id="pav-ry">Jouer ce défi</button><button class="btn alt" id="pav-rn">Lancer le mien</button></div>`);
    $('#pav-ry').onclick=()=>playCh(x);$('#pav-rn').onclick=()=>launchCh(p)}
  async function launchCh(p){OP=p;const c={id:Duel.newId(),by:me(),to:p};await start('ch',{ch:c});if(!G||G.ch!==c)return;G.t1=Date.now();pollT=2.5;
    store.set('bb.pavReq',reqs().concat(Object.assign({lang:G.lang,size:G.size,dur:G.dur,r:G.rule,seed:G.seed},c)).slice(-4));pushNow()}
  const playCh=c=>{OP=c._p;return start('ch',{lang:c.lang,size:c.size,dur:c.dur,rule:cr(c),seed:c.seed,ch:{id:c.id,by:c.by,to:c.by===me()?c._p:me()}})};
  // les deux ont lancé un défi en même temps : dans les 25 premières secondes, on passe sur le plus ancien
  const early=()=>!!G&&G.mode==='ch'&&G.phase==='play'&&!!G.t1&&Date.now()-G.t1<25000;
  function clash(r){if(!early())return false;const x=theirReqs(r).find(x=>x._p===G.ch.to&&x.id<G.ch.id&&G.ch.id-x.id<120000);if(!x)return false;
    dropReq(G.ch.id);pushNow();G=null;sel=[];drag=false;ui();card(`<h2>${x._p} a lancé un défi en même temps</h2><p>${chTxt(x)}</p><p><small>Vous jouez la même grille.</small></p><div class="brow"><button class="btn" id="pav-rs">Commencer</button></div>`);
    $('#pav-rs').onclick=()=>playCh(x);return true}
  async function liveHost(){const I=invFor(store.get('bb.duelCache',{}));if(I&&I._p===other()){acceptLive(I);return}
    L={id:Duel.newId(),by:me(),to:other(),lang,size,dur,rule,seed:1+Math.floor(Math.random()*2e9),st:'inv'};LP='host';
    await start('live',{lang,size,dur,rule,seed:L.seed,phase:'count'});if(!G)return;
    card(`<h2>⚡ Défi en direct</h2><p>${liveTxt(L)}</p><p class="tdet">En attente de ${other()}…</p><p><small>${other()} doit ouvrir Pavé sur son téléphone : l’invitation y apparaît en quelques secondes.</small></p>${Duel.whoHtml([other()])}<div class="brow"><button class="btn alt" id="pav-lx">Annuler</button></div>`);
    $('#pav-lx').onclick=()=>{liveStop();G=null;ui();menu()};pollT=0;poll()}
  function liveStop(){if(L&&L.st!=='end'){L.st='off';pushNow()}LP=null}
  function invite(x){invShown=x.id;OP=x._p;card(`<h2>⚡ ${other()} t’invite</h2><p>${liveTxt(x)}</p><p><small>La partie démarre en même temps sur les deux téléphones.</small></p><div class="brow"><button class="btn" id="pav-ly">Je suis prêt·e</button><button class="btn alt" id="pav-ln">Pas maintenant</button></div>`);
    $('#pav-ly').onclick=()=>acceptLive(x);
    $('#pav-ln').onclick=()=>{declined.add(x.id);L={id:x.id,by:x.by,to:me(),st:'no'};LP=null;pushNow();invShown=null;menu()}}
  async function acceptLive(x){invShown=x.id;OP=x._p;G=null;L={id:x.id,by:x.by,to:me(),lang:x.lang,size:x.size,dur:x.dur,rule:x.rule,seed:x.seed,st:'ready'};LP='guest';
      await start('live',{lang:x.lang,size:x.size,dur:x.dur,rule:x.rule,seed:x.seed,phase:'count'});if(!G)return;
      card(`<h2>⚡ Prêt·e !</h2><p>${liveTxt(x)}</p><p class="tdet">Départ dans quelques secondes…</p>`);pushNow().then(poll)}
  function go(startS){L.start=startS;L.st='go';G.t0=startS-off;cdLast=-1;card('<h2>⚡ Départ dans</h2><p class="pcd" id="pav-cd"></p>')}
  function onRemote(r){
    if(clash(r))return;
    if(!LP){ // à l'écoute d'une invitation
      const I=invFor(r);
      if(I&&invShown!==I.id){if(!G||G.phase!=='play')invite(I);else{note='⚡ '+I._p+' t’invite (menu ☰)';noteT=6;status()}}
      if(invShown&&(!I||I.id!==invShown)){invShown=null;if(!ov.hidden&&$('#pav-ly'))menu()}
      return}
    const O=theirL(r);
    if(LP==='host'&&L&&L.st==='inv'&&O&&O.st==='inv'&&O.by===O._p&&O.to===me()&&O._fresh&&!declined.has(O.id)&&O.id<L.id){acceptLive(O);return} // invitations croisées : la plus ancienne compte
    if(!G||!L)return;const same=O&&O.id===L.id;
    if(LP==='host'&&L.st==='inv'&&same){if(O.st==='ready'){go(sNow()+6000);pushNow()}
      else if(O.st==='no'){LP=null;L.st='off';G=null;ui();card(`<h2>${other()} ne peut pas jouer maintenant</h2><div class="brow"><button class="btn" id="pav-lm">Menu</button></div>`);$('#pav-lm').onclick=menu}}
    else if(LP==='guest'&&L.st==='ready'&&same){if(O.st==='go'&&O.start)go(O.start);else if(O.st==='off'){LP=null;G=null;ui();card(`<h2>Défi annulé par ${other()}</h2><div class="brow"><button class="btn" id="pav-lm">Menu</button></div>`);$('#pav-lm').onclick=menu}}
    if(same&&G&&G.mode==='live'){opp={sc:O.st==='end'?O.fin:O.sc,off:O.st==='off'};if(G.phase==='play')status()}
    if(same&&L.st==='end'&&LP==='end'&&(O.st==='end'||O.st==='off'))liveResult(O)}
  function liveFrame(dt){if(early()&&(pollT-=dt)<=0){pollT=4;poll()}
    if(!G||G.mode!=='live'||!LP){if(!LP&&!(G&&G.phase==='play')&&watching){pollT-=dt;if(pollT<=0){pollT=5;poll()}}return}
    if(G.phase==='count'&&L.st==='go'){const r=(G.t0-Date.now())/1000;const c=Math.ceil(r);if(c!==cdLast){cdLast=c;const e=$('#pav-cd');if(e)e.textContent=c>0?c:'';if(c>0)snd(5)}
      if(r<=0){G.phase='play';ov.hidden=true;snd(3);ui()}}
    pollT-=dt;if(pollT<=0){pollT=G.phase==='play'?8:2.5;if(L.st!=='go'||G.phase==='play')poll()}
    if(LP==='end'&&Date.now()-endT>45000){LP=null;liveResult(null)}}
  let watching=false;
  function liveEnd(res){L.st='end';L.fin=res.score;L.n=res.found.length;L.w=res.found.join(' ').slice(0,1200);LP='end';endT=Date.now();pollT=1;
    const list=exportCh().filter(x=>x.id!==L.id);list.push({id:L.id,by:L.by,to:L.to,lang:G.lang,size:G.size,dur:G.dur,seed:G.seed,r:G.rule,p:me(),s:res.score,n:res.found.length,w:L.w});store.set('bb.pavCh',keepCh(list));
    ui();card(`<h2>Temps écoulé !</h2><p>${me()} : ${sc(res.score,G.rule)}</p><p class="tdet">En attente du score de ${other()}…</p>`);pushNow()}
  function liveResult(O){LP=null;ov.hidden=true;const mine=G.res[0];
    if(!O||O.st==='off'){Celebrate.ask('Temps écoulé !',me()+' : '+sc(mine.score,G.rule)+'. '+other()+' n’a pas envoyé son score.','Voir les mots','Menu',null,menu);return}
    G.cmp=O.w?O.w.split(' '):[];ui();settle(store.get('bb.duelCache',{}));
    const t=mine.score===O.fin?'Égalité !':mine.score>O.fin?'Tu gagnes le défi !':other()+' gagne le défi';
    Celebrate.run(mine.score>O.fin?'fireworks':'confetti',t,()=>Celebrate.ask(t,me()+' : '+sc(mine.score,G.rule)+' · '+other()+' : '+sc(O.fin,G.rule),'Voir les mots','Menu',null,menu))}
  const chTxt=c=>FLAG[c.lang]+' '+c.size+'×'+c.size+' · '+fmtD(c.dur)+' · '+RN[cr(c)];
  function menu(){const r=store.get('bb.duelCache',{}),P=pending(r);settle(r);langSel.value=lang;sizeSel.value=String(size);durSel.value=String(dur);
    const done=mine().map(m=>({m,o:resOf(r,m)})).filter(x=>x.o).slice(-4).reverse();
    const wait=mine().filter(m=>m.by===me()&&!resOf(r,m)).slice(-20).reverse();
    let h=`<div class="card bsum"><h2>Pavé</h2><p>Relie des lettres voisines (même en diagonale) pour former des mots de 3 lettres ou plus. Chaque case ne sert qu’une fois par mot.</p>
      <p class="tdet">Langue :</p><div class="brow prule">${Object.keys(LN).map(k=>`<button class="btn${k===lang?'':' alt'}" data-o="lang:${k}">${FLAG[k]} ${k.toUpperCase()}</button>`).join('')}</div>
      <p class="tdet">Grille :</p><div class="brow prule">${[5,6].map(k=>`<button class="btn${k===size?'':' alt'}" data-o="size:${k}">${k}×${k}</button>`).join('')}</div>
      <p class="tdet">Durée :</p><div class="brow prule">${DURS.map(k=>`<button class="btn${k===dur?'':' alt'}" data-o="dur:${k}">${fmtD(k)}</button>`).join('')}</div>
      <p class="tdet">Victoire au nombre de :</p><div class="brow prule">${Object.keys(RN).map(k=>`<button class="btn${k===rule?'':' alt'}" data-r="${k}">${RN[k]}</button>`).join('')}</div><p class="tdet"><small>${RX[rule]}</small></p>
      <div class="brow col"><button class="btn alt" id="pav-hall">🏆 Salle des records</button><button class="btn" data-m="solo">🙂 Seul</button></div>
      <p class="tdet">👥 À deux sur ce téléphone avec :</p><div class="brow prule">${others().map(p=>`<button class="btn" data-m="duo:${p}">${p}</button>`).join('')}</div>
      ${dur?`<p class="tdet">⚡ Défi en direct avec :</p><div class="brow prule">${others().map(p=>`<button class="btn" data-m="live:${p}">${p}</button>`).join('')}</div>
      <p class="tdet">📩 Défi en différé avec :</p><div class="brow prule">${others().map(p=>`<button class="btn" data-m="ch:${p}">${p}</button>`).join('')}</div>`:'<p class="tdet"><small>Les défis à distance demandent une durée limitée.</small></p>'}`;
    h+=Duel.whoHtml(others());
    if(P.length)h+=`<p class="tdet">Défis à relever</p><div class="brow col">`+P.map(c=>`<button class="btn" data-p="${c.id}">${c.by===me()?`▶️ ${chTxt(c)} · à terminer contre ${c._p}`:`⚔️ ${chTxt(c)} · ${c._p} : ${c.s==null?'en cours':sc(c.s,cr(c))}`}</button>`).join('')+'</div>';
    if(wait.length)h+=`<p class="tdet">En attente</p>`+wait.map(m=>`<p>${chTxt(m)} · ${m.to||others()[0]} · toi : ${sc(m.s,cr(m))}</p>`).join('');
    if(done.length)h+=`<p class="tdet">Derniers défis</p>`+done.map(({m,o})=>`<p>${chTxt(m)} · ${me()} ${m.s}${m.s>o.s?' 👑':''} – ${o.s}${o.s>m.s?' 👑':''} ${o._p}</p>`).join('');
    const PS=[...plusSet(lang)].sort();h+=`<p class="tdet"><button class="btn alt" id="pav-pl">➕ Mots ajoutés ${FLAG[lang]} : ${PS.length}</button></p>`;
    h+=`<div class="brow"><button class="btn alt" id="pav-sync">🔄 Actualiser</button>${G&&G.phase!=='menu'?'<button class="btn alt" id="pav-close">Fermer</button>':''}</div></div>`;
    ov.innerHTML=h;ov.hidden=false;
    ov.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const[k,v]=b.dataset.o.split(':');
      if(k==='lang'){lang=v;store.set('bb.pavLang',lang);dict(lang).catch(()=>{})}else if(k==='size'){size=+v;store.set('bb.pavSize',size)}else{dur=+v;store.set('bb.pavDur',dur)}menu()});
    ov.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{rule=b.dataset.r;store.set('bb.pavRule',rule);menu()});
    ov.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const[m,p]=b.dataset.m.split(':');if(p)OP=p;if(m==='live')liveHost();else if(m==='ch')challenge(p);else start(m)});
    ov.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const c=P.find(x=>String(x.id)===b.dataset.p);if(c)playCh(c)});
    $('#pav-pl').onclick=plusMenu;$('#pav-hall').onclick=()=>hall('rank');
    $('#pav-sync').onclick=async()=>{$('#pav-sync').textContent='…';try{await Duel.sync()}catch(e){}menu()};
    const cl=$('#pav-close');if(cl)cl.onclick=()=>{ov.hidden=true}}
  /* ---------- salle des records : classement des joueurs et mes scores ---------- */
  // records et totaux publiés par un autre joueur ; à défaut (appli pas encore à jour), ceux de ses derniers défis et du Duel
  function dataOf(p,r){if(p===me())return{ok:true,best:myBest(),tot:myTot()};
    const d=r&&r[p]&&r[p].d;if(!d)return{ok:false,best:{},tot:{}};
    const best={};for(const k in d.pavB||{})if(KEY.test(k)&&+d.pavB[k]>0)best[k]=+d.pavB[k];
    for(const c of Array.isArray(d.pavC)?d.pavC:[]){const k=c.size+'-'+c.dur+'-'+cr(c);if(KEY.test(k)&&c.s>(best[k]||0))best[k]=+c.s}
    return{ok:true,best,tot:d.pavT||{n:d.pavN||0,w:d.pavW||0,ll:d.pavL||0,L:''}}}
  const MED=['🥇','🥈','🥉'];
  // rangs (0 = premier) ; ex æquo = même rang ; null sans score
  const ranks=v=>v.map(x=>x?v.filter(y=>y>x).length:null);
  const catTxt=k=>{const[z,d]=k.split('-');return z+'×'+z+' · '+fmtD(+d)};
  const catSort=(a,b)=>{const x=a.split('-'),y=b.split('-');return x[0]-y[0]||(+x[1]||1e9)-(+y[1]||1e9)};
  const safe=t=>String(t).replace(/[^A-ZÑ]/g,'');
  function hallData(){const P=[me(),...others()],r=store.get('bb.duelCache',{}),D=P.map(p=>dataOf(p,r));
    const keys=[...new Set(D.flatMap(d=>Object.keys(d.best)))].sort(catSort);
    const rows=[['Défis gagnés',D.map(d=>+d.tot.w||0)],['Mots trouvés',D.map(d=>+d.tot.n||0)],['Plus long mot',D.map(d=>+d.tot.ll||0)]].map(([t,v])=>({t,v,g:'tot'}));
    for(const q of Object.keys(RN))for(const k of keys)if(k.endsWith('-'+q))rows.push({t:catTxt(k),k,v:D.map(d=>d.best[k]||0),g:q});
    const M=P.map(()=>[0,0,0]);
    for(const w of rows){w.r=ranks(w.v);if(w.v.filter(x=>x).length>1)w.r.forEach((q,i)=>{if(q!=null)M[i][q]++})}
    return{P,D,rows,M}}
  function hall(tab){const{P,D,rows,M}=hallData();
    let h=`<div class="card bsum phall"><h2>🏆 Salle des records</h2>
      <div class="brow prule">${[['rank','🏆 Classement'],['me','📊 Mes scores']].map(([k,t])=>`<button class="btn${k===tab?'':' alt'}" data-h="${k}">${t}</button>`).join('')}</div>`;
    if(tab==='rank'){
      const cmpM=(a,b)=>M[b][0]-M[a][0]||M[b][1]-M[a][1]||M[b][2]-M[a][2],ord=P.map((p,i)=>i).sort(cmpM);
      h+=ord.map(i=>{const q=ord.filter(j=>cmpM(j,i)<0).length,any=M[i].some(x=>x);
        return`<div class="phr${i?'':' me'}"><b>${any?MED[q]:'–'}</b><b>${P[i]}</b><span>${D[i].ok?M[i].map((n,x)=>MED[x]+' '+n).join('  '):'pas encore synchronisé'}</span></div>`}).join('');
      h+=`<p class="tdet"><small>Médailles gagnées quand au moins deux joueurs ont un score.</small></p>
        <div class="dcols"><span></span>${P.map(p=>`<span>${p}</span>`).join('')}</div>`;
      let g='';for(const w of rows){if(w.g!==g){g=w.g;h+=`<div class="dgame">${g==='tot'?'Totaux':RN[g]}</div>`}
        const duel=w.v.filter(x=>x).length>1;
        h+=`<div class="drow"><span class="dl">${w.t}</span>${w.v.map((x,i)=>`<span class="dv${duel&&w.r[i]===0?' win':''}">${x?(duel?MED[w.r[i]]+' ':'')+x:'–'}</span>`).join('')}</div>`}
      if(rows.length<4)h+='<p class="tdet">Aucun record pour l’instant.</p>'}
    else{const T=D[0].tot,mineR=rows.filter(w=>w.g!=='tot'&&w.v[0]),H=myHist().slice().sort((a,b)=>b.t-a.t),L=safe(T.L||'');
      h+=`<div class="drow ph2"><span class="dl">Mots trouvés</span><span class="dv">${T.n}</span></div><div class="drow ph2"><span class="dl">Défis gagnés</span><span class="dv">${T.w}</span></div>
        <div class="drow ph2"><span class="dl">Plus long mot</span><span class="dv">${L||(T.ll?sc(T.ll,'let'):'–')}</span></div>
        <div class="dgame">Mes records</div>`;
      h+=mineR.length?mineR.map(w=>`<div class="drow ph2"><span class="dl">${w.t} · ${RN[w.g]}</span><span class="dv">${w.v.filter(x=>x).length>1?MED[w.r[0]]+' ':''}${sc(w.v[0],w.g)}</span></div>`).join(''):'<p class="tdet">Aucun record pour l’instant.</p>';
      h+='<div class="dgame">Mes dernières parties</div>';
      const MD={solo:'🙂',duo:'👥',live:'⚡',ch:'📩'};
      h+=H.length?H.map(e=>{const b=D[0].best[e.z+'-'+e.d+'-'+e.r],dt=new Date(e.t);
        return`<div class="drow ph2"><span class="dl">${String(dt.getDate()).padStart(2,'0')}/${String(dt.getMonth()+1).padStart(2,'0')} ${MD[e.m]||''} ${FLAG[e.l]||''} ${e.z}×${e.z} · ${fmtD(e.d)}</span><span class="dv${b&&e.s>=b?' win':''}">${e.os!=null&&e.s>e.os?'👑 ':''}${sc(e.s,e.r)}</span>${e.o?`<small>${e.os==null?'En attente de '+e.o:e.o+' : '+sc(e.os,e.r)}</small>`:''}</div>`}).join(''):'<p class="tdet">Aucune partie pour l’instant.</p>'}
    h+='<div class="brow"><button class="btn" id="pav-hb">Retour</button></div></div>';
    const same=ov.querySelector('.phall'),y=same&&same.dataset.t===tab?same.scrollTop:0;
    ov.innerHTML=h;ov.hidden=false;const c=ov.querySelector('.phall');c.dataset.t=tab;c.scrollTop=y;
    ov.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>hall(b.dataset.h));$('#pav-hb').onclick=menu;
    if(!same)Duel.sync().then(()=>{settle(store.get('bb.duelCache',{}));const e=!ov.hidden&&ov.querySelector('.phall');if(e)hall(e.dataset.t)}).catch(()=>{})}
  function plusMenu(){const PS=[...plusSet(lang)].sort();
    ov.innerHTML=`<div class="card"><h2>➕ Mots ajoutés ${FLAG[lang]}</h2><p><small>Mots refusés par le dictionnaire et ajoutés à la main, partagés avec ${others().join(' et ')}. Touche un mot pour le retirer.</small></p>
      <div class="plist pplus">${PS.length?PS.map(w=>`<button class="pw ok" data-x="${w}">${w} ✕</button>`).join(''):'<p class="plh">Aucun mot pour l’instant.</p>'}</div>
      <div class="brow"><button class="btn" id="pav-plb">Retour</button></div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{plusEdit(lang,b.dataset.x,false);plusMenu()});$('#pav-plb').onclick=menu}
  $('#pav-menu').onclick=()=>{if(G&&G.phase==='play'&&!G.dur&&G.mode!=='live')Celebrate.ask('Terminer la partie ?','Tu verras ton score et tous les mots de la grille.','Terminer','Continuer',()=>{G.left=0;finish()},null);else if(G&&G.phase==='play')Celebrate.ask('Abandonner la partie ?','La grille en cours sera perdue.','Abandonner','Continuer',()=>{if(G&&G.mode==='live')liveStop();G=null;ui();menu()},null);else menu()};
  langSel.onchange=()=>{lang=langSel.value;store.set('bb.pavLang',lang);langSel.blur();dict(lang).catch(()=>{});if(!ov.hidden)menu()};
  sizeSel.onchange=()=>{size=+sizeSel.value;store.set('bb.pavSize',size);sizeSel.blur();if(!ov.hidden)menu()};
  durSel.onchange=()=>{dur=+durSel.value;store.set('bb.pavDur',dur);durSel.blur();if(!ov.hidden)menu()};

  /* ---------- saisie ---------- */
  function hit(x,y,rad){const n=N(),s=cell+gap;const c=Math.floor((x-ox)/s),r=Math.floor((y-oy)/s);if(c<0||r<0||c>=n||r>=n)return-1;
    const cx=ox+c*s+cell/2,cy=oy+r*s+cell/2;return Math.hypot(x-cx,y-cy)<cell*(rad||.46)?r*n+c:-1}
  const adj=(a,b)=>{const n=N();return Math.abs(Math.floor(a/n)-Math.floor(b/n))<=1&&Math.abs(a%n-b%n)<=1&&a!==b};
  const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  function extend(i,x,y){if(i<0)return;const k=sel.indexOf(i);if(k>=0){if(k===sel.length-2&&hit(x,y,.3)===i)sel.pop();return} /* retour en arrière : seulement près du centre */if(!sel.length||adj(sel[sel.length-1],i)){sel.push(i);snd(0,sel.length)}}
  function submit(){if(!G||G.phase!=='play'){sel=[];return}const path=sel;sel=[];if(path.length<1)return;const w=wordOf(path);
    refused=null;info=null;
    if(w.length<3){flash={w,k:'bad'};flashT=1.2;tell('3 lettres minimum')}
    else if(G.found.includes(w)){flash={w,k:'dup',path};flashT=1.2;snd(4);tell('déjà trouvé');ui();
      const c=listEl.querySelector(`[data-w="${w}"]`);if(c){c.classList.remove('blink');void c.offsetWidth;c.classList.add('blink');c.scrollIntoView({block:'nearest'})}return}
    else if(G.all.has(w)||has(DICT[G.lang],w)){const p=val(w,G.rule);G.found.push(w);G.score+=p;if(G.mode==='live'&&L){L.sc=G.score;L.n=G.found.length}flash={w,k:'good',p,path};flashT=.8;snd(1,w.length)}
    else{flash={w,k:'bad',path};flashT=1.5;snd(4);if(w.length>=3)refuse(w,path)}
    ui()}
  /* mot refusé : on propose de l'ajouter et on signale s'il existe dans une autre langue */
  let refused=null,info=null,subT=0;const subEl=$('#pav-sub');
  function tell(t){info=t;subT=2;subUI()}
  function subUI(){if(!G||!refused&&!info){subEl.innerHTML='';return}
    if(!refused){subEl.innerHTML=`<span>${info}</span>`;return}const r=refused;
    subEl.innerHTML=(r.other?`<span>${r.w} : mot ${LNF[r.other]} · grille en ${LNF[G.lang]}</span>`:'<span>pas dans le dictionnaire</span>')+`<button class="btn alt" id="pav-plus">➕ ${r.w} existe</button>`;
    $('#pav-plus').onclick=()=>{plusEdit(G.lang,r.w,true);refused=null;
      if(G.fair||G.phase!=='play'||G.found.includes(r.w)){note='➕ '+r.w+' ajouté (compte dès la prochaine partie)';noteT=3;subUI();status();return}
      G.all.set(r.w,r.path);G.found.push(r.w);const p=val(r.w,G.rule);G.score+=p;flash={w:r.w,k:'good',p,path:r.path};flashT=.8;snd(1,r.w.length);subUI();ui()}}
  function refuse(w,path){refused={w,path};subT=6;subUI();
    const others=Object.keys(LN).filter(x=>x!==G.lang);
    (async()=>{for(const o of others){let D;try{D=await dict(o)}catch(e){continue}if(refused&&refused.w===w&&has(D,w)){refused.other=o;subUI();return}}})()}
  cv.addEventListener('pointerdown',e=>{if(!G||G.phase!=='play'||Celebrate.active())return;const[x,y]=pos(e),i=hit(x,y);if(i<0)return;
    try{cv.setPointerCapture(e.pointerId)}catch(_){}drag=true;moved=false;
    if(sel.length&&i===sel[sel.length-1]){drag=false;submit();return} // touché la dernière lettre : valider (mode lettre par lettre)
    if(sel.length&&!adj(sel[sel.length-1],i)||sel.includes(i))sel=[];extend(i,x,y);lx=x;ly=y;renderWord()});
  let lx=0,ly=0;
  // on suit tout le trajet du doigt entre deux évènements (glissé rapide) pour ne sauter aucune case
  cv.addEventListener('pointermove',e=>{if(!drag)return;const[x,y]=pos(e),d=Math.hypot(x-lx,y-ly),k=Math.max(1,Math.ceil(d/(cell*.15)));
    for(let q=1;q<=k;q++){const px=lx+(x-lx)*q/k,py=ly+(y-ly)*q/k,i=hit(px,py);if(i>=0&&i!==sel[sel.length-1]){moved=true;extend(i,px,py)}}
    lx=x;ly=y;renderWord()});
  const up=()=>{if(!drag)return;drag=false;if(moved)submit();else renderWord()}; // simple toucher : mode lettre par lettre
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

  /* ---------- dessin ---------- */
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
  const ctr=i=>{const n=N(),s=cell+gap;return[ox+(i%n)*s+cell/2,oy+Math.floor(i/n)*s+cell/2]};
  function frame(dt){if(subT>0){subT-=dt;if(subT<=0&&(refused||info)){refused=null;info=null;subUI()}}if(flashT>0){flashT-=dt;if(flashT<=0){flash=null;renderWord()}}if(noteT>0){noteT-=dt;if(noteT<=0)status()}
    liveFrame(dt);
    if(G&&G.phase==='play'&&!busy&&G.dur){const s0=Math.ceil(G.left);G.left=G.mode==='live'?G.dur-(Date.now()-G.t0)/1000:G.left-dt;if(Math.ceil(G.left)!==s0){status();if(G.left<=10&&G.left>0)snd(5)}if(G.left<=0){G.left=0;finish()}}
    const k=DPR();ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H);const n=N();
    const S=n*cell+(n-1)*gap;rr(ox-gap,oy-gap,S+2*gap,S+2*gap,14);ctx.fillStyle='#0e1530';ctx.fill();
    const hide=!G||G.phase==='wait'||G.phase==='menu'||G.phase==='count';
    const fp=flash&&flashT>0&&flash.path?flash.path:showPath&&G&&G.phase==='end'?showPath.p:null;
    const col=flash&&flashT>0?({good:'#4fd67a',dup:'#ffc54d',bad:'#ff5d6c'})[flash.k]:'#35b9f2';
    const on=new Set(sel.length?sel:fp||[]);
    for(let i=0;i<n*n;i++){const[cx,cy]=ctr(i),x=cx-cell/2,y=cy-cell/2;rr(x,y,cell,cell,cell*.18);
      const a=on.has(i);const gr=ctx.createLinearGradient(x,y,x,y+cell);
      if(a&&sel.length){gr.addColorStop(0,'#ffe08a');gr.addColorStop(1,'#f2b632')}else if(a){gr.addColorStop(0,col);gr.addColorStop(1,col)}else{gr.addColorStop(0,'#fbf6e8');gr.addColorStop(1,'#e3d9bf')}
      ctx.fillStyle=hide?'#26336a':gr;ctx.fill();if(!hide){ctx.fillStyle='rgba(0,0,0,.18)';rr(x,y+cell*.86,cell,cell*.14,cell*.07);ctx.fill()}}
    const P=sel.length?sel:fp;if(P&&P.length>1&&!hide){ctx.strokeStyle=sel.length?'#e8901e':'#ffffff';ctx.globalAlpha=sel.length?.55:.45;ctx.lineWidth=cell*.14;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
      P.forEach((i,q)=>{const[x,y]=ctr(i);q?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.globalAlpha=1}
    if(!hide&&G)for(let i=0;i<n*n;i++){const[cx,cy]=ctr(i),t=cellTxt(G.cells[i]);ctx.fillStyle='#1d2340';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='700 '+Math.round(cell*(t.length>1?.42:.56))+'px Fredoka, sans-serif';ctx.fillText(t==='QU'?'Qu':t,cx,cy+1)}}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;W=w;H=h;const n=N(),S=Math.min(w-12,h-12,480);gap=Math.round(S*.022);cell=(S-gap*(n-1))/n;ox=(w-S)/2;oy=(h-S)/2;
    cv.style.width=W+'px';cv.style.height=H+'px';cv.width=Math.round(W*DPR());cv.height=Math.round(H*DPR())}
  new ResizeObserver(resize).observe(stage);
  let AC=null;
  function snd(k,n){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t0=AC.currentTime;
    const f=k===0?380+n*45:k===1?520+n*60:k===2?660:k===3?440:k===4?170:880,o=AC.createOscillator(),v=AC.createGain();o.type=k===4?'square':k===0?'sine':'triangle';o.frequency.value=f;
    v.gain.setValueAtTime(.0001,t0);v.gain.exponentialRampToValueAtTime(k===0?.03:k===4?.025:.07,t0+.01);v.gain.exponentialRampToValueAtTime(.0001,t0+(k===1?.22:.12));o.connect(v).connect(AC.destination);o.start(t0);o.stop(t0+.25)}catch(e){}}

  /* ---------- sauvegarde ---------- */
  function save(){if(!G||G.phase==='end'||G.mode==='live')return null;return{mode:G.mode,seed:G.seed,lang:G.lang,size:G.size,dur:G.dur,rule:G.rule,found:G.found,score:G.score,left:G.left,phase:G.phase,res:G.res,ch:G.ch,op:other()}}
  async function load(o){if(!o||!LN[o.lang]||!(o.size===5||o.size===6)||!o.seed)return;{const p=o.ch?oppOf(o.ch):o.op;if(p&&others().includes(p))OP=p}try{await start(o.mode,{lang:o.lang,size:o.size,dur:o.dur,rule:o.rule||'bon',seed:o.seed,ch:o.ch})}catch(e){return}
    Object.assign(G,{found:o.found||[],score:o.score||0,left:o.left>0?o.left:G.dur,res:o.res||[],phase:o.phase==='wait'?'wait':'play'});
    if(G.phase==='wait')waitCard();ui()}
  function enter(){watching=true;pollT=0;resize();dict(lang).catch(()=>{});if(!G)menu();
    Duel.sync().then(()=>{if(!ov.hidden&&$('#pav-sync')&&(!G||G.phase!=='play'))menu()}).catch(()=>{})}
  ui();
  return{frame,resize,save,load,enter,pause(){watching=false},resume(){watching=true},
    sub:()=>{const rc=store.get('bb.duelCache',{}),I=invFor(rc);if(I)return'⚡ '+I._p+' t’invite !';const P=pending(rc);if(P.length&&P[0].by!==me())return'⚔️ Défi de '+P[0]._p+' à relever';const b=store.get('bb.pavBest',{}),m=Math.max(0,...Object.keys(b).filter(k=>k.endsWith('-'+rule)).map(k=>b[k]));return FLAG[lang]+' '+size+'×'+size+(m?' · record '+sc(m,rule):'')}}
})();
