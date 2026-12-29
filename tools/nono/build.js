// 2e étape : rend chaque grille résoluble par la logique seule (quelques cases retouchées au plus) et écrit nono-lv.js
const fs=require('fs'),L=require('../../nono.js'),A=JSON.parse(fs.readFileSync(process.argv[2]));
function rng(a){return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function fix(x,n,max){const f=[...x[n].f].map(Number),c=x[n].c;let best=null;for(let s=1;s<=120;s++){const z=L.repair(f,n,rng(s*977),best?best.k-1:max,(i,v)=>v||c[i]!=='.');if(z&&(!best||z.k<best.k)){best=z;if(!z.k)break}}
  return best&&{k:best.k,o:{n,e:x.e,fr:x.fr,en:x.en,f:best.sol.join(''),c:x[n].c,p:x[n].p}}}
const S=[['❤️','Cœur','Heart','01010 11111 11111 01110 00100','.0.0. 00000 00000 .000. ..0..',['e34']],['➕','Croix','Cross','00100 00100 11111 00100 00100','..0.. ..0.. 00000 ..0.. ..0..',['3af']],['🏠','Maison','House','00100 01110 11111 01010 01110','..0.. .000. 00000 .121. .111.',['c43','fd9','7bf']],['⬆️','Flèche','Arrow','00100 01110 10101 00100 00100','..0.. .000. 0.0.0 ..0.. ..0..',['4c6']],['☂️','Parapluie','Umbrella','01110 11111 00100 10100 01100','.000. 00000 ..1.. 1.1.. .11..',['84e','ba8']],['🐟','Poisson','Fish','01101 11111 11110 11111 01101','.00.0 01000 0000. 00000 .00.0',['f82','024']],['🌲','Sapin','Fir tree','00100 01110 01110 11111 00100','..0.. .000. .000. 00000 ..1..',['2a5','964']],['⛵','Voilier','Sailboat','00100 00110 00111 11111 01110','..0.. ..00. ..000 11111 .111.',['eef','b63']],['🍄','Champignon','Mushroom','01110 11111 11011 00100 01110','.000. 01010 00.00 ..2.. .222.',['e33','fff','ed9']],['☕','Tasse','Cup','11110 11111 11101 11110 11100','0000. 00000 000.0 0000. 000..',['c74']],['🔑','Clé','Key','01110 01010 01110 00100 00110','.000. .0.0. .000. ..0.. ..00.',['fc3']],['👑','Couronne','Crown','10101 10101 11111 11111 11111','0.0.0 0.0.0 00000 01210 00000',['fc3','e34','4af']],['🌙','Lune','Moon','00110 01100 11000 01100 00110','..00. .00.. 00... .00.. ..00.',['fd6']],['🪑','Chaise','Chair','10000 10000 11110 10010 10010','0.... 0.... 0000. 0..0. 0..0.',['b73']],['7️⃣','Sept','Seven','11111 00001 00010 00100 00100','00000 ....0 ...0. ..0.. ..0..',['a5f']],['🦆','Canard','Duck','01100 11100 01111 01111 00110','.00.. 200.. .0000 .0000 ..22.',['fd3','222','f80']]];
const out={5:[],10:[],15:[],day:[]},log=[];
for(const[e,fr,en,f,c,p]of S){const x={5:{f:f.replace(/ /g,''),c:c.replace(/ /g,''),p},e,fr,en},z=fix(x,5,2);log.push('5 '+fr+' '+(z?z.k:'non'));if(z)out[5].push(z.o)}
const no10=(process.argv[3]||'').split(',');
const T=A.map(x=>({x,a:no10.includes(x.fr)?null:fix(x,10,4),b:fix(x,15,9)}));
for(const t of T)log.push(t.x.fr+' '+(t.a?t.a.k:'-')+'/'+(t.b?t.b.k:'-'));
const fill=o=>[...o.f].filter(c=>c==='1').length;
const used=new Set();for(const t of T)if(t.a&&out[10].length<42){out[10].push(t.a.o);used.add(t.x.fr)}
const B=T.filter(t=>t.b);// d'abord les images non vues en 10×10 : la moitié pour la grille du jour
B.filter(t=>!used.has(t.x.fr)).forEach((t,i)=>(i%2&&out[15].length<42?out[15]:out.day).push(t.b.o));
for(const t of B.filter(t=>used.has(t.x.fr)))(out[15].length<42?out[15]:out.day).push(t.b.o);
process.stderr.write(log.join(' · ')+'\n'+Object.keys(out).map(k=>k+':'+out[k].length).join(' ')+'\n');
console.log('// Généré par tools/nono (emojis Noto Color Emoji, licence OFL) : f = cases pleines, c = couleurs, p = palette\nconst NONOLV='+JSON.stringify(out)+';');
