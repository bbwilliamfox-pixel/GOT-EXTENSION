// ==UserScript==
// @name Crystal Radio Cross-site Test
// @namespace crystal.radio.cross-site-test.v1
// @version 0.1.0-test.1
// @description One paired Radio test on two public example-domain roots; fixed synthetic markers only.
// @match https://example.com/
// @match https://example.org/
// @grant GM_getValue
// @grant GM_setValue
// @inject-into content
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{'use strict';
const RUUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,SECRET=/^d1\.[a-f0-9]{64}$/;
function parseRadioOrigin(raw){if(typeof raw!=='string'||raw.length>160||raw!==raw.trim())return null;try{const u=new URL(raw);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/.test(u.hostname)?u.origin:null}catch{return null}}
function createRadioTransport({origin,secret,fetcher=fetch}){
 const target=parseRadioOrigin(origin);if(!target||!SECRET.test(secret||''))throw Error('Invalid radio configuration');
 const routes=new Set(['typed-test-device','typed-test-register','typed-test-ready','typed-test-claim','typed-test-status','typed-test-finish','typed-test-stop','typed-test-result']),encoder=new TextEncoder();
 return async(action,body={},signal)=>{
  if(!routes.has(action)||!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid radio request');
  const text=JSON.stringify(body);if(encoder.encode(text).length>8192)throw Error('Radio request too large');
  const controller=new AbortController(),abort=()=>controller.abort();if(signal?.aborted)throw Error('Canceled');signal?.addEventListener('abort',abort,{once:true});
  const timeout=setTimeout(abort,15000);
  try{
   const r=await fetcher(target+'/radio/v2/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Crystal-Client':'crystal-radio-v2',Authorization:'Bearer '+secret},body:text,credentials:'omit',mode:'cors',redirect:'error',cache:'no-store',signal:controller.signal});
   const limit=32768;if(!r.body||Number(r.headers.get('content-length'))>limit)throw Error('Invalid radio response');
   const reader=r.body.getReader(),chunks=[];let size=0;
   try{while(true){const z=await reader.read();if(z.done)break;size+=z.value.byteLength;if(size>limit){await reader.cancel();throw Error('Large radio response')}chunks.push(z.value)}}finally{reader.releaseLock()}
   const bytes=new Uint8Array(size);let i=0;for(const x of chunks){bytes.set(x,i);i+=x.length}
   const out=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!out||typeof out.state!=='string'||!r.ok)throw Error('Radio request refused');return out
  }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort)}
 }
}

// Exactly two preinstalled synthetic instruments; native ChatGPT composer never accessed.
function makeTypedFixtureRunner({scope,transport,enabled,visible,clock,collectors,validate}){
 let busy=false;
 const exact=(o,ks)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===ks.slice().sort().join('|'),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 const kinds=['fixture-capabilities','imprinter-specimen'],desk=k=>k==='fixture-capabilities'?'research/fixtures/runnel-capability.md':'research/fixtures/imprinter.md';
 const eligible=()=>enabled()&&visible();
 async function run(){
  if(busy)return {state:'busy'};busy=true;
  try{
   if(!eligible())return {state:'paused'};
   const ready=await transport('typed-ready',scope);if(ready.state!=='available')return {state:ready.state};
   if(!kinds.includes(ready.kind)||!uuid.test(ready.assignmentId)||typeof collectors[ready.kind]!=='function'||!eligible())return {state:'denied'};
   const q=await transport('typed-claim',scope);if(q.state!=='claimed'||!q.assignment||!q.claim)return {state:q.state};
   const a=q.assignment,c=q.claim;
   if(!exact(a,['schema','assignmentId','stationId','leaseId','chatId','v','kind','deskPath','expiresAt'])||a.schema!=='crystal-typed-assignment-v1'||a.assignmentId!==ready.assignmentId||['stationId','leaseId','chatId'].some(k=>a[k]!==scope[k])||a.v!==1||a.kind!==ready.kind||a.deskPath!==desk(a.kind)||!Number.isSafeInteger(a.expiresAt)||!exact(c,['claimId','claimedAt'])||!uuid.test(c.claimId)||!Number.isSafeInteger(c.claimedAt))return {state:'uncertain'};
   const live=()=>eligible()&&clock()<a.expiresAt,keys={...scope,assignmentId:a.assignmentId,claimId:c.claimId};if(!live())return {state:'uncertain'};
   const first=await transport('typed-status',keys);if(first.state!=='active'||!live())return {state:first.state==='stopped'?'stopped':'uncertain'};
   const packet=await collectors[a.kind](live,a.expiresAt);if(!validate(packet,a.kind)||!live())return {state:'uncertain'};
   const after=await transport('typed-status',keys);if(after.state!=='active'||!live())return {state:after.state==='stopped'?'stopped':'uncertain'};
   try{await transport('typed-finish',{...keys,packet})}catch{}
   // A lost finish response is reconciled, not a second capture.
   const r=await transport('typed-result',keys),receipt=r.receipt;if(r.state!=='recorded'||!receipt||receipt.claimId!==c.claimId||!uuid.test(receipt.receiptId)||!eq(receipt.packet,packet)||!validate(receipt.packet,a.kind))return {state:'uncertain'};
   return {state:'recorded',receipt,review:r.review}
  }catch{return {state:'uncertain'}}finally{busy=false}
 }
 return {run}
}

