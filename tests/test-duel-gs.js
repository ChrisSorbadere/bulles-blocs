// Vérifie apps-script/duel.gs avec une fausse feuille Google. Lancer : node tests/test-duel-gs.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'../apps-script/duel.gs'),'utf8');
let rows=null,props={},log='',seq=0;
const sheet={appendRow:r=>rows.push(r),getDataRange:()=>({getValues:()=>rows.map(r=>r.slice())}),getRange:(i)=>({setValues:v=>{rows[i-1]=v[0]}})};
const G={SpreadsheetApp:{getActive:()=>({getSheetByName:()=>rows&&sheet,insertSheet:()=>{rows=[];return sheet}})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>JSON.parse(t)})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v}})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{getUuid:()=>('0000000'+(++seq)).slice(-8)+'-1111-4222-8333-444444444444'},Logger:{log:t=>{log=t}}};
const {doGet,doPost,installer,changerLeCode}=new Function(...Object.keys(G),src+';return{doGet,doPost,installer,changerLeCode}')(...Object.values(G));
const post=o=>doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}}),get=k=>doGet({parameter:k===undefined?{}:{k}});
// avant installer() : tout est refusé
assert.deepEqual(get('bb-duel-chris-blanca'),{e:'code'});assert.deepEqual(get(),{e:'code'});assert.equal(post({p:'Chris',d:{}}).ok,false);
installer();const c=props.CODE;assert.match(c,/^[a-z0-9]{32}$/);assert(log.includes('#code='+c));installer();assert.equal(props.CODE,c);
assert.deepEqual(doGet(),{e:'code'});assert.deepEqual(get('bb-duel-chris-blanca'),{e:'code'});assert.deepEqual(get(c),{_:1});
assert.equal(post({k:'bb-duel-chris-blanca',p:'Chris',d:{}}).ok,false);assert.equal(post({k:c,p:'Pirate',d:{}}).ok,false);assert.equal(post({k:c,p:'Chris',d:[1]}).ok,false);assert.equal(post('{').ok,false);
assert.equal(post({k:c,p:'Chris',d:{x:'a'.repeat(50000)}}).e,'taille');assert.equal(rows.length,1);
assert(post({k:c,p:'Chris',d:{n:1}}).ok);assert(post({k:c,p:'Manou',d:{n:2}}).ok);assert(post({k:c,p:'Chris',d:{n:3}}).ok);assert.equal(rows.length,3);
rows.push(['Blanca','x','{abîmé']);const r=get(c);assert.equal(r.Chris.d.n,3);assert.equal(r.Manou.d.n,2);assert(!r.Blanca);
rows[1][1]=new Date(0);assert.equal(get(c).Chris.t,'1970-01-01T00:00:00.000Z');
changerLeCode();assert.notEqual(props.CODE,c);assert.deepEqual(get(c),{e:'code'});
console.log('✓ script du Duel');
