// ==UserScript==
// @name Crystal Radio Cross-site Test
// @namespace crystal.radio.cross-site-test.v1
// @version 0.1.0-test.2
// @updateURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Radio-Cross-site-Test/update-channel/experimental/Crystal-Radio-Cross-site-Test.user.js
// @downloadURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Radio-Cross-site-Test/update-channel/experimental/Crystal-Radio-Cross-site-Test.user.js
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
 const routes=new Set(['typed-test-device','typed-test-register','typed-test-ready','typed-test-claim','typed-test-status','typed-test-finish','typed-test-stop','typed-test-result','typed-test-error']),encoder=new TextEncoder();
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

// Automatic typed runner: authoritative claim once, persistent exact delivery-only packet, never re-execute uncertain effect.
function createAutoTyped({scope,transport,ledger,enabled,visible,clock,collectors,validate}){
 let busy=false;const exact=(o,ks)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===ks.slice().sort().join('|'),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 const kinds=['fixture-capabilities','imprinter-specimen'],desk=k=>k==='fixture-capabilities'?'research/fixtures/runnel-capability.md':'research/fixtures/imprinter.md',eligible=()=>enabled()&&visible();
 const sameScope=j=>['stationId','leaseId','chatId'].every(k=>j[k]===scope[k]),save=j=>ledger.save(j)===true&&eq(ledger.load(),j);
 const keys=j=>({...scope,assignmentId:j.assignmentId,claimId:j.claimId});
 function validLocal(j){return j&&sameScope(j)&&uuid.test(j.assignmentId||'')&&uuid.test(j.claimId||'')&&kinds.includes(j.kind)&&Number.isSafeInteger(j.expiresAt)&&['capture-started','packet-ready','receipt-recorded','error'].includes(j.phase)}
 async function error(j,code){
  if(!eligible())return {state:'paused'};
  try{const r=await transport('typed-error',{...keys(j),code});if(r.state==='error'||r.state==='already-error'){save({...j,phase:'error',code});return {state:'error',code}}if(r.state==='recorded')return {state:'uncertain'}}catch{}
  return {state:'retry-error',code}
 }
 async function deliver(j){
  if(!validLocal(j)||!['packet-ready','receipt-recorded'].includes(j.phase)||!validate(j.packet,j.kind))return {state:'uncertain'};
  // Read authoritative result first, even after prior expiry/stop. No capture here.
  try{
   let r=await transport('typed-result',keys(j));
   if(r.state==='recorded')return record(j,r);
   if(r.state!=='active')return {state:r.state};
   if(j.phase==='receipt-recorded')return {state:'uncertain'};
   if(!eligible())return {state:'paused'};if(clock()>=j.expiresAt)return {state:'expired'};
   try{await transport('typed-finish',{...keys(j),packet:j.packet})}catch{}
   if(!eligible())return {state:'paused'};
   r=await transport('typed-result',keys(j));
   return r.state==='recorded'?record(j,r):r.state==='active'?{state:'retry'}:{state:r.state};
  }catch{return {state:'retry'}}
 }
 function record(j,r){const v=r.receipt;if(!v||v.claimId!==j.claimId||!uuid.test(v.receiptId||'')||!eq(v.packet,j.packet)||!validate(v.packet,j.kind))return {state:'uncertain'};save({...j,phase:'receipt-recorded',receiptId:v.receiptId});return {state:'recorded',receipt:v,review:r.review}}
 async function step(){
  if(busy)return {state:'busy'};if(!eligible())return {state:'paused'};busy=true;
  try{
   const j=ledger.load();
   if(j){if(!validLocal(j))return {state:'uncertain'};if(j.phase==='packet-ready'||j.phase==='receipt-recorded')return await deliver(j);if(j.phase==='error')return {state:'error'};return await error(j,'uncertain-effect')}
   const ready=await transport('typed-ready',scope);if(ready.state!=='available')return {state:ready.state==='claimed'?'uncertain-claim':ready.state};
   if(!eligible()||!kinds.includes(ready.kind)||!uuid.test(ready.assignmentId)||typeof collectors[ready.kind]!=='function')return {state:'denied'};
   const q=await transport('typed-claim',scope);if(q.state!=='claimed'||!q.assignment||!q.claim)return {state:q.state==='claimed-no-replay'?'uncertain-claim':q.state};
   const a=q.assignment,c=q.claim;
   if(!exact(a,['schema','assignmentId','stationId','leaseId','chatId','v','kind','deskPath','expiresAt'])||a.schema!=='crystal-typed-assignment-v1'||a.assignmentId!==ready.assignmentId||!sameScope(a)||a.v!==1||a.kind!==ready.kind||a.deskPath!==desk(a.kind)||!Number.isSafeInteger(a.expiresAt)||!exact(c,['claimId','claimedAt'])||!uuid.test(c.claimId)||!Number.isSafeInteger(c.claimedAt))return {state:'uncertain'};
   const pending={...scope,assignmentId:a.assignmentId,claimId:c.claimId,kind:a.kind,expiresAt:a.expiresAt,phase:'capture-started'};
   const live=()=>eligible()&&clock()<a.expiresAt;
   if(!live())return await error(pending,'uncertain-effect');
   const first=await transport('typed-status',keys(pending));if(first.state!=='active')return {state:first.state};if(!live())return await error(pending,'uncertain-effect');
   // A durable pre-effect marker must be observed before capture. Any future restart with this phase refuses recapture.
   if(!save(pending))return await error(pending,'journal-unverified');
   let packet;try{packet=await collectors[a.kind](live,a.expiresAt)}catch{return await error(pending,'uncertain-effect')}
   if(!validate(packet,a.kind)||!live())return await error(pending,'invalid-or-interrupted');
   const readyPacket={...pending,phase:'packet-ready',packet};if(!save(readyPacket))return await error(pending,'journal-unverified');
   return await deliver(readyPacket)
  }catch{return {state:'retry'}}finally{busy=false}
 }
 return {step}
}

