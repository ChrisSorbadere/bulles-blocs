window._dotBot=function(n,games){const S=Dots._sim;let C=6,R=7;const out=[];
  for(let gm=0;gm<games;gm++){S.SIM=true;S.start(n);S.setMoves(999);S.tick();let used=0;
    for(let step=0;step<300;step++){const st=S.get();if(st.over)break;C=st.C;R=st.R;const g=st.g,lv=st.lv,pr=st.prog;
      const w=c=>{const G=lv.goals.colors;return G[c]!=null&&(pr.colors[c]||0)<G[c]?1.6:0.25};
      const free=k=>k&&!k.a&&!k.s&&!k.b;
      const anc=new Set();g.forEach((k,i)=>{if(k&&k.a){let r=(i/C|0)+1;while(r<R){anc.add(r*C+i%C);r++}}});
      const nb=i=>{const r=i/C|0,c=i%C,o=[];if(c>0)o.push(i-1);if(c<C-1)o.push(i+1);if(r>0)o.push(i-C);if(r<R-1)o.push(i+C);return o.filter(j=>!st.walls.has(Math.min(i,j)+'-'+Math.max(i,j)))};
      const cellV=i=>(st.ice[i]?2.5:0)+(anc.has(i)?2.5:0)+(st.fire[i]?3.5:0)+(g[i]&&g[i].z?4:0)+nb(i).reduce((a,j)=>a+(g[j]&&(g[j].s||g[j].b)?2:0),0);
      let best=null,bs=-1,budget;
      const cnt={};g.forEach(k=>{if(free(k)&&!k.j)cnt[k.c]=(cnt[k.c]||0)+1});
      const val=(p,col)=>p.reduce((a,i)=>a+w(col)+cellV(i),0)+(p.length>=7?3:0);
      function dfs(p,col){if(--budget<0)return;const last=p[p.length-1];
        if(p.length>=2){const v=val(p,col)+Math.random()*.3;if(v>bs){bs=v;best={p:p.slice(),l:false}}}
        if(p.length>=9)return;
        for(const j of nb(last)){const k=g[j];if(!free(k)||!(k.j||k.c===col))continue;
          if(p.includes(j)){if(p.length>=4&&j!==p[p.length-2]){let v=(cnt[col]||0)*w(col)+g.reduce((a,k2,i)=>a+(free(k2)&&k2.c===col?cellV(i):0),0)+5;if(v>bs){bs=v;best={p:[...p,j],l:true}}}continue}
          p.push(j);dfs(p,col);p.pop()}}
      for(let i=0;i<C*R;i++){const k=g[i];if(!free(k))continue;budget=400;if(k.j){for(let c=0;c<lv.nCol;c++)dfs([i],c)}else dfs([i],k.c)}
      if(!best)break;S.commitPath(best.p,best.l);S.tick();used++}
    out.push(S.get().over?used:999)}
  S.SIM=false;return out};