const sites=Object.freeze({'https://example.com':{chatId:'41000000-0000-4000-8000-000000000003',kind:'fixture-capabilities'},'https://example.org':{chatId:'42000000-0000-4000-8000-000000000003',kind:'imprinter-specimen'}}),site=sites[location.origin],route=()=>!!site&&location.pathname==='/'&&!location.search&&!location.hash;if(!route())return;
const configKey='private.crystal.radio.typed-test.device',leaseKey='private.crystal.radio.typed-test.station.'+site.kind;
const packets=Object.freeze({'fixture-capabilities':{v:1,kind:'fixture-capabilities',mutationObserver:true,intersectionObserver:false,visualViewport:true},'imprinter-specimen':{v:1,kind:'imprinter-specimen',site:1,route:2,viewport:[23,40],counts:[1,0,0,0,1,0,0,0,0,0,0,0,0,0],geometry:[[1,0,0,0,23,40],[5,1,1,25,20,5]],assets:[],truncated:false,screenshot:0}});
const copy=x=>JSON.parse(JSON.stringify(x)),visible=()=>route()&&document.visibilityState==='visible';
let active=false,busy=false,transport=null,reg=null,assignmentId=null,reads=0;
const root=document.createElement('aside');root.id='crystal-radio-cross-site-test';root.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483647;background:#17352d;color:white;padding:10px;border-radius:8px;font:14px system-ui;max-width:260px';const sh=root.attachShadow({mode:'open'});sh.innerHTML='<button id="run" type="button">Run Radio test</button><button id="stop" type="button" hidden>Stop</button><p id="status" role="status">Fixed harmless test. No page data read.</p><a id="pair" hidden target="_blank" rel="noopener noreferrer" style="color:white">Approve test device</a>';document.body.append(root);
const $=x=>sh.getElementById(x),say=x=>$('status').textContent=x;
function save(k,v){GM_setValue(k,v);if(JSON.stringify(GM_getValue(k,null))!==JSON.stringify(v))throw Error('Device storage unverified')}
async function setup(){
 let cfg=GM_getValue(configKey,null);
 if(!cfg){const raw=prompt('Enter your trusted private Radio Worker HTTPS address.');const origin=parseRadioOrigin(raw);if(!origin)return false;if(!confirm('Use this private Radio test endpoint? '+origin))return false;cfg={origin,secret:'d1.'+Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')};save(configKey,cfg)}
 const base=createRadioTransport(cfg);try{if((await base('typed-test-device',{})).state!=='ready')throw Error()}catch{const fp=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cfg.secret))),b=>b.toString(16).padStart(2,'0')).join('');$('pair').href=cfg.origin+'/radio/v2/typed-test-pair#pair='+fp;$('pair').hidden=false;say('Approve test device once, return, then press Run Radio test.');return false}
 $('pair').hidden=true;transport=(action,body)=>base(action.replace(/^typed-/,'typed-test-'),body);
 reg=GM_getValue(leaseKey,null);if(!reg){reg={stationId:crypto.randomUUID(),leaseId:crypto.randomUUID(),chatId:site.chatId,maxSteps:5,expiresAt:Date.now()+1800000};save(leaseKey,reg)}
 if(reg.chatId!==site.chatId||!RUUID.test(reg.stationId||'')||!RUUID.test(reg.leaseId||'')||reg.expiresAt<=Date.now())throw Error('Prior station unavailable; no replay');
 const r=await base('typed-test-register',reg);if(!['registered','already-registered'].includes(r.state))throw Error('Station unverified');return true
}
async function run(){
 if(!visible())return;active=true;$('run').disabled=true;$('stop').hidden=false;
 try{if(!await setup()||!active)return;const scope={stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId};say('Test station ready. Waiting for one fixed marker assignment.');
 const end=Date.now()+60000;let ready=null;while(active&&visible()&&Date.now()<end){ready=await transport('typed-ready',scope);if(ready.state!=='waiting')break;await new Promise(r=>setTimeout(r,1000))}
 if(!active||!visible())return;if(!ready||ready.state==='waiting'){say('Assignment not received. No capture.');return}if(ready.state!=='available'){say(ready.state+' · sampled '+reads+' · no replay');return}
 assignmentId=ready.assignmentId;if(ready.kind!==site.kind)throw Error('Wrong test kind');const collectors=Object.freeze({[site.kind]:async live=>{if(!live())throw Error();reads++;return copy(packets[site.kind])}});
 const validate=(p,k)=>k===site.kind&&JSON.stringify(p)===JSON.stringify(packets[site.kind]);
 const runner=makeTypedFixtureRunner({scope,transport,enabled:()=>active,visible,clock:Date.now,collectors,validate}),r=await runner.run();say(r.state+' · sampled '+reads+' · '+(r.review??'no report'))
 }catch{say('Uncertain; no replay.')}finally{active=false;$('run').disabled=false;$('stop').hidden=true}
}
$('run').onclick=async e=>{if(!e.isTrusted||busy)return;busy=true;try{await run()}finally{busy=false}};
$('stop').onclick=e=>{if(!e.isTrusted)return;active=false;say('Stopped locally; no replay.');if(assignmentId&&reg&&transport)void transport('typed-stop',{stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId,assignmentId}).catch(()=>{})};
addEventListener('pagehide',()=>{active=false});document.addEventListener('visibilitychange',()=>{if(document.hidden)active=false});
})();
