/* ================= PAIN D'ÉPICES (maisons à décorer en 3D · modèles originaux · three.js chargé à l'ouverture du jeu) ================= */
const Epices=(()=>{
  const cv=$('#epi-cv'),stage=$('#epi-stage'),ov=$('#epi-ov'),msgEl=$('#epi-msg'),tray=$('#epi-tray'),cols=$('#epi-cols');
  const MAX=300,MAXPTS=6000,DAYMS=864e5;
  const COL=['#e8273b','#ff8a1e','#ffd02e','#35b34a','#22a7e0','#8b4fe0','#ff6fb5','#ffffff'],CNAME=['Rouge','Orange','Jaune','Vert','Bleu','Violet','Rose','Blanc'];
  // clé, nom, debout (planté droit quand il est posé sur une surface peu pentue)
  const TOOLS=[['drag','Dragée'],['boul','Boule de gomme'],['maca','Macaron'],['ment','Bonbon à la menthe'],['regl','Réglisse'],['coeu','Cœur'],['etoi','Étoile'],['cane','Sucre d’orge',1],['suce','Sucette',1],['sapi','Sapin',1],['bonh','Bonhomme de neige',1]];
  const TI=Object.fromEntries(TOOLS.map((t,i)=>[t[0],i]));
  const HOUSES={chau:['Chaumière',1.75,10.6],phar:['Phare',2.35,12.6],roul:['Roulotte',1.6,10.2],chat:['Château',2.1,12.4]},HK=Object.keys(HOUSES);
  const THEMES=['Tout en rouge et blanc','Un arc-en-ciel','La maison d’un chat','Seulement des cœurs','Au bord de la mer','Une forêt tout autour','Un visage sur la maison','C’est l’anniversaire de quelqu’un','Quinze bonbons, pas un de plus','Un drapeau inventé','Le ciel étoilé','Un jardin de sucettes','En bleu et jaune','La maison d’une sorcière','La plus chargée possible','Parfaitement symétrique','Une famille de bonshommes de neige','Des spirales de glaçage','Un village en fête','Une seule couleur','Le printemps','Tes initiales en glaçage','Un chemin jusqu’à la porte','En rose et violet'];
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),num=(v,m)=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<=m;

  /* ---------- données : chaque objet est un petit tableau, jamais modifié une fois posé ----------
     bonbon [outil, couleur, x,y,z, qx,qy,qz,qw, taille] · glaçage ['l', couleur, [x,y,z, x,y,z…]] */
  const good=a=>Array.isArray(a)&&COL[a[1]]!==undefined&&(a[0]==='l'?a.length===3&&Array.isArray(a[2])&&a[2].length>=6&&a[2].length<=600&&a[2].length%3===0&&a[2].every(v=>num(v,12))
    :TI[a[0]]!==undefined&&a.length===10&&a.slice(2).every(v=>num(v,12))&&a[9]>.1&&a[9]<3);
  function clean(L){let p=0;return(Array.isArray(L)?L:[]).filter(a=>good(a)&&(a[0]!=='l'||(p+=a[2].length)<=MAXPTS)).slice(0,MAX)}
  const S=(()=>{let o=store.get('bb.epi',null);if(!obj(o))o={};const h={};for(const k of HK)h[k]=clean(obj(o.h)&&o.h[k]);const d=obj(o.d)?o.d:{};
    return{q:[1,1.5,2].includes(o.q)?o.q:2,k:HOUSES[o.k]?o.k:HK[0],h,t:TI[o.t]!==undefined||o.t==='l'?o.t:'drag',c:COL[o.c]!==undefined?o.c:0,d:{n:num(d.n,1e6)?d.n:0,L:clean(d.L),ok:!!d.ok}}})();
  const today=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAYMS)};
  const dayHouse=n=>HK[(n+Math.floor(n/THEMES.length))%HK.length],dayTheme=n=>THEMES[n%THEMES.length];
  let daily=false,dayN=0,items=S.h[S.k],hist={},T=null,G=null,loading=null,dirty=true,anim=null,tool=S.t,msgT=0;
  const slot=()=>daily?'day':S.k,house=()=>daily?dayHouse(dayN):S.k;
  const H=()=>hist[slot()]||(hist[slot()]={u:[],r:[]});
  function keep(){if(daily)S.d.L=items;else S.h[S.k]=items;store.set('bb.epi',S)}
  // annuler / rétablir : on garde les listes d'avant ; tout passe par ici, même la gomme et la remise à zéro
  function put(L,pop){const h=H();h.u.push(items);if(h.u.length>80)h.u.shift();h.r=[];items=L;anim=pop?{i:L.length-1,t:0}:null;keep();sync()}
  function step(a,b){const h=H();if(!h[a].length)return;h[b].push(items);items=h[a].pop();anim=null;keep();sync();snd(1)}

  /* ---------- son ---------- */
  let AC=null;
  function snd(k){if(store.get('bb.mute',false))return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),v=AC.createGain(),f=[420+rnd(5)*70,300,210][k];
    o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(k===2?.6:1.7),t+.08);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.12,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+.15);o.connect(v).connect(AC.destination);o.start(t);o.stop(t+.17)}catch(e){}}

  /* ---------- fabrique de formes : tout est fusionné avec une couleur par sommet, pour dessiner en très peu de passes ---------- */
  const lin=c=>new T.Color(c).convertSRGBToLinear();
  function mold(){const parts={};
    return{parts,add(mat,col,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
        const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m);(parts[mat]=parts[mat]||[]).push([g,lin(col)])},
      merge(mat){const L=parts[mat]||[];let n=0;for(const[g]of L)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
        for(const[g,c]of L){const p=g.attributes.position.array,q=g.attributes.normal.array;P.set(p,o*3);N.set(q,o*3);
          for(let i=0;i<p.length/3;i++){const j=(o+i)*3;C[j]=c.r;C[j+1]=c.g;C[j+2]=c.b;
            // texture projetée selon la face dominante du triangle
            const k=i-i%3,a=Math.abs(q[k*3]),b=Math.abs(q[k*3+1]),d=Math.abs(q[k*3+2]);U[(o+i)*2]=(a>b&&a>d?p[i*3+2]:p[i*3])*.45;U[(o+i)*2+1]=(b>a&&b>d?p[i*3+2]:p[i*3+1])*.45}
          o+=p.length/3;g.dispose()}
        const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(P,3));r.setAttribute('normal',new T.BufferAttribute(N,3));r.setAttribute('color',new T.BufferAttribute(C,3));r.setAttribute('uv',new T.BufferAttribute(U,2));return r}}}
  const seed=a=>()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};

  /* ---------- les maisons ---------- */
  const PAIN='#c98542',PAIN2='#b06f33',CHOC='#6b3a20',CHOC2='#7d4728',SUC='#f0eae2';
  function builder(k){
    const M=mold(),R=seed(k.charCodeAt(0)*77+k.charCodeAt(3)),box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,n=24)=>new T.CylinderGeometry(a,b,h,n),ball=new T.SphereGeometry(1,9,7);
    const pain=(g,x,y,z,o={})=>{for(const m of o.vu?['pain']:['pain','hit'])M.add(m,o.c||PAIN,g,x,y,z,o.rx,o.ry,o.rz)}; // biscuit ; « hit » = surface simplifiée où l'on pose les bonbons
    const deco=(c,g,x,y,z,o={})=>M.add('lisse',c,g,x,y,z,o.rx,o.ry,o.rz,o.sx,o.sy,o.sz);   // sucre lisse
    // cordon de glaçage à la poche : perles serrées, avec coulures si « drip »
    function cord(a,b,r=.075,drip=0){const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B),n=Math.max(1,Math.round(L/(r*1.35))),p=new T.Vector3();
      for(let i=0;i<=n;i++){p.lerpVectors(A,B,i/n);const q=r*(.9+R()*.28);deco(SUC,ball,p.x,p.y,p.z,{sx:q});if(drip&&R()<.42){const h=drip*(.5+R()*.9);deco(SUC,ball,p.x,p.y-h*.55,p.z,{sx:q*.72,sy:h*.7})}}}
    function ring(x,y,z,rad,r=.075,drip=0){const n=Math.round(rad*6.283/(r*1.35));for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=r*(.9+R()*.28),X=x+Math.cos(a)*rad,Z=z+Math.sin(a)*rad;deco(SUC,ball,X,y,Z,{sx:q});if(drip&&R()<.42){const h=drip*(.5+R()*.9);deco(SUC,ball,X,y-h*.55,Z,{sx:q*.72,sy:h*.7})}}}
    // repère local posé sur un mur : (u vers la droite, v vers le haut, w vers l'extérieur)
    const wall=(x,y,z,ry)=>(u,v,w)=>[x+Math.cos(ry)*u+Math.sin(ry)*w,y+v,z-Math.sin(ry)*u+Math.cos(ry)*w];
    function win(x,y,z,ry,w=.5,h=.6){const f=wall(x,y,z,ry),o={ry};M.add('lum','#ffd873',box(w,h,.06),...f(0,0,.01),0,ry,0);
      for(const s of[-1,1]){deco(SUC,box(.07,h+.14,.1),...f(s*(w/2+.02),0,.03),o);deco(SUC,box(w+.14,.07,.1),...f(0,s*(h/2+.02),.03),o)}
      deco(SUC,box(.04,h,.08),...f(0,0,.03),o);deco(SUC,box(w,.04,.08),...f(0,0,.03),o);cord(f(-w/2-.08,-h/2-.06,.08),f(w/2+.08,-h/2-.06,.08),.06,.1)}
    function door(x,y,z,ry,w=.72,h=1.02,c='#d8476b'){const f=wall(x,y,z,ry);deco(c,box(w,h,.1),...f(0,h/2,.03),{ry});const d=cyl(w/2,w/2,.1,28);d.rotateX(Math.PI/2);deco(c,d,...f(0,h,.03),{ry});
      for(let i=-1;i<=1;i++)deco('#'+new T.Color(c).multiplyScalar(.75).getHexString(),box(.025,h*.95,.02),...f(i*w*.25,h*.5,.085),{ry});deco('#ffd02e',ball,...f(w*.33,h*.52,.12),{sx:.055});
      for(const s of[-1,1])cord(f(s*(w/2+.05),.04,.07),f(s*(w/2+.05),h,.07),.055);let p=null;for(let i=0;i<=8;i++){const a=i/8*Math.PI,q=f(Math.cos(a)*(w/2+.05),h+Math.sin(a)*(w/2+.05),.07);if(p)cord(p,q,.055);p=q}}
    // toit à deux pentes couvert d'écailles en chocolat ; faîte le long de z
    function roof(cx,cz,w,d,y,p,over=.28){const a=Math.atan2(p,w/2),L=Math.hypot(w/2,p)+over,D=d+over*1.6,t=.14;
      for(const s of[-1,1]){const ux=Math.cos(a)*s,uy=-Math.sin(a),nx=Math.sin(a)*s,ny=Math.cos(a),at=(l,h,z)=>[cx+ux*l+nx*h,y+p+uy*l+ny*h,cz+z];
        pain(box(L,t,D),...at(L/2,t/2,0),{rz:-a*s,c:CHOC,vu:1});M.add('hit',CHOC,box(L,t+.07,D),...at(L/2,t/2+.035,0),0,0,-a*s);
        const rows=Math.max(3,Math.round(L/.34)),n=Math.round(D/.36),g=cyl(.2,.2,.07,12);
        for(let r=0;r<rows;r++)for(let i=0;i<n+(r%2);i++){const z=-D/2+(i+(r%2?0:.5))*D/n;if(Math.abs(z)>D/2-.02&&r%2===0)continue;
          const zz=Math.max(-D/2+.1,Math.min(D/2-.1,z)),[X,Y,Z]=at((r+.62)*L/rows,t+.03,zz);M.add('pain',R()<.5?CHOC:CHOC2,g,X,Y,Z,0,0,-a*s+.1*s*-1,1,1,.94)}
        cord(at(L,t*.6,-D/2),at(L,t*.6,D/2),.1,.22);for(const e of[-1,1])cord(at(.05,t*.7,e*D/2),at(L,t*.7,e*D/2),.085,.1)}
      cord([cx,y+p+t*1.25,cz-D/2],[cx,y+p+t*1.25,cz+D/2],.13)}
    function gable(cx,cz,w,d,h,p,y=0){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(0,h+p);s.lineTo(-w/2,h);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);pain(g,cx,y,cz);
      for(const a of[-1,1]){cord([cx+a*w/2,y+.05,cz-d/2],[cx+a*w/2,y+.05,cz+d/2],.09);cord([cx-w/2,y+.05,cz+a*d/2],[cx+w/2,y+.05,cz+a*d/2],.09);for(const b of[-1,1])cord([cx+a*w/2,y+.1,cz+b*d/2],[cx+a*w/2,y+h-.05,cz+b*d/2],.07)}roof(cx,cz,w,d,y+h,p)}
    function round(x,y,z,r,c='#ffd873'){const g=cyl(r,r,.06,24);g.rotateX(Math.PI/2);M.add('lum',c,g,x,y,z+.01);const n=Math.round(r*6.283/.08);for(let i=0;i<n;i++){const a=i/n*6.283;deco(SUC,ball,x+Math.cos(a)*(r+.03),y+Math.sin(a)*(r+.03),z+.04,{sx:.06})}deco(SUC,box(r*2,.04,.08),x,y,z+.03);deco(SUC,box(.04,r*2,.08),x,y,z+.03)}
    ({
      chau(){gable(0,0,3.3,2.7,1.65,1.75);door(0,0,1.35,0);win(-1.08,.95,1.35,0);win(1.08,.95,1.35,0);round(0,2.28,1.35,.26);
        for(const s of[-1,1]){win(s*1.65,.95,.62,s*Math.PI/2);win(s*1.65,.95,-.62,s*Math.PI/2)}win(-.75,.95,-1.35,Math.PI);win(.75,.95,-1.35,Math.PI);
        pain(box(.5,1.5,.5),.95,3.05,-.6,{c:PAIN2});for(const a of[-.25,.25]){cord([.7,3.8,-.6+a],[1.2,3.8,-.6+a],.09,.16);cord([.95+a,3.8,-.85],[.95+a,3.8,-.35],.09,.16)}
        pain(box(1.1,.14,.5),0,.07,1.66,{c:PAIN2})},
      phar(){const Y=[0,.85,1.7,2.55,3.4],r=y=>1.12-y*.115;for(let i=0;i<4;i++)pain(cyl(r(Y[i+1]),r(Y[i]),.85,40),.25,Y[i]+.425,0,{c:i%2?'#f3b9c8':PAIN});for(let i=1;i<4;i++)ring(.25,Y[i],0,r(Y[i])+.02,.06,i===3?.12:0);ring(.25,.05,0,r(0)+.02,.1);
        pain(cyl(1.02,.86,.18,40),.25,3.49,0,{c:CHOC});ring(.25,3.58,0,1,.075,.2);for(let i=0;i<14;i++){const a=i/14*6.283;deco(SUC,cyl(.028,.028,.34,8),.25+Math.cos(a)*.92,3.78,Math.sin(a)*.92)}const t=new T.TorusGeometry(.92,.035,8,40);t.rotateX(Math.PI/2);deco('#e8273b',t,.25,3.96,0);
        M.add('lum','#ffe08a',cyl(.5,.5,.72,28),.25,3.94,0);for(let i=0;i<8;i++){const a=i/8*6.283;deco(CHOC2,box(.05,.74,.05),.25+Math.cos(a)*.5,3.94,Math.sin(a)*.5,{ry:-a})}
        pain(new T.ConeGeometry(.82,.95,36),.25,4.77,0,{c:CHOC});ring(.25,4.32,0,.8,.085,.16);deco('#e8273b',ball,.25,5.3,0,{sx:.13});
        gable(-1.75,.15,1.7,1.9,1.05,.85);door(-1.75,0,1.1,0,.56,.72,'#2c8fc4');win(-2.6,.62,.15,-Math.PI/2,.5,.42);
        for(const[a,y]of[[0,1.28],[0,2.98]]){const rr=r(y)+.0;win(.25+Math.sin(a)*rr,y,Math.cos(a)*rr,a,.4,.46)}win(.25+Math.sin(1.75)*r(2.1),2.1,Math.cos(1.75)*r(2.1),1.75,.4,.46);
        const c=['#a9683a','#8f5530','#bb7a47'];for(let i=0;i<15;i++){const a=-1+i*.245,d=1.35+R()*.55,s=.16+R()*.2;const A=R()*3,B=R()*3;for(const m of['pain','hit'])M.add(m,c[i%3],new T.DodecahedronGeometry(1,0),.25+Math.cos(a)*d,s*.5,-Math.sin(a)*d,A,B,0,s,s*.85,s)}},
      roul(){const y=.78,w=2,L=3.5,h=1.45;pain(box(L,.16,w),0,y-.08,0,{c:CHOC});pain(box(L-.2,h,w-.16),0,y+h/2,0);
        const A=new T.Shape();A.absellipse(0,0,w/2+.2,.72,0,Math.PI,false);A.lineTo(w/2+.2,0);const g=new T.ExtrudeGeometry(A,{depth:L+.3,bevelEnabled:false,curveSegments:22});g.translate(0,0,-(L+.3)/2);pain(g,0,y+h,0,{ry:Math.PI/2,c:'#8e4f9e'});
        for(const s of[-1,1]){cord([-(L+.3)/2,y+h,s*(w/2+.2)],[(L+.3)/2,y+h,s*(w/2+.2)],.09,.22);let p=null;for(let i=0;i<=14;i++){const a=i/14*Math.PI,q=[s*(L+.3)/2,y+h+Math.sin(a)*.72,Math.cos(a)*(w/2+.2)];if(p)cord(p,q,.08);p=q}
          for(const e of[-1,1])cord([s*(L-.2)/2,y+.05,e*(w/2-.08)],[s*(L-.2)/2,y+h-.05,e*(w/2-.08)],.065);cord([-L/2,y-.02,s*w/2],[L/2,y-.02,s*w/2],.07)}
        door(-.95,y,.92,0,.66,.86,'#22a07a');win(.35,y+.78,.92,0,.56,.56);win(1.18,y+.78,.92,0,.42,.56);win(-.8,y+.78,-.92,Math.PI,.56,.56);win(.6,y+.78,-.92,Math.PI,.56,.56);win(L/2-.1,y+.8,0,Math.PI/2,.7,.56);win(-L/2+.1,y+.8,0,-Math.PI/2,.7,.56);
        // roues en bretzel : jante, rayons, moyeu
        for(const x of[-1.12,1.12])for(const s of[-1,1]){const z=s*(w/2+.06);deco('#e9a63a',new T.TorusGeometry(.5,.09,10,32),x,.56,z);for(let i=0;i<4;i++)deco('#fff3dc',cyl(.035,.035,.96,8),x,.56,z,{rz:i*Math.PI/4});deco('#e8273b',ball,x,.56,z+s*.05,{sx:.13,sy:.13,sz:.1})}
        for(let i=0;i<3;i++)pain(box(.78,.1,.3),-.95,.66-i*.24,1.16+i*.26,{c:PAIN2});
        pain(cyl(.13,.13,.75,16),.95,y+h+.95,-.35,{c:PAIN2});ring(.95,y+h+1.32,-.35,.14,.07,.1);for(const s of[-1,1])deco(CHOC2,cyl(.05,.05,1.1,8),-L/2-.4,.62,s*.45,{rz:Math.PI/2-.16})},
      chat(){const tour=(x,z,r,h,c)=>{pain(cyl(r,r*1.06,h,32),x,h/2,z);pain(cyl(r+.13,r,.2,32),x,h+.08,z,{c:PAIN2});ring(x,h+.19,z,r+.12,.08,.2);pain(new T.ConeGeometry(r+.1,r*2.3,32),x,h+.18+r*1.15,z,{c});ring(x,.06,z,r*1.06+.02,.09);deco(SUC,cyl(.02,.02,.55,6),x,h+.3+r*2.3,z);const f=new T.Shape();f.moveTo(0,0);f.lineTo(.42,.13);f.lineTo(0,.26);f.closePath();const g=new T.ExtrudeGeometry(f,{depth:.03,bevelEnabled:false});deco(c,g,x,h+.3+r*2.3,z)};
        pain(box(3,2,2.3),0,1,0);for(const s of[-1,1]){for(let i=-3;i<=3;i++)pain(box(.3,.34,.24),i*.43,2.17,s*1.03,{c:PAIN2});for(let i=-2;i<=2;i++)pain(box(.24,.34,.3),s*1.38,2.17,i*.42,{c:PAIN2});cord([-1.5,2,s*1.17],[1.5,2,s*1.17],.08,.2);cord([s*1.52,2,-1.15],[s*1.52,2,1.15],.08,.2);cord([-1.5,.05,s*1.17],[1.5,.05,s*1.17],.09);cord([s*1.52,.05,-1.15],[s*1.52,.05,1.15],.09)}
        tour(-1.6,1.05,.58,2.75,'#d8476b');tour(1.6,1.05,.58,2.75,'#d8476b');tour(-1.5,-1.1,.5,2.45,'#2c8fc4');tour(1.5,-1.1,.5,2.45,'#2c8fc4');
        {const s=new T.Shape();s.moveTo(-.65,1.95);s.lineTo(.65,1.95);s.lineTo(.65,3.45);s.lineTo(0,4.5);s.lineTo(-.65,3.45);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false});pain(g,0,0,-.85)}roof(0,-.25,1.3,1.2,3.45,1.05,.18);win(0,2.85,.35,0,.42,.52);door(0,0,1.15,0,.95,.92,'#7d4728');
        for(const s of[-1,1]){round(s*.82,1.5,1.15,.17);round(s*1.6,2.05,1.64,.17);win(s*1.5,1.15,0,s*Math.PI/2,.5,.6)}win(0,1.15,-1.15,Math.PI,.8,.6)}
    })[k]();
    return M}

  /* ---------- les bonbons : « t » prend la couleur choisie, « f » garde la sienne ; base en z=0 (collé) ou en y=0 (debout) ---------- */
  function candies(){const ball=new T.SphereGeometry(1,20,14),cyl=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n),out={};
    const mk=(k,f)=>{const M=mold();f((c,g,...a)=>M.add(c==='t'?'t':'f',c==='t'?'#ffffff':c,g,...a));out[k]=M};
    const ext=(s,d)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.035,bevelThickness:.04,bevelSegments:3,curveSegments:8});
    mk('drag',a=>a('t',ball,0,0,.06,0,0,0,.17,.17,.1));
    mk('boul',a=>{const P=[[0,0],[.2,0],[.215,.03],[.19,.16],[.13,.25],[.05,.285],[0,.29]].map(p=>new T.Vector2(...p));a('t',new T.LatheGeometry(P,24),0,0,0,Math.PI/2);for(let i=0;i<26;i++){const t=i*2.4,h=.03+(i/26)*.22,r=.205-h*h*1.6;a('#ffffff',new T.BoxGeometry(.022,.022,.022),Math.cos(t)*r,Math.sin(t)*r,h,i,t)}});
    mk('maca',a=>{for(const z of[.05,.2])a('t',ball,0,0,z,0,0,0,.21,.21,.085);a('#fff3dc',cyl(.2,.2,.07),0,0,.125,Math.PI/2)});
    mk('ment',a=>{a('#ffffff',cyl(.21,.21,.085,30),0,0,.045,Math.PI/2);for(let i=0;i<6;i++){const s=new T.Shape(),n=8,w=.5;for(let j=0;j<=n;j++){const r=.03+.18*j/n,t=i*Math.PI/3+j/n*.9;s[j?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)}for(let j=n;j>=0;j--){const r=.03+.18*j/n,t=i*Math.PI/3+j/n*.9+w;s.lineTo(Math.cos(t)*r,Math.sin(t)*r)}a('t',new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false}))}});
    mk('regl',a=>{const p=[];for(let i=0;i<=60;i++){const t=i/60*Math.PI*5,r=.03+i/60*.18;p.push(new T.Vector3(Math.cos(t)*r,Math.sin(t)*r,.04))}a('#2b2030',new T.TubeGeometry(new T.CatmullRomCurve3(p),90,.036,7,false));a('t',ball,0,0,.06,0,0,0,.06,.06,.045)});
    mk('coeu',a=>{const s=new T.Shape();s.moveTo(0,-.19);s.bezierCurveTo(-.3,.02,-.19,.24,0,.1);s.bezierCurveTo(.19,.24,.3,.02,0,-.19);a('t',ext(s,.06),0,0,.04)});
    mk('etoi',a=>{const s=new T.Shape();for(let i=0;i<10;i++){const t=Math.PI/2+i*Math.PI/5,r=i%2?.1:.21;s[i?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)}s.closePath();a('t',ext(s,.05),0,0,.04)});
    mk('cane',a=>{const pts=[];for(let i=0;i<=6;i++)pts.push(new T.Vector3(0,i*.1,0));for(let i=1;i<=7;i++){const t=Math.PI-i/7*Math.PI*1.08;pts.push(new T.Vector3(.14+Math.cos(t)*.14,.6+Math.sin(t)*.14,0))}const c=new T.CatmullRomCurve3(pts),n=13;for(let i=0;i<n;i++){const q=[];for(let j=0;j<=3;j++)q.push(c.getPointAt((i+j/3)/n));a(i%2?'t':'#ffffff',new T.TubeGeometry(new T.CatmullRomCurve3(q),5,.05,9,false))}for(const u of[0,1]){const p=c.getPointAt(u);a('#ffffff',ball,p.x,p.y,p.z,0,0,0,.05)}});
    mk('suce',a=>{a('#fffaf2',cyl(.022,.022,.55,8),0,.27,0);a('t',cyl(.22,.22,.09,32),0,.72,0,Math.PI/2);const p=[];for(let i=0;i<=50;i++){const t=i/50*Math.PI*4.6,r=.015+i/50*.18;p.push(new T.Vector3(Math.cos(t)*r,.72+Math.sin(t)*r,0))}for(const z of[-.047,.047])a('#ffffff',new T.TubeGeometry(new T.CatmullRomCurve3(p),70,.018,5,false),0,0,z)});
    mk('sapi',a=>{a('#7d4728',cyl(.06,.07,.2,10),0,.1,0);[[.4,.42,.36],[.31,.38,.62],[.2,.34,.87]].forEach(([r,h,y],i)=>{a('#2f9a4d',new T.ConeGeometry(r,h,18),0,y,0);for(let j=0;j<7;j++){const t=j/7*6.283+i;a(j%2?'t':'#ffffff',ball,Math.cos(t)*r*.93,y-h*.44,Math.sin(t)*r*.93,0,0,0,.042)}});a('#ffd02e',ball,0,1.07,0,0,0,0,.06)});
    mk('bonh',a=>{a('#e9eef3',ball,0,.2,0,0,0,0,.22);a('#e9eef3',ball,0,.49,0,0,0,0,.16);a('#e9eef3',ball,0,.72,0,0,0,0,.12);a('t',new T.TorusGeometry(.115,.038,8,20),0,.62,0,Math.PI/2);a('t',new T.BoxGeometry(.06,.17,.03),.07,.53,.15,-.25,0,.15);a('#ff8a1e',new T.ConeGeometry(.026,.13,8),0,.72,.16,Math.PI/2);for(const s of[-1,1])a('#2b2030',ball,s*.045,.76,.1,0,0,0,.017);for(const y of[.45,.53])a('#2b2030',ball,-.02,y,.155,0,0,0,.018);a('#4a2a18',cyl(.1,.1,.13,16),0,.88,0);a('#4a2a18',cyl(.16,.16,.025,18),0,.82,0)});
    return out}

  /* ---------- scène ---------- */
  function texture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),R=seed(5);g.fillStyle='#f3ece4';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){const v=R();g.fillStyle=v<.6?'rgba(120,70,30,.10)':v<.9?'rgba(255,255,255,.16)':'rgba(80,40,15,.28)';g.beginPath();g.arc(R()*256,R()*256,v<.9?2+R()*7:.8+R()*1.6,0,7);g.fill()}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return t}
  function init(){const r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.outputEncoding=T.sRGBEncoding;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
    const sc=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.5,60);sc.add(new T.HemisphereLight(0xfff6ea,0xd9a77c,.62));const sun=new T.DirectionalLight(0xfff0d8,.82);sun.position.set(5,9,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5.5,right:5.5,top:6,bottom:-5,near:2,far:24});sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;sc.add(sun);const fill=new T.DirectionalLight(0xcfe3ff,.25);fill.position.set(-6,4,-5);sc.add(fill);
    const V=T.VertexColors||true,mats={pain:new T.MeshPhongMaterial({vertexColors:V,map:texture(),shininess:6,specular:0x1a120a}),lisse:new T.MeshPhongMaterial({vertexColors:V,shininess:50,specular:0x333333}),lum:new T.MeshBasicMaterial({vertexColors:V}),t:new T.MeshPhongMaterial({shininess:90,specular:0x666666}),f:new T.MeshPhongMaterial({vertexColors:V,shininess:60,specular:0x444444})};
    const solid=new T.Group(),trim=new T.Group(),lines=new T.Group(),deco=new T.Group();sc.add(solid,trim,lines,deco);
    const P=[[0,-.5],[4.5,-.5],[4.66,-.34],[4.6,-.1],[4.35,0],[0,0]].map(p=>new T.Vector2(...p)),snow=new T.Mesh(new T.LatheGeometry(P,64),new T.MeshPhongMaterial({color:lin('#dde6ef'),shininess:12,side:T.DoubleSide}));snow.receiveShadow=true;sc.add(snow);
    const C=candies(),inst={};for(const[k]of TOOLS){inst[k]=[];for(const m of['t','f'])if(C[k].parts[m]){const g=C[k].merge(m),I=new T.InstancedMesh(g,mats[m],MAX);if(m==='t')I.setColorAt(0,new T.Color(1,1,1));I.count=0;I.castShadow=true;I.frustumCulled=false;I.userData={k,m};deco.add(I);inst[k].push(I)}}
    G={r,sc,cam,sun,mats,solid,trim,lines,deco,inst,snow,ray:new T.Raycaster(),th:.5,ph:1.22,d:1,W:0,H:0,q:S.q,slow:0,lm:new Map(),cur:''};
    G.sets={};cv.addEventListener('webglcontextlost',e=>{e.preventDefault();G.lost=true;pen=null;ptr.clear();say('La 3D s’est arrêtée, elle redémarre…');clearTimeout(G.lt);G.lt=setTimeout(()=>{if(G.lost&&active==='epi')Celebrate.ask('La 3D s’est arrêtée','Ta décoration est enregistrée.','Relancer','Plus tard',()=>location.reload(),()=>show('home'))},5000)});
    cv.addEventListener('webglcontextrestored',()=>{clearTimeout(G.lt);G.lost=false;G.sz='';G.q=Math.min(G.q,1.5);S.q=G.q;msgT=0;sync();icons()})}
  function houseSet(k){if(!G.sets[k]){const M=builder(k),s=G.sets[k]={};for(const m of['pain','lisse','lum'])if(M.parts[m]){const e=new T.Mesh(M.merge(m),G.mats[m]);e.castShadow=m!=='lum';e.receiveShadow=m!=='lum';s[m]=e}s.hit=[new T.Mesh(M.merge('hit'),G.mats.pain)];if(s.lum)s.hit.push(s.lum)}return G.sets[k]}
  function setHouse(k){if(G.cur===k)return;G.cur=k;for(const g of[G.solid,G.trim])while(g.children.length)g.remove(g.children[0]);const s=houseSet(k);G.hit=s.hit;G.solid.add(s.pain);if(s.lum)G.solid.add(s.lum);if(s.lisse)G.trim.add(s.lisse)}
  function lineMesh(pts,c){const P=[];for(let i=0;i<pts.length;i+=3)P.push(new T.Vector3(pts[i],pts[i+1],pts[i+2]));const r=.062,parts=[new T.TubeGeometry(new T.CatmullRomCurve3(P,false,'centripetal'),Math.min(360,P.length*3),r,7,false)];for(const e of[P[0],P[P.length-1]]){const b=new T.SphereGeometry(r*1.06,10,8);b.translate(e.x,e.y,e.z);parts.push(b)}
    const g=mold();for(const p of parts)g.add('x',COL[c],p);const m=new T.Mesh(g.merge('x'),G.mats.lisse);m.castShadow=m.receiveShadow=true;return m}
  const mtx={};
  // recopie la liste dans la scène ; les glaçages déjà construits sont réutilisés
  function sync(){dirty=true;ui();if(!G)return;setHouse(house());if(!mtx.m){mtx.m=new T.Matrix4();mtx.p=new T.Vector3();mtx.q=new T.Quaternion();mtx.s=new T.Vector3();mtx.c=COL.map(lin)}
    for(const k in G.inst)for(const I of G.inst[k]){I.count=0;I.userData.ix=[]}
    const live=new Set();items.forEach((a,i)=>{if(a[0]==='l'){live.add(a);let m=G.lm.get(a);if(!m){m=lineMesh(a[2],a[1]);m.userData.it=a;G.lm.set(a,m);G.lines.add(m)}m.visible=true;return}
      let s=a[9];if(anim&&anim.i===i){const t=Math.min(1,anim.t/.32);s*=t<1?1+2.4*(t-1)**3+1.4*(t-1)**2:1;s=Math.max(.02,s)}
      mtx.m.compose(mtx.p.set(a[2],a[3],a[4]),mtx.q.set(a[5],a[6],a[7],a[8]),mtx.s.set(s,s,s));for(const I of G.inst[a[0]]){const n=I.count++;I.setMatrixAt(n,mtx.m);if(I.userData.m==='t')I.setColorAt(n,mtx.c[a[1]]);I.userData.ix[n]=i}});
    for(const[a,m]of G.lm)if(!live.has(a)){G.lines.remove(m);m.geometry.dispose();G.lm.delete(a)}
    for(const k in G.inst)for(const I of G.inst[k]){I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}
    if(!anim)G.r.shadowMap.needsUpdate=true}
  function camera(cam,asp,k=1){const[,y,d]=HOUSES[house()],r=d*G.d*Math.max(1,.86/asp)*k;cam.aspect=asp;cam.position.set(Math.sin(G.ph)*Math.sin(G.th)*r,y+Math.cos(G.ph)*r,Math.sin(G.ph)*Math.cos(G.th)*r);cam.lookAt(0,y,0);cam.updateProjectionMatrix()}
  function size(w,h,q){if(G.sz===w+'/'+h+'/'+q)return;G.sz=w+'/'+h+'/'+q;if(G.r.getPixelRatio()!==q){G.r.setSize(2,2,false);G.r.setPixelRatio(q)}G.r.setSize(w,h,false)}
  function draw(){if(!G||!G.W||G.lost)return;size(G.W,G.H,Math.min(DPR(),G.q));camera(G.cam,G.W/G.H);G.r.render(G.sc,G.cam)}
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!G)return;G.W=w;G.H=h;cv.style.width=w+'px';cv.style.height=h+'px';dirty=true}
  new ResizeObserver(resize).observe(stage);

  /* ---------- poser, gommer, tracer ---------- */
  function aim(x,y){camera(G.cam,G.W/G.H);G.cam.updateMatrixWorld();const b=cv.getBoundingClientRect();G.ray.setFromCamera({x:(x-b.left)/b.width*2-1,y:1-(y-b.top)/b.height*2},G.cam)}
  function surf(x,y){aim(x,y);const h=G.ray.intersectObjects([...G.hit,G.snow],false)[0];if(!h)return null;const n=h.face.normal.clone();if(n.dot(G.ray.ray.direction)>0)n.negate();return{p:h.point,n,snow:h.object===G.snow}}
  const r3=v=>Math.round(v*1000)/1000;
  const full=()=>{if(items.length<MAX)return false;say('La maison est pleine : gomme un bonbon pour en ajouter.');snd(2);return true};
  function place(x,y){if(full())return;const h=surf(x,y);if(!h||h.p.y<-.02)return;const k=tool,st=TOOLS[TI[k]][2],X=new T.Vector3(),Y=new T.Vector3(0,1,0),Z=h.n.clone(),q=new T.Quaternion(),s=.94+Math.random()*.16,up=st&&h.n.y>.3;
    if(up){Z.copy(G.cam.position).sub(h.p).setY(0).normalize()}else{if(Math.abs(h.n.y)>.95)Y.copy(h.p).sub(G.cam.position).setY(0);Y.addScaledVector(Z,-Y.dot(Z)).normalize()}
    X.crossVectors(Y,Z).normalize();q.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));if(!st)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),k==='coeu'||k==='etoi'?(Math.random()-.5)*.3:Math.random()*6.28));
    const p=h.p.clone();if(up)p.y-=.02;else if(st)p.addScaledVector(h.n,k==='sapi'?.12:k==='bonh'?.1:.05);
    put([...items,[k,S.c,r3(p.x),r3(p.y),r3(p.z),r3(q.x),r3(q.y),r3(q.z),r3(q.w),r3(s)]],true);snd(0);try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}
  function under(x,y){aim(x,y);const H=G.ray.intersectObjects([...G.deco.children,...G.lines.children],false)[0];if(!H)return-1;const w=surf(x,y);if(w&&w.p.distanceTo(G.ray.ray.origin)<H.distance-.12)return-1;
    return H.instanceId!==undefined?H.object.userData.ix[H.instanceId]:items.indexOf(H.object.userData.it)}
  function erase(x,y){let i=under(x,y);for(const d of[7,13])for(let a=0;i<0&&a<8;a++)i=under(x+Math.cos(a*.785)*d,y+Math.sin(a*.785)*d);if(i>=0){put(items.filter((_,j)=>j!==i));snd(2)}}
  let pen=null;
  const ptsUsed=()=>items.reduce((n,a)=>n+(a[0]==='l'?a[2].length:0),0);
  function penTo(x,y){const h=surf(x,y);if(!h)return false;const p=h.p.addScaledVector(h.n,.035),L=pen.p,n=L.length;if(n){const d=Math.hypot(p.x-L[n-3],p.y-L[n-2],p.z-L[n-1]);if(d<.06)return true;if(d>.75){penEnd();pen={p:[],m:null,to:[]}}}
    if(pen.p.length>=360||ptsUsed()+pen.p.length>=MAXPTS)return true;pen.p.push(r3(p.x),r3(p.y),r3(p.z));return true}
  function penFlush(){if(!pen||!pen.to.length)return;const Q=pen.to;pen.to=[];for(const q of Q)penTo(...q);if(pen.m){G.lines.remove(pen.m);pen.m.geometry.dispose();pen.m=null}if(pen.p.length>=6){pen.m=lineMesh(pen.p,S.c);G.lines.add(pen.m)}dirty=true}
  function penEnd(drop){const o=pen;pen=null;if(!o)return;if(o.m){G.lines.remove(o.m);o.m.geometry.dispose()}dirty=true;if(drop||!o.p.length)return;if(ptsUsed()+o.p.length>MAXPTS-6||items.length>=MAX){say('Il y a déjà beaucoup de glaçage : gomme un trait pour continuer.');return}
    if(o.p.length===3)o.p.push(r3(o.p[0]+.03),o.p[1],o.p[2]);put([...items,['l',S.c,o.p]]);snd(0)}
  const ptr=new Map();let moved=false,pinch=0;
  cv.addEventListener('pointerdown',e=>{if(!G||G.lost||Celebrate.active())return;try{cv.setPointerCapture(e.pointerId)}catch(x){}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});
    if(ptr.size>1){moved=true;pinch=0;penEnd(true);return}moved=false;if(tool==='l'){if(items.length>=MAX){full();return}pen={p:[],m:null,to:[]};if(!penTo(e.clientX,e.clientY))pen=null}});
  cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||!G)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(ptr.size===1&&pen){p.x=e.clientX;p.y=e.clientY;const Q=pen.to,l=pen.l;if(!l||Math.hypot(p.x-l[0],p.y-l[1])>=3){pen.l=[p.x,p.y];Q.push(pen.l)}return}
    if(!moved&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<9)return;moved=true;p.x=e.clientX;p.y=e.clientY;
    const k=1/ptr.size;G.th-=dx*.0085*k;G.ph=Math.max(.35,Math.min(1.5,G.ph-dy*.006*k));
    if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)G.d=Math.max(.5,Math.min(1.35,G.d*pinch/d));pinch=d}dirty=true});
  const up=e=>{const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);pinch=0;if(ptr.size)return;if(pen){penFlush();penEnd(e.type==='pointercancel');return}if(!moved&&e.type==='pointerup'&&G&&tool!=='l')tool==='x'?erase(p.x,p.y):place(p.x,p.y)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{if(!G)return;e.preventDefault();G.d=Math.max(.5,Math.min(1.35,G.d*(e.deltaY>0?1.07:.93)));dirty=true},{passive:false});

  /* ---------- barre d'outils ---------- */
  const say=t=>{msgEl.textContent=t;msgT=4};
  const hint=()=>daily?'🎨 '+dayTheme(dayN):tool==='x'?'Touche un bonbon ou un trait pour l’enlever.':tool==='l'?'Dessine sur la maison. Deux doigts pour tourner.':'Touche pour poser, glisse pour tourner.';
  function ui(){$('#epi-nm').textContent=HOUSES[house()][0];$('#epi-lb').textContent=daily?'Du jour':'Maison';$('#epi-undo').disabled=!H().u.length;$('#epi-redo').disabled=!H().r.length;if(msgT<=0)msgEl.textContent=hint();$('#epi-fin').hidden=!daily||S.d.ok||!items.length;
    tray.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===tool));cols.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===S.c))}
  cols.innerHTML=COL.map((c,i)=>`<button data-c="${i}" style="--c:${c}" aria-label="${CNAME[i]}" title="${CNAME[i]}"></button>`).join('');
  tray.innerHTML=`<button data-t="x" aria-label="Gomme" title="Gomme"><svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-38 24 24)"><rect x="7" y="16" width="34" height="16" rx="4" fill="#ff8fb8"/><path d="M7 20a4 4 0 0 1 4-4h8v16h-8a4 4 0 0 1-4-4z" fill="#f4f0ff"/></g></svg></button><button data-t="l" aria-label="Glaçage" title="Glaçage"><svg viewBox="0 0 48 48" aria-hidden="true"><path id="epi-gl" d="M7 31c3-16 9-16 11-3s8 12 10 0 8-13 13-5" fill="none" stroke-width="7" stroke-linecap="round"/></svg></button>`+TOOLS.map(([k,n])=>`<button data-t="${k}" aria-label="${n}" title="${n}"><canvas width="96" height="96"></canvas></button>`).join('');
  tray.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tool=b.dataset.t;if(tool!=='x'){S.t=tool;store.set('bb.epi',S)}msgT=0;ui()});
  cols.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.c=+b.dataset.c;if(tool==='x')tool=S.t;store.set('bb.epi',S);icons();ui()});
  // petites images des bonbons et des maisons, tirées des vrais modèles
  // (dessinées dans un coin de l'image existante ; seule la grande photo change la taille)
  function snap(w,h,sc,cam,to){const r=G.r,g=to.getContext('2d'),fit=w<=cv.width&&h<=cv.height;if(!fit)size(w,h,1);const q=r.getPixelRatio();if(fit)r.setViewport(0,0,w/q,h/q);r.render(sc,cam);g.clearRect(0,0,to.width,to.height);g.drawImage(cv,0,cv.height-h,w,h,0,0,to.width,to.height);if(fit)r.setViewport(0,0,cv.width/q,cv.height/q);dirty=true}
  function icons(){$('#epi-gl').setAttribute('stroke',COL[S.c]);if(!G)return;G.ico=TOOLS.map(t=>t[0]);const i=G.ico.indexOf(S.t);if(i>0)G.ico.unshift(...G.ico.splice(i,1))}
  function icon(k){if(!G.is){const sc=G.is=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0xd9c7bb,.75));const l=new T.DirectionalLight(0xffffff,.7);l.position.set(2,4,5);sc.add(l);G.ic=new T.OrthographicCamera(-1,1,1,-1,.1,20);G.im=G.mats.t.clone();G.ig={}}
    G.im.color.copy(mtx.c[S.c]);let g=G.ig[k];if(!g){g=G.ig[k]=new T.Group();for(const I of G.inst[k])g.add(new T.Mesh(I.geometry,I.userData.m==='t'?G.im:G.mats.f));if(!TOOLS[TI[k]][2])g.rotation.set(-.35,.35,0);const b=new T.Box3().setFromObject(g),m=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());g.userData={m,z:Math.max(s.x,s.y)*.56}}
    const{m,z}=g.userData,cam=G.ic;cam.left=cam.bottom=-z;cam.right=cam.top=z;cam.position.set(m.x,m.y,m.z+5);cam.updateProjectionMatrix();G.is.add(g);snap(96,96,G.is,cam,tray.querySelector(`[data-t=${k}] canvas`));G.is.remove(g)}
  // dessine la scène telle quelle, pour une vignette ou une photo
  function photo(w,h,to,k){const o=[G.d,G.th,G.ph];if(k){G.d=1;G.th=.5;G.ph=1.22}camera(G.cam,w/h,k||1);snap(w,h,G.sc,G.cam,to);[G.d,G.th,G.ph]=o;dirty=true}

  /* ---------- menus ---------- */
  function enterHouse(k){pen=null;ptr.clear();if(k==='day'){dayN=today();if(S.d.n!==dayN){S.d={n:dayN,L:[],ok:false};delete hist.day}daily=true;items=S.d.L}else{daily=false;S.k=k;items=S.h[k]}anim=null;msgT=0;if(G){G.d=1;G.th=.5;G.ph=1.22}store.set('bb.epi',S);ov.hidden=true;sync()}
  function menu(){const n=today(),ok=S.d.n===n&&S.d.ok,mute=store.get('bb.mute',false);
    ov.innerHTML=`<div class="card bsum jmenu"><h2>Pain d’épices</h2><button class="btn alt epday" id="epi-day"><b>📅 Maison du jour${ok?' ✓':''}</b><small>${dayTheme(n)}</small></button>
      <div class="epgrid">${HK.map(k=>`<button class="jl${!daily&&k===S.k?' cur':''}" data-h="${k}"><canvas width="240" height="200"></canvas><b>${HOUSES[k][0]}</b><i>${S.h[k].length?S.h[k].length+(S.h[k].length>1?' décorations':' décoration'):'à décorer'}</i></button>`).join('')}</div>
      <div class="jtabs"><button class="btn alt" id="epi-snd">${mute?'🔇 Son coupé':'🔊 Son activé'}</button><button class="btn alt" id="epi-raz"${items.length?'':' disabled'}>🧹 Tout enlever</button></div>
      <div class="brow"><button class="btn" id="epi-close">Fermer</button></div></div>`;ov.hidden=false;
    ov.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>enterHouse(b.dataset.h));$('#epi-day').onclick=()=>enterHouse('day');$('#epi-close').onclick=()=>{ov.hidden=true};
    $('#epi-snd').onclick=()=>{$('#bub-snd').click();$('#epi-snd').textContent=store.get('bb.mute',false)?'🔇 Son coupé':'🔊 Son activé'};
    $('#epi-raz').onclick=()=>{ov.hidden=true;put([]);say('Maison vidée. ↶ pour tout remettre.');snd(2)};
    if(G)G.thumb=[...HK]}
  function thumb(k){const c=ov.querySelector(`[data-h=${k}] canvas`);if(ov.hidden||!c){G.thumb=[];return}const o=[daily,S.k,items,anim];daily=false;anim=null;S.k=k;items=S.h[k];sync();photo(240,200,c,.92);[daily,S.k,items,anim]=o;sync()}
  let blob=null,url='';
  const stop=()=>{if(url)URL.revokeObjectURL(url);url='';blob=null;ov.hidden=true};
  function share(){if(!G||G.lost)return;const c=document.createElement('canvas'),w=c.width=1080,h=c.height=1350,g=c.getContext('2d'),t=document.createElement('canvas');t.width=w;t.height=1165;anim=null;sync();photo(w,1165,t);
    const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#8fc1ea');s.addColorStop(.62,'#dbeaf3');s.addColorStop(1,'#f7e3d0');g.fillStyle=s;g.fillRect(0,0,w,h);g.drawImage(t,0,0);g.fillStyle='#fffaf2';g.fillRect(0,1165,w,h-1165);g.textAlign='center';g.fillStyle='#5a2f17';const ti=daily?dayTheme(dayN):HOUSES[house()][0];let z=62;do{g.font='700 '+z+'px Fredoka, sans-serif';z-=4}while(g.measureText(I18N.tr(ti)).width>980&&z>24);g.fillText(ti,w/2,1245);g.font='500 34px Fredoka, sans-serif';g.globalAlpha=.75;const by=Duel.me();g.fillText((by?by+' · ':'')+new Date().toLocaleDateString(I18N.lang==='en'?'en-GB':'fr-FR'),w/2,1300);
    c.toBlob(b=>{if(!b){say('La photo n’a pas pu être faite.');return}blob=b;url=URL.createObjectURL(b);const f=new File([b],'maison-pain-d-epices.jpg',{type:'image/jpeg'}),can=!!(navigator.canShare&&navigator.canShare({files:[f]}));
      ov.innerHTML=`<div class="card bsum jmenu"><h2>Ta photo</h2><img id="epi-img" alt="Ta maison décorée" src="${url}"><div class="brow">${can?'<button class="btn" id="epi-send">Envoyer</button>':''}<button class="btn${can?' alt':''}" id="epi-dl">Enregistrer</button><button class="btn alt" id="epi-x">Fermer</button></div></div>`;ov.hidden=false;
      if(can)$('#epi-send').onclick=()=>navigator.share({files:[f]}).catch(()=>{});$('#epi-x').onclick=stop;$('#epi-dl').onclick=()=>{const a=document.createElement('a');a.href=url;a.download=f.name;document.body.append(a);a.click();a.remove();$('#epi-dl').textContent='Enregistrée ✓'}},'image/jpeg',.9)}
  $('#epi-menu').onclick=menu;$('#epi-undo').onclick=()=>step('u','r');$('#epi-redo').onclick=()=>step('r','u');$('#epi-cam').onclick=share;
  $('#epi-fin').onclick=()=>{S.d.ok=true;keep();ui();Celebrate.run('confetti','Bravo !',()=>{if(active==='epi')share()})};

  /* ---------- chargement de three.js, seulement à l'ouverture du jeu ---------- */
  function load3(){if(G||loading)return;msgT=0;msgEl.textContent='Le four chauffe…';loading=new Promise((ok,ko)=>{if(window.THREE)return ok();const s=document.createElement('script');s.src='three.min.js';s.onload=ok;s.onerror=()=>{s.remove();ko()};document.head.append(s)}).then(()=>{T=window.THREE;init();sync();resize();icons();ui()}).catch(()=>{G=null;msgEl.textContent='La 3D ne démarre pas sur ce téléphone. Ferme l’appli, puis rouvre-la.'}).finally(()=>{loading=null})}
  function frame(dt){if(msgT>0&&(msgT-=dt)<=0)ui();if(!G||!G.W)return;penFlush();if(anim){anim.t+=dt;if(anim.t>=.32)anim=null;sync()}if(G.lost)return;
    if(G.thumb&&G.thumb.length)thumb(G.thumb.shift());else if(G.ico&&G.ico.length&&!ptr.size)for(const k of G.ico.splice(0,2))icon(k);
    if(!dirty)return;dirty=false;draw();
    // téléphone lent : on baisse la finesse de l'image, et on s'en souvient
    if(moved&&ptr.size){if(dt>.034)G.slow++;else if(G.slow)G.slow-=.5;if(G.slow>10&&G.q>1){G.q=Math.max(1,G.q-.5);S.q=G.q;store.set('bb.epi',S);G.slow=0}}}
  ui();$('#epi-gl').setAttribute('stroke',COL[S.c]);
  return{frame,resize,pause(){if(pen)penEnd();ptr.clear();moved=false;if(G&&!G.lost)size(2,2,G.r.getPixelRatio())},resume(){dirty=true},enter(){if(daily&&dayN!==today())enterHouse(S.k);load3();sync()},
    dayDone:()=>S.d.n===today()&&S.d.ok,goDay(){enterHouse('day')},
    sub(){const n=HK.filter(k=>S.h[k].length).length;return n?n+(n>1?' maisons décorées':' maison décorée')+' sur '+HK.length:'4 maisons à décorer'},
    _t:()=>({items,G,daily,slot:slot()})}
})();