const sites=Object.freeze({'https://example.com':{chatId:'41000000-0000-4000-8000-000000000003',kind:'fixture-capabilities'},'https://example.org':{chatId:'42000000-0000-4000-8000-000000000003',kind:'imprinter-specimen'}}),site=sites[location.origin],route=()=>!!site&&location.pathname==='/'&&!location.search&&!location.hash;if(!route())return;
const configKey='private.crystal.radio.typed-test.device',pairedKey='private.crystal.radio.typed-test.paired-observed.v2',leaseKey='private.crystal.radio.typed-test.station.auto.v2.'+site.kind,journalKey='private.crystal.radio.typed-test.journal.auto.v2.'+site.kind,terminalKey='private.crystal.radio.typed-test.terminal.auto.v2.'+site.kind;
const packets=Object.freeze({'fixture-capabilities':{v:1,kind:'fixture-capabilities',mutationObserver:true,intersectionObserver:false,visualViewport:true},'imprinter-specimen':{v:1,kind:'imprinter-specimen',site:1,route:2,viewport:[23,40],counts:[1,0,0,0,1,0,0,0,0,0,0,0,0,0],geometry:[[1,0,0,0,23,40],[5,1,1,25,20,5]],assets:[],truncated:false,screenshot:0}});
const clone=x=>JSON.parse(JSON.stringify(x)),visible=()=>route()&&document.visibilityState==='visible';
let timer=null,busy=false,cancel=null,connected=false,registered=false,delay=1000,reads=0,closed=false,halted=false,reg=null;
const root=document.createElement('aside');root.id='crystal-radio-auto-fixture';root.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483647;background:#17352d;color:white;padding:10px;border-radius:8px;font:14px system-ui;max-width:260px';const sh=root.attachShadow({mode:'open'});sh.innerHTML='<button id="enroll" type="button">Enroll Radio once</button><button id="stop" type="button">Stop</button><p id="status" role="status">Not enrolled</p><a id="pair" hidden target="_blank" rel="noopener noreferrer" style="color:white">Approve test device</a>';document.body.append(root);
const $=x=>sh.getElementById(x),say=x=>{$('status').textContent=x;root.hidden=!!GM_getValue(configKey,null)&&!/(Approve|unavailable|unverified|uncertain|error|expired|stopped)/i.test(x)};
function save(k,v){GM_setValue(k,v);return JSON.stringify(GM_getValue(k,null))===JSON.stringify(v)}
function stopTimer(){if(timer!==null)clearTimeout(timer);timer=null;cancel?.abort()}
function schedule(ms=0){if(closed||halted||!visible()||!GM_getValue(configKey,null)||timer!==null)return;timer=setTimeout(()=>{timer=null;void tick()},ms)}
function retry(){delay=Math.min(15000,Math.max(1000,delay*2));schedule(delay)}
function terminal(state){halted=true;say(state+' · sampled '+reads+' · no replay');save(terminalKey,{stationId:reg?.stationId??null,leaseId:reg?.leaseId??null,state});stopTimer()}
async function pairLink(cfg){const fp=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cfg.secret))),b=>b.toString(16).padStart(2,'0')).join('');$('pair').href=cfg.origin+'/radio/v2/typed-test-pair#pair='+fp;$('pair').hidden=false;say('Approve initial enrollment once')}
async function tick(){
 if(busy||closed||halted||!visible())return;const cfg=GM_getValue(configKey,null);if(!cfg)return;busy=true;cancel=new AbortController();const signal=cancel.signal;
 try{
  if(!navigator.locks?.request){halted=true;say('Automatic Radio unavailable; no capture');return}
  await navigator.locks.request('private-crystal-radio-auto-v2-'+site.kind,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock){retry();return}
   if(!visible()||signal.aborted)return;
   reg=GM_getValue(leaseKey,null);
   const previous=GM_getValue(terminalKey,null);if(previous&&previous.stationId===(reg?.stationId??null)&&previous.leaseId===(reg?.leaseId??null)){halted=true;say(previous.state+' · sampled '+reads+' · no replay');return}
   if(reg&&(reg.chatId!==site.chatId||!RUUID.test(reg.stationId||'')||!RUUID.test(reg.leaseId||'')||reg.expiresAt<=Date.now())){terminal('expired');return}
   const base=createRadioTransport(cfg),transport=(action,b)=>base(action.replace(/^typed-/,'typed-test-'),b,signal);
   if(!connected){try{if((await base('typed-test-device',{},signal)).state!=='ready')throw Error();connected=true;save(pairedKey,true);$('pair').hidden=true}catch{if(visible()&&!signal.aborted&&!GM_getValue(pairedKey,false))await pairLink(cfg);else say('Waiting for existing Radio connection');retry();return}}
   if(!visible()||signal.aborted)return;
   if(!reg){reg={stationId:crypto.randomUUID(),leaseId:crypto.randomUUID(),chatId:site.chatId,maxSteps:5,expiresAt:Date.now()+1800000};if(!save(leaseKey,reg)){halted=true;say('Station journal unverified; no capture');return}}
   if(!registered){const r=await base('typed-test-register',reg,signal);if(!['registered','already-registered'].includes(r.state)){terminal('registration unverified');return}registered=true}
   if(!visible()||signal.aborted)return;
   const scope={stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId};say('Station ready; automatic waiting');
   const ledger={load:()=>GM_getValue(journalKey,null),save:v=>save(journalKey,v)},collectors=Object.freeze({[site.kind]:async live=>{if(!live())throw Error();reads++;return clone(packets[site.kind])}}),validate=(p,k)=>k===site.kind&&JSON.stringify(p)===JSON.stringify(packets[site.kind]);
   const r=await createAutoTyped({scope,transport,ledger,enabled:()=>!closed&&!signal.aborted,visible,clock:Date.now,collectors,validate}).step();
   if(r.state==='waiting'||r.state==='retry'||r.state==='retry-error'||r.state==='busy'){say(r.state==='waiting'?'Station ready; automatic waiting':'Report or connection pending; no replay');retry();return}
   if(r.state==='paused'){if(visible())schedule(1000);return}
   terminal(r.state)
  })
 }catch{connected=false;registered=false;if(visible()&&!signal.aborted){say('Connection pending; no replay');retry()}}finally{busy=false;cancel=null;if(!halted&&!closed&&visible()&&timer===null)schedule(delay)}
}
$('enroll').onclick=async e=>{if(!e.isTrusted||GM_getValue(configKey,null))return;const raw=prompt('Enter your trusted private Radio Worker HTTPS address.');const origin=parseRadioOrigin(raw);if(!origin||!confirm('Use this private Radio test endpoint? '+origin))return;const cfg={origin,secret:'d1.'+Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')};if(!save(configKey,cfg)){say('Enrollment storage unverified');return}$('enroll').hidden=true;await pairLink(cfg);schedule(1000)};
$('stop').onclick=e=>{if(!e.isTrusted)return;closed=true;stopTimer();reg=GM_getValue(leaseKey,null);terminal('stopped locally');const j=GM_getValue(journalKey,null),cfg=GM_getValue(configKey,null);if(j&&reg&&cfg)void createRadioTransport(cfg)('typed-test-stop',{stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId,assignmentId:j.assignmentId}).catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTimer();else{delay=1000;schedule(0)}});addEventListener('pagehide',()=>{closed=true;stopTimer()});addEventListener('pageshow',e=>{if(e.persisted){closed=false;delay=1000;schedule(0)}});
if(GM_getValue(configKey,null)){$('enroll').hidden=true;root.hidden=true;schedule(0)}
})();
