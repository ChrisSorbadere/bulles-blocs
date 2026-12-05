window._batBot=function(n,K,games,force){const S=Battle._sim,T=S.T;if(K)S.ENEMY_K[n]=K;const L=S.genLevel(n,n,false,force);S.setL(L);const P=L.budget;const ck=L.cons&&L.cons.k;
  const types=[0,1,2,3,4,5,6].filter(t=>n>=S.UNLOCK[t]&&(ck!=='only'||L.cons.ts.includes(t)));
  const okp=(x,y,t,arr)=>{const r=T[t].r;if(y<S.ZY+1||y>S.FH-2||x<2||x>S.FW-2)return false;if(ck==='zone'&&y<S.ZY+24)return false;if(ck==='split'&&x>30&&x<70)return false;for(const k of L.rocks)if(Math.hypot(x-k.x,y-k.y)<k.r+r+.2)return false;for(const w of L.water)if(((x-w.x)/w.rx)**2+((y-w.y)/w.ry)**2<1)return false;return arr.every(u=>(u.x-x)**2+(u.y-y)**2>=(T[u.t].r+r+.3)**2)};
  let wins=0,ms=0;
  for(let gm=0;gm<games;gm++){const w=types.map(t=>t===6?0:t===5?.15+Math.random()*.3:.2+Math.random());if(types.includes(0))w[0]+=.6;const sw=w.reduce((a,b)=>a+b,0);let bud=P;const army=[];let gid=1;
    if(types.includes(6)){army.push({t:6,x:50,y:S.ZY+20,o:0,g:gid++});bud-=6}
    types.forEach((t,i)=>{if(t===6)return;let cnt=Math.floor(P*w[i]/sw/T[t].cost);const g=gid++;
      const o=t===2||t===5?1:t===3&&Math.random()<.6?(Math.random()<.5?2:3):Math.random()<.15?4:0;
      const rows=t===2||t===5?[S.ZY+24,S.ZY+27,S.ZY+30,S.ZY+33]:t===3?[S.ZY+8,S.ZY+11,S.ZY+14]:t===1||t===4?[S.ZY+4,S.ZY+6.6,S.ZY+9.2]:[S.ZY+12,S.ZY+14.6,S.ZY+17.2,S.ZY+19.8,S.ZY+36,S.ZY+39];
      for(const y of rows){if(cnt<=0)break;const xs=t===3?[...Array(10).keys()].map(i=>i<5?6+i*2.8:S.FW-6-(i-5)*2.8):[...Array(36).keys()].map(i=>S.FW/2+(i%2?1:-1)*Math.ceil(i/2)*(T[t].r*2+.5));
        for(const x of xs){if(cnt<=0||bud<T[t].cost)break;const yy=y+(Math.random()-.5);if(okp(x,yy,t,army)){army.push({t,x,y:yy,o:t===3&&o>=2?(x<50?2:3):o,g});cnt--;bud-=T[t].cost}}}});
    while(bud>=1){let placed=false;for(let k=0;k<40&&!placed;k++){const x=6+Math.random()*88,y=S.ZY+3+Math.random()*40;if(okp(x,y,0,army)){army.push({t:0,x,y,o:0,g:99});bud-=1;placed=true}}if(!placed)break}
    const t0=performance.now();const b=S.newBattle(L,L.enemy,army,null);let rallied=false;
    while(!b.over){S.simStep(b,L,1/30);if(!rallied&&b.t>20&&b.units.filter(u=>u.side===0&&u.rout).length>army.length*.1){S.rally(b);rallied=true}}
    ms+=performance.now()-t0;if(S.result(b).win)wins++}
  return{wr:wins/games,ms:ms/games,en:L.enemy.length}};
