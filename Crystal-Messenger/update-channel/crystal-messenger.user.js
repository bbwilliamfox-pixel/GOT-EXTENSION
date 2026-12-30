// ==UserScript==
// @name         Crystal Messenger
// @namespace    crystal.standalone.messenger.v1
// @version      0.1.0-test.2
// @description  One explicitly authorized bounded diagnostic, private queued relay; experimental.
// @match        https://chatgpt.com/*
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://youtube.com/*
// @match        https://www.tiktok.com/*
// @match        https://m.tiktok.com/*
// @match        https://tiktok.com/*
// @run-at       document-start
// @noframes
// @inject-into  content
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @updateURL    https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Messenger/update-channel/crystal-messenger.meta.js
// @downloadURL  https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Messenger/update-channel/crystal-messenger.user.js
// ==/UserScript==
(function(){'use strict';
if(window.top!==window.self||location.protocol!=='https:'||typeof GM_getValue!=='function'||typeof GM_setValue!=='function'||typeof GM_registerMenuCommand!=='function')return;
'use strict';
// Private prototype. Input exclusively from trusted, isolated Messenger producer; not a page-message API.
const OUTBOX_KEY='crystal.messenger.diagnostic-outbox.v1';
const YOUTUBE=new Set(['https://www.youtube.com','https://m.youtube.com','https://youtube.com']);
const CHATGPT='https://chatgpt.com', PRODUCT='youtube-next-tap', RELEASE='0.1.0-test.2';
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ARM_MS=70000, MAX_ENTRIES=2, MAX_ATTEMPTS=3, MAX_BODY=2048;
const TIMES=['navigationStartMs','navigationFinishMs','controlObservedMs','metadataObservedMs','canPlayObservedMs','loadedMetadataEventMs','canPlayEventMs','playingEventMs','sampleDurationMs'];
const FULL_TIMES=['documentStartFromTapMs','responseStartFromTapMs','responseEndFromTapMs','domContentLoadedFromTapMs','loadEndFromTapMs'];
const OUTCOMES=new Set(['complete','timeout','cancelled','route-changed','hidden','copied','no-matching-tap']);
const MODES=new Set(['SPA','full-document']), MANAGER=new Set(['verified','unavailable']);
const NAV=new Set(['navigate','reload','back_forward','prerender','unknown']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function exact(o,required,optional=[]){return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&required.every(k=>own(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k))}
const time=v=>v===null||Number.isInteger(v)&&v>=0&&v<=30000;
const integer=v=>Number.isSafeInteger(v)&&v>=0;
function encodeReport(raw){
 if(!exact(raw,['schema',...TIMES,'outcome','mode','managerStorage','fullDocument'],['limits'])||raw.schema!=='lecternlight.next-tap.v2'||!TIMES.every(k=>time(raw[k]))||!OUTCOMES.has(raw.outcome)||!MODES.has(raw.mode)||!MANAGER.has(raw.managerStorage))return null;
 let full=null;
 if(raw.fullDocument!==null){
  if(raw.mode!=='full-document'||!exact(raw.fullDocument,[...FULL_TIMES,'navigationType'])||!FULL_TIMES.every(k=>time(raw.fullDocument[k]))||!NAV.has(raw.fullDocument.navigationType))return null;
  full={navigationType:raw.fullDocument.navigationType};for(const k of FULL_TIMES)full[k]=raw.fullDocument[k];
 }
 // Reconstruct, never spread original report or retain local limits/other text.
 const packet={schema:'crystal-diagnostics/next-tap.v1',product:PRODUCT,release:RELEASE,mode:raw.mode,managerStorage:raw.managerStorage,outcome:raw.outcome};
 for(const k of TIMES)packet[k]=raw[k];packet.fullDocument=full;
 const body=JSON.stringify(packet);
 return body.length<=MAX_BODY&&/^[\x20-\x7e]+$/.test(body)?body:null;
}
function validBody(body){
 if(typeof body!=='string'||body.length>MAX_BODY||! /^[\x20-\x7e]+$/.test(body))return false;
 try {const p=JSON.parse(body);if(!exact(p,['schema','product','release','mode','managerStorage','outcome',...TIMES,'fullDocument'])||p.schema!=='crystal-diagnostics/next-tap.v1'||p.product!==PRODUCT||p.release!==RELEASE)return false;const r={schema:'lecternlight.next-tap.v2',mode:p.mode,managerStorage:p.managerStorage,outcome:p.outcome,fullDocument:p.fullDocument};for(const k of TIMES)r[k]=p[k];return encodeReport(r)===body;}catch{return false}
}
const empty=()=>({version:1,armed:null,entries:[]});
function validState(s){
 return exact(s,['version','armed','entries'])&&s.version===1&&(s.armed===null||exact(s.armed,['product','release','started','expires'])&&s.armed.product===PRODUCT&&s.armed.release===RELEASE&&integer(s.armed.started)&&s.armed.expires===s.armed.started+ARM_MS)&&Array.isArray(s.entries)&&s.entries.length<=MAX_ENTRIES&&new Set(s.entries.map(x=>x?.id)).size===s.entries.length&&new Set(s.entries.map(x=>x?.body)).size===s.entries.length&&s.entries.every(x=>exact(x,['id','body','attempts'])&&ID.test(x.id)&&validBody(x.body)&&integer(x.attempts)&&x.attempts<=MAX_ATTEMPTS);
}
function createDiagnosticOutbox({origin,storage,now=Date.now,randomUUID=()=>crypto.randomUUID()}={}){
 if(!storage||typeof storage.get!=='function'||typeof storage.set!=='function'||typeof now!=='function'||typeof randomUUID!=='function')throw Error('Invalid outbox configuration');
 const producer=YOUTUBE.has(origin),consumer=origin===CHATGPT;let visited=false;
 function read(){const x=storage.get(OUTBOX_KEY);if(x===null||x===undefined)return {raw:null,state:empty()};if(!validState(x))throw Error('Invalid outbox');return {raw:x,state:x}}
 function write(before,next){
  if(!validState(next)||JSON.stringify(read().raw)!==JSON.stringify(before.raw))throw Error('Outbox changed');
  storage.set(OUTBOX_KEY,next);
  if(JSON.stringify(read().state)!==JSON.stringify(next))throw Error('Outbox write uncertain');
 }
 function arm({confirmed=false,product,release}={}){
  if(!producer)return 'denied';if(confirmed!==true)return 'not-confirmed';if(product!==PRODUCT||release!==RELEASE)return 'invalid';
  try{let before=read(),s=before.state,t=now();if(!integer(t)||!integer(t+ARM_MS))return 'invalid';if(s.entries.length>=MAX_ENTRIES)return 'full';if(s.armed&&t>=s.armed.started&&t<=s.armed.expires)return 'arm-active';write(before,{...s,armed:{product:PRODUCT,release:RELEASE,started:t,expires:t+ARM_MS}});return 'armed'}catch{return 'unavailable'}
 }
 function capture(raw){
  if(!producer)return 'denied';
  try {const before=read(),s=before.state,a=s.armed,t=now();if(!a)return 'not-armed';if(!integer(t)||t<a.started||t>a.expires){write(before,{...s,armed:null});return 'expired'}
   // Old document pagehide is interim; exact matching producer owns any resumed local trace.
   if(raw?.schema==='lecternlight.next-tap.v2'&&raw.outcome==='pagehide')return 'preliminary';
   const body=encodeReport(raw);if(!body)return 'invalid';
   if(s.entries.some(e=>e.body===body)){write(before,{...s,armed:null});return 'duplicate'}
   if(s.entries.length>=MAX_ENTRIES){write(before,{...s,armed:null});return 'full'}
   const id=randomUUID();if(typeof id!=='string'||!ID.test(id)||s.entries.some(e=>e.id===id))return 'unavailable';
   write(before,{...s,armed:null,entries:[...s.entries,{id,body,attempts:0}]});return 'queued'
  }catch{return 'unavailable'}
 }
 function cancelArm({confirmed=false}={}){
  if(!producer)return 'denied';if(confirmed!==true)return 'not-confirmed';
  try{const b=read();if(b.state.armed)write(b,{...b.state,armed:null});return 'cancelled'}catch{return 'unavailable'}
 }
 function snapshot(){
  if(!producer&&!consumer)return Object.freeze({available:false,armed:false,count:0,retryLimit:false});
  try{const s=read().state,t=now();return Object.freeze({available:true,armed:!!(s.armed&&integer(t)&&t>=s.armed.started&&t<=s.armed.expires),count:s.entries.length,retryLimit:!!(s.entries[0]?.attempts>=MAX_ATTEMPTS)})}catch{return Object.freeze({available:false,armed:false,count:0,retryLimit:false})}
 }
 async function visit({confirmed=false,send}={}){
  if(!consumer)return 'denied';if(confirmed!==true)return 'not-confirmed';if(typeof send!=='function')return 'unavailable';if(visited)return 'visited';visited=true;
  let item;
  try{const before=read(),s=before.state;item=s.entries[0];if(!item)return 'empty';if(item.attempts>=MAX_ATTEMPTS)return 'retry-limit';
   write(before,{...s,entries:[{...item,attempts:item.attempts+1},...s.entries.slice(1)]});
  }catch{return 'unavailable'}
  let reply;try{reply=await send({id:item.id,body:item.body})}catch{return 'retained'}
  if(!reply||reply.receiptVerified!==true||reply.id!==item.id||!['sent','already_sent'].includes(reply.state))return 'retained';
  try{const before=read(),s=before.state,entry=s.entries.find(e=>e.id===item.id);if(!entry)return 'delivered';if(entry.body!==item.body)return 'retained';write(before,{...s,entries:s.entries.filter(e=>e.id!==item.id)});return 'delivered'}catch{return 'retained'}
 }
 return Object.freeze({arm,capture,cancelArm,snapshot,visit});
}

const TASK_KEY='crystal.messenger.next-task.v1';
function createOneShotTask({storage,now=Date.now,randomUUID=()=>crypto.randomUUID()}={}){
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[a-f0-9]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 const finite=t=>Number.isSafeInteger(t)&&t>=0;
 function raw(){return storage.get(TASK_KEY)}
 function valid(x){const t=now();return !!x&&Object.keys(x).sort().join(',')==='expires,id,issued,kind,state,version'&&x.version===1&&x.kind==='youtube-next-tap'&&uuid.test(x.id||'')&&['issued','consumed'].includes(x.state)&&finite(t)&&finite(x.issued)&&finite(x.expires)&&x.issued<=t&&x.expires>=t&&x.expires-x.issued<=300000}
 function write(old,next){if(JSON.stringify(raw()??null)!==JSON.stringify(old??null))throw Error('changed');storage.set(TASK_KEY,next);if(JSON.stringify(raw()??null)!==JSON.stringify(next??null))throw Error('uncertain')}
 function issue(){try{const before=raw(),t=now();if(valid(before))return 'active';const id=randomUUID();if(!uuid.test(id)||!finite(t)||!finite(t+300000))return 'unavailable';write(before,{version:1,kind:'youtube-next-tap',id,state:'issued',issued:t,expires:t+300000});return 'issued'}catch{return 'unavailable'}}
 function consume(){try{const before=raw(),t=now();if(!valid(before)||before.state!=='issued')return 'not-issued';write(before,{...before,state:'consumed',expires:Math.min(before.expires,t+70000)});return {status:'consumed',id:before.id}}catch{return 'unavailable'}}
 function canCapture(id){try{const x=raw();return valid(x)&&x.state==='consumed'&&x.id===id}catch{return false}}
 function complete(id){try{const x=raw();if(x?.id===id&&x.state==='consumed')write(x,null);return 'completed'}catch{return 'unavailable'}}
 function cancel(){try{const x=raw();if(x!=null)write(x,null);return 'cancelled'}catch{return 'unavailable'}}
 function status(){try{const x=raw();return valid(x)?x.state:'none'}catch{return 'unavailable'}}
 return Object.freeze({issue,consume,canCapture,complete,cancel,status})
}

const origin=location.origin;
if(!YOUTUBE.has(origin)&&origin!==CHATGPT)return; // TikTok adapter intentionally absent; no reads/requests.
const restricted=key=>Object.freeze({get:k=>{if(k!==key)throw Error('wrong local bucket');return GM_getValue(key,null)},set:(k,v)=>{if(k!==key)throw Error('wrong local bucket');GM_setValue(key,v)}});
const outbox=createDiagnosticOutbox({origin,storage:restricted(OUTBOX_KEY)}),tasks=createOneShotTask({storage:restricted(TASK_KEY)});
if(YOUTUBE.has(origin)){
'use strict';
(function(outbox,tasks){
const ID=/^[A-Za-z0-9_-]{11}$/;
function makeTrace(){
 let target=null,t0=null,done=false,result=null;
 const r={schema:'lecternlight.next-tap.v2',navigationStartMs:null,navigationFinishMs:null,controlObservedMs:null,metadataObservedMs:null,canPlayObservedMs:null,loadedMetadataEventMs:null,canPlayEventMs:null,playingEventMs:null,sampleDurationMs:null,outcome:'not-started'};
 const keys={navigationStart:'navigationStartMs',navigationFinish:'navigationFinishMs',loadedmetadata:'loadedMetadataEventMs',canplay:'canPlayEventMs',playing:'playingEventMs'};
 function put(k,at){if(done||t0===null||!Number.isFinite(at)||at<t0||at-t0>30000||r[k]!==null)return;r[k]=Math.round(at-t0)}
 function begin({trusted,id,at}){if(done||target||!trusted||!ID.test(id||'')||!Number.isFinite(at))return false;target=id;t0=at;return true}
 function note(kind,at,id){if(!keys[kind]||!target||kind!=='navigationStart'&&id!==target)return;put(keys[kind],at)}
 function observe({id,at,control,readyState}){if(!target||id!==target)return;if(control===true)put('controlObservedMs',at);if(Number.isInteger(readyState)&&readyState>=1&&readyState<=4)put('metadataObservedMs',at);if(Number.isInteger(readyState)&&readyState>=3&&readyState<=4)put('canPlayObservedMs',at)}
 function finish(at,outcome){if(!done){done=true;r.sampleDurationMs=t0!==null&&Number.isFinite(at)&&at>=t0?Math.min(30000,Math.round(at-t0)):null;r.outcome=['complete','timeout','cancelled','route-changed','hidden','copied','no-matching-tap','pagehide'].includes(outcome)?outcome:'cancelled';result={...r,limits:['Native next video link only. Full reload continuation requires verified manager storage and same-origin exact target.','Control observed means unique visible native play button under matching watch marker, not click-tested. Media timing additionally requires matching native player video identity.','Ready-state observation is an upper bound, separate from actual native playing event.','No playback forced. Missing events are null, not zero. Full-document timing combines wall clock and new document timeOrigin; clock changes can invalidate it.']}}return {...result}}
 return {begin,note,observe,finish,report:()=>result?{...result}:{...r},target:()=>target};
}
function validPending(p,id,now){
 if(!p||Object.keys(p).sort().join(',')!=='epoch,id,jobId,version'||p.version!==2||!ID.test(p.id||'')||p.id!==id||!Number.isSafeInteger(p.epoch)||!Number.isFinite(now)||now-p.epoch<0||now-p.epoch>30000)return null;
 return typeof p.jobId==='string'&&tasks.canCapture(p.jobId)?{version:2,id:p.id,epoch:p.epoch,jobId:p.jobId}:null
}
function resumeClock(epoch,origin,monotonic){
 if(![epoch,origin,monotonic].every(Number.isFinite)||monotonic<0)return null;
 const offset=origin-epoch,elapsed=offset+monotonic;return offset>=0&&elapsed<=30000?{offset,elapsed}:null
}
function showReport(d,report,clipboard){
 const panel=d.createElement('section');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','YouTube next-tap report');panel.style.cssText='position:fixed;z-index:2147483647;inset:12px;max-width:480px;max-height:75vh;margin:auto;padding:16px;border:1px solid #627568;border-radius:12px;background:#1d2522;color:#fff;font:16px system-ui;display:flex;flex-direction:column;gap:12px;box-shadow:0 10px 40px #0008;';const title=d.createElement('strong');title.textContent='YouTube next-tap report';
 const ta=d.createElement('textarea');ta.readOnly=true;ta.setAttribute('aria-label','Selectable diagnostic report');ta.style.cssText='width:100%;flex:1;min-height:180px;font:14px monospace;background:#101713;color:white;padding:10px;';const text=JSON.stringify(report,null,2);ta.value=text;
 const note=d.createElement('p');note.style.cssText='font-size:13px;margin:0';note.textContent='Select or copy the text below. If automatic copy fails, use the selection menu.';
 const row=d.createElement('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 const btn=(label,fn)=>{const b=d.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:48px;padding:8px 14px;border:1px solid #829c91;border-radius:7px;background:#32493e;color:white;font:16px system-ui';b.addEventListener('click',e=>{if(e?.isTrusted===true)fn()});return b};
 const copy=btn('Copy text',()=>{try{ta.focus();ta.select()}catch{}try{if(typeof clipboard==='function')clipboard(text,'text')}catch{}note.textContent='Text selected. If paste is empty, use the selection menu’s Copy.'});
 const close=btn('Close',()=>panel.remove());row.append(copy,close);panel.append(title,note,ta,row);(d.body||d.documentElement).append(panel);return panel
}
if(typeof module==='object'&&module.exports){module.exports={makeTrace,validPending,resumeClock,showReport};return}
const d=document,w=window;if(w.top!==w.self||!['youtube.com','www.youtube.com','m.youtube.com'].includes(location.hostname)||location.protocol!=='https:'||typeof GM_registerMenuCommand!=='function')return;
const watchId=u=>{try{const x=new URL(u,location.href);if(x.protocol!=='https:'||x.hostname!==location.hostname||x.pathname!=='/watch')return null;const id=x.searchParams.get('v');return ID.test(id||'')?id:null}catch{return null}};
const storage=typeof GM_getValue==='function'&&typeof GM_setValue==='function',key='pending-next-tap-v2:'+location.hostname;
let trace=null,last=null,phase='',timer=0,frame=0,observer=null,observedRoot=null,checks=0,routeSeen=false,pending=null,persist='unavailable',mode='SPA',offset=0,dialog=null,activeJobId=null;
const now=()=>offset+performance.now();
function pendingWrite(id){if(!storage)return;try{pending={version:2,id,epoch:Date.now(),jobId:activeJobId};GM_setValue(key,pending);const verified=GM_getValue(key,null);if(!validPending(verified,id,Date.now())||verified.epoch!==pending.epoch)throw Error('not verified');persist='verified'}catch{pending=null;persist='unavailable'}}
function pendingClear(){if(!pending||!storage)return;try{const old=GM_getValue(key,null);if(old?.id===pending.id&&old.epoch===pending.epoch&&old.jobId===pending.jobId)GM_setValue(key,null)}catch{}pending=null}
function fullTiming(){try{const a=performance.getEntriesByType('navigation');if(a.length!==1)return null;const n=a[0],out={documentStartFromTapMs:Math.round(offset),navigationType:['navigate','reload','back_forward','prerender'].includes(n.type)?n.type:'unknown'};for(const [f,k] of [['responseStart','responseStartFromTapMs'],['responseEnd','responseEndFromTapMs'],['domContentLoadedEventEnd','domContentLoadedFromTapMs'],['loadEventEnd','loadEndFromTapMs']])out[k]=Number.isFinite(n[f])&&n[f]>0&&n[f]+offset<=30000?Math.round(n[f]+offset):null;return out}catch{return null}}
function cancelWork(){if(timer)w.clearTimeout(timer);timer=0;if(frame)w.cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;observedRoot=null;d.removeEventListener('click',onTap,true);d.removeEventListener('yt-navigate-start',navStart);d.removeEventListener('yt-navigate-finish',navFinish);for(const e of ['loadedmetadata','canplay','playing'])d.removeEventListener(e,mediaEvent,true);d.removeEventListener('DOMContentLoaded',readyEvent);w.removeEventListener('load',readyEvent);d.removeEventListener('visibilitychange',visibility);w.removeEventListener('pagehide',pagehide)}
function makeReport(reason){let r=trace.finish(now(),reason);return {...r,mode,managerStorage:persist,fullDocument:mode==='full-document'?fullTiming():null}}
function stop(reason){if(!phase)return;const hadTarget=!!trace.target();last=makeReport(reason);phase='';cancelWork();pendingClear();trace=null;let queued='not-queued';if(tasks.canCapture(activeJobId)){if(hadTarget&&!['cancelled','no-matching-tap','pagehide'].includes(reason))queued=outbox.capture(last);else outbox.cancelArm({confirmed:true});tasks.complete(activeJobId)}activeJobId=null;last={...last,messengerDelivery:queued};}
function visibility(){if(d.hidden){if(frame)w.cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;observedRoot=null}else if(phase==='sampling')queue()}
function pagehide(){if(!phase)return;last=makeReport('pagehide');phase='';cancelWork();trace=null;/* Keep verified pending record solely for exact same-host next document, expiring after 30s. */}
function arm(){if(phase||d.hidden)return;const claim=tasks.consume();if(claim?.status!=='consumed')return;activeJobId=claim.id;const approval=outbox.arm({confirmed:true,product:'youtube-next-tap',release:'0.1.0-test.2'});if(approval!=='armed'){tasks.complete(activeJobId);activeJobId=null;return}trace=makeTrace();phase='armed';checks=0;routeSeen=false;offset=0;mode='SPA';persist='unavailable';d.addEventListener('click',onTap,true);d.addEventListener('visibilitychange',visibility);w.addEventListener('pagehide',pagehide);timer=w.setTimeout(()=>stop('no-matching-tap'),30000)}
function activate(ms){phase='sampling';d.addEventListener('yt-navigate-start',navStart);d.addEventListener('yt-navigate-finish',navFinish);for(const ev of ['loadedmetadata','canplay','playing'])d.addEventListener(ev,mediaEvent,true);d.addEventListener('DOMContentLoaded',readyEvent);w.addEventListener('load',readyEvent);timer=w.setTimeout(()=>stop('timeout'),Math.max(0,ms))}
function onTap(e){if(phase!=='armed'||!e.isTrusted||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||(e.button!==undefined&&e.button!==0))return;const a=e.target?.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const id=watchId(a.href);if(!id||id===watchId(location.href)||!trace.begin({trusted:true,id,at:now()}))return;d.removeEventListener('click',onTap,true);w.clearTimeout(timer);pendingWrite(id);activate(20000)}
function navStart(){if(phase==='sampling'&&mode==='SPA')trace.note('navigationStart',now())}
function navFinish(){if(phase!=='sampling')return;const id=watchId(location.href);if(id!==trace.target()){if(routeSeen)stop('route-changed');return}routeSeen=true;if(mode==='SPA')trace.note('navigationFinish',now(),id);inspect();queue()}
function readyEvent(){if(phase==='sampling'&&watchId(location.href)===trace.target()){routeSeen=true;inspect();queue()}}
function one(root,selector){const a=root?.querySelectorAll(selector);return a?.length===1?a[0]:null}
function visible(e){if(!e?.isConnected||e.disabled||e.getAttribute('aria-disabled')==='true'||e.getAttribute('aria-hidden')==='true')return false;const r=e.getBoundingClientRect(),c=w.getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility==='visible'&&c.pointerEvents!=='none'&&Number(c.opacity)>0}
function context(){const id=watchId(location.href);if(phase!=='sampling'||d.hidden||id!==trace.target())return null;const roots=d.querySelectorAll('ytd-watch-flexy[video-id],ytm-watch[video-id]');if(roots.length>4)return null;const match=[...roots].filter(e=>e.isConnected&&e.getAttribute('video-id')===id);if(match.length!==1)return null;const root=match[0],player=one(root,'#movie_player');if(!player||!player.isConnected||player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting'))return null;const video=one(player,'video');if(!video?.isConnected)return null;let mediaId=null;try{const x=player.getVideoData?.()?.video_id;if(ID.test(x||''))mediaId=x}catch{}return {id,root,player,video,mediaId}}
function queue(){if(phase!=='sampling'||d.hidden||frame||checks>=24||!w.requestAnimationFrame)return;frame=w.requestAnimationFrame(()=>{frame=0;inspect()})}
function inspect(expectedEvent=null,knownContext=null){if(phase!=='sampling'||d.hidden||checks>=24)return;checks++;const c=knownContext||context();if(!c)return;const at=now(),button=one(c.player,'button.ytp-play-button'),confirmed=c.mediaId===c.id;trace.observe({id:c.id,at,control:(!c.mediaId||confirmed)&&visible(button),readyState:confirmed?c.video.readyState:null});if(confirmed&&expectedEvent?.target===c.video)trace.note(expectedEvent.type,at,c.id);
 const r=trace.report();if(r.controlObservedMs!==null){observer?.disconnect();observer=null;observedRoot=null}else if(w.MutationObserver&&checks<24&&observedRoot!==c.root){observer?.disconnect();observer=new w.MutationObserver(queue);observer.observe(c.root,{childList:true,subtree:true});observedRoot=c.root}
 if(r.controlObservedMs!==null&&r.playingEventMs!==null)stop('complete');else if(checks>=24){observer?.disconnect();observer=null;observedRoot=null}}
function mediaEvent(e){if(phase!=='sampling'||d.hidden||checks>=24||e.target?.localName!=='video')return;const c=context();if(c?.video!==e.target)return;inspect(e,c)}
function resumeOnce(){if(!storage)return;let p;try{p=GM_getValue(key,null)}catch{return}if(!p)return;const date=Date.now(),id=watchId(location.href);if(!validPending(p,id,date)){if(!p||!Number.isFinite(p.epoch)||date-p.epoch>30000||date<p.epoch)try{GM_setValue(key,null)}catch{}return}const clock=resumeClock(p.epoch,performance.timeOrigin,performance.now());if(!clock){try{GM_setValue(key,null)}catch{}return}activeJobId=p.jobId;pending=p;persist='verified';offset=clock.offset;mode='full-document';trace=makeTrace();trace.begin({trusted:true,id,at:0});routeSeen=true;checks=0;d.addEventListener('visibilitychange',visibility);w.addEventListener('pagehide',pagehide);activate(20000-clock.elapsed);if(d.readyState!=='loading')readyEvent()}
GM_registerMenuCommand('Crystal Messenger · Status',()=>{dialog?.remove();dialog=showReport(d,{task:tasks.status(),outbox:outbox.snapshot(),sample:phase||'idle',delivery:last?.messengerDelivery||'not-recorded'},null)});
resumeOnce();if(!phase&&tasks.status()==='issued'){if(d.hidden){const visibleOnce=()=>{if(!d.hidden){d.removeEventListener('visibilitychange',visibleOnce);arm()}};d.addEventListener('visibilitychange',visibleOnce)}else arm()}
})(outbox,tasks);
return;
}
if(origin!==CHATGPT)return;
const {parseRememberedOrigin,createRememberedMailbox}=(()=>{
const DEVICE_KEY='crystal.mailbox.device.v1';
const SECRET=/^d1\.[a-f0-9]{64}$/;const HEX=/^[a-f0-9]{64}$/;const ID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;const SHA=/^[a-f0-9]{40}$/;
const encoder=new TextEncoder();const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
const validBody=s=>typeof s==='string'&&s.trim()!==''&&encoder.encode(s).length<=4096&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
const goodDate=d=>{try{return typeof d==='string'&&new Date(d).toISOString()===d}catch{return false}};
function parseRememberedOrigin(raw){if(typeof raw!=='string'||raw.length>160||raw!==raw.trim()||!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/i.test(raw))return null;try{const u=new URL(raw),label='[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||u.pathname!=='/'||!(new RegExp('^'+label+'\\.'+label+'\\.workers\\.dev$')).test(u.hostname))return null;return u.origin+'/';}catch{return null}}
function createRememberedMailbox({origin,storage,fetcher=fetch}={}){
 const target=parseRememberedOrigin(origin);if(!target||!storage||typeof storage.get!=='function'||typeof storage.set!=='function'||typeof fetcher!=='function')throw Error('Invalid mailbox setup');
 let record=storage.get(DEVICE_KEY),busy=false,messages=[];const states=['pending','ready','denied'];
 function validRecord(r){return r&&r.origin===target&&typeof r.secret==='string'&&SECRET.test(r.secret)&&states.includes(r.state)&&(r.pending===null||(r.pending&&ID.test(r.pending.id)&&HEX.test(r.pending.hash)));}
 // A mismatched or corrupted record must not leak a device secret to a new origin.
 if(record!==null&&!validRecord(record))throw Error('Existing device does not match mailbox address');
 function persist(next){const existing=storage.get(DEVICE_KEY);if(JSON.stringify(existing)!==JSON.stringify(record)){record=validRecord(existing)?existing:null;messages=[];throw Error('Device changed in another tab');}storage.set(DEVICE_KEY,next);const x=storage.get(DEVICE_KEY);if(JSON.stringify(x)!==JSON.stringify(next))throw Error('Could not verify local storage');record=next;}
 const snapshot=()=>({state:record?.state||'unpaired',busy,pending:!!record?.pending,messages:messages.map(m=>({...m}))});
 async function pair(){if(busy)throw Error('Busy');if(!record){persist({origin:target,secret:'d1.'+hex(crypto.getRandomValues(new Uint8Array(32))),state:'pending',pending:null});}const fingerprint=await digest(record.secret);return {fingerprint,url:target+'#pair='+fingerprint};}
 async function responseJson(r){if(!r.body||Number(r.headers.get('content-length'))>262144)throw Error('Invalid response');const reader=r.body.getReader();let bytes=0;const chunks=[];try{while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>262144){await reader.cancel();throw Error('Response too large')}chunks.push(x.value)}}finally{reader.releaseLock()}const a=new Uint8Array(bytes);let pos=0;for(const c of chunks){a.set(c,pos);pos+=c.byteLength}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(a));}
 async function request(action,body){if(!record)throw Error('No device');const routes={status:'GET',send:'POST',inbox:'GET',revoke:'POST'};if(!Object.hasOwn(routes,action))throw Error('Invalid route');const method=routes[action],url=target+'device-mail/v1/'+action;const r=await fetcher(url,{method,headers:{Authorization:'Bearer '+record.secret,'X-Crystal-Client':'widget-v1',...(method==='POST'?{'Content-Type':'application/json'}:{})},body:method==='POST'?JSON.stringify(body):undefined,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(r.redirected||(r.url&&r.url!==url))throw Error('Unexpected redirect');return {status:r.status,data:await responseJson(r)};}
 function denied(){persist({...record,state:'denied'});messages=[];return 'denied';}
 async function run(fn,fallback='unavailable'){if(busy)return 'busy';busy=true;try{return await fn()}catch{return fallback}finally{busy=false}}
 async function check(){if(!record)return 'not_paired';return run(async()=>{const r=await request('status');if(r.status===401||r.status===403)return denied();if(r.status!==200||r.data.state!=='ready')return 'unavailable';persist({...record,state:'ready'});return 'ready'});}
 async function messageHash(body){const key=await crypto.subtle.importKey('raw',encoder.encode(record.secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,encoder.encode('crystal-draft-v1|'+body)))}
 async function send(body,expectedId){if(record?.state!=='ready')return 'not_ready';if(!validBody(body)||!ID.test(expectedId||''))return 'invalid_draft';return run(async()=>{const hash=await messageHash(body);if(record.pending&&(record.pending.hash!==hash||record.pending.id!==expectedId))return 'pending_conflict';if(!record.pending)persist({...record,pending:{id:expectedId,hash}});const id=record.pending.id,r=await request('send',{id,body});if(r.status===401||r.status===403)return denied();if(r.status===409)return 'conflict';const x=r.data.receipt;if(((r.status===201&&r.data.state==='sent')||(r.status===200&&r.data.state==='already_sent'))&&x?.id===id&&SHA.test(x.blob)&&(x.commit===null||SHA.test(x.commit))){persist({...record,pending:null});return r.data.state;}return 'uncertain';},'uncertain')}
 async function receive(){if(record?.state!=='ready')return 'not_ready';return run(async()=>{const r=await request('inbox');if(r.status===401||r.status===403)return denied();const m=r.data.messages;if(r.status!==200||r.data.state!=='received'||!Array.isArray(m)||m.length>20||new Set(m.map(x=>x?.id)).size!==m.length||m.some(x=>!ID.test(x?.id)||!ID.test(x.replyTo)||!validBody(x.body)||!goodDate(x.createdAt)||!SHA.test(x.blob)))return 'unavailable';messages=m.map(x=>({id:x.id,replyTo:x.replyTo,body:x.body,createdAt:x.createdAt,blob:x.blob}));return 'received'})}
 async function signout(){if(!record)return 'not_paired';return run(async()=>{const r=await request('revoke',{});if(r.status===401||r.status===403)return denied();if(r.status!==200||r.data.state!=='revoked')return 'uncertain';persist(null);messages=[];return 'revoked'},'uncertain')}
 function forget(){if(busy)throw Error('Busy');persist(null);messages=[];}
 return Object.freeze({snapshot,pair,check,send,receive,signout,forget});
}

return {parseRememberedOrigin,createRememberedMailbox};})();

const CONFIG='crystal.mailbox.origin.v1',deviceKey='crystal.mailbox.device.v1',mailStore={get:k=>GM_getValue(k,null),set:(k,v)=>GM_setValue(k,v)};
let flushing=false,lastDelivery='not-attempted',panel=null;
function getClient(){const address=parseRememberedOrigin(GM_getValue(CONFIG,''));if(!address)return null;return createRememberedMailbox({origin:address,storage:mailStore})}
function showStatus(message,link=null){panel?.remove();const d=document,e=d.createElement('section');panel=e;e.setAttribute('role','dialog');e.setAttribute('aria-label','Crystal Messenger');e.style.cssText='position:fixed;z-index:2147483647;inset:12px;max-width:460px;max-height:60vh;margin:auto;padding:18px;border-radius:12px;background:#1d2522;color:white;font:16px system-ui;overflow:auto;border:1px solid #728a7e';const title=d.createElement('h2');title.textContent='Crystal Messenger';const body=d.createElement('p');body.textContent=String(message);body.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';e.append(title,body);if(link){const a=d.createElement('a');a.textContent='Open secure pairing portal';a.href=link;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';a.style.cssText='display:block;color:#a5d8be;min-height:48px';e.append(a)}const close=d.createElement('button');close.textContent='Close';close.style.cssText='min-height:48px;padding:10px';close.addEventListener('click',ev=>{if(ev.isTrusted)e.remove()});e.append(close);(d.body||d.documentElement).append(e)}
function configure(){const old=parseRememberedOrigin(GM_getValue(CONFIG,''));if(old)return old;const entered=window.prompt('Existing Crystal Mailbox Worker address (not a password).','');const next=parseRememberedOrigin(entered);if(!next){showStatus('No valid address saved. Enter the existing HTTPS workers.dev address.');return null}if(GM_getValue(deviceKey,null)!==null){showStatus('Existing device record found; no address change made.');return null}GM_setValue(CONFIG,next);if(GM_getValue(CONFIG,'')!==next){showStatus('Address could not be saved.');return null}return next}
async function prepare(client){let status=await client.check();if(status!=='ready'){showStatus('Pairing not confirmed. Approve the matching fingerprint in the secure portal first.');return}const task=tasks.issue();showStatus(task==='issued'?'Paired. Next diagnostic prepared. Open or refresh YouTube within five minutes and tap a video. On your next ChatGPT visit, one private report will be sent automatically.':task==='active'?'Already prepared. Open or refresh YouTube and tap one video.':'Diagnostic could not be prepared; no automatic task created.');void flush()}
async function pairPrepare(){try{if(!configure())return;const client=getClient();if(!client)return;if(client.snapshot().state==='ready'){await prepare(client);return}const info=await client.pair();showStatus('Compare this fingerprint in the existing secure portal:\n'+info.fingerprint+'\nAfter approval, return and choose “Check sign-in & prepare YouTube test”.',info.url)}catch{showStatus('Pairing could not be confirmed. No diagnostic task created.')}}
async function checkPrepare(){try{const client=getClient();if(!client){showStatus('Pair Messenger once first.');return}await prepare(client)}catch{showStatus('Could not verify pairing.')}}
async function flush(){if(location.origin!==CHATGPT||document.hidden||flushing)return;const q=outbox.snapshot();if(!q.available||!q.count||q.retryLimit)return;let client;try{client=getClient()}catch{return}if(!client||client.snapshot().state!=='ready')return;flushing=true;try{lastDelivery=await outbox.visit({confirmed:true,send:async({id,body})=>{if(location.origin!==CHATGPT||document.hidden||client.snapshot().state!=='ready')return {state:'not_ready',id,receiptVerified:false};const state=await client.send(body,id);return {state,id,receiptVerified:state==='sent'||state==='already_sent'}}})}catch{lastDelivery='retained'}finally{flushing=false}}
GM_registerMenuCommand('Crystal Messenger · Pair & prepare YouTube test',pairPrepare);
GM_registerMenuCommand('Crystal Messenger · Check sign-in & prepare YouTube test',checkPrepare);
GM_registerMenuCommand('Crystal Messenger · Status / send queued',async()=>{await flush();const q=outbox.snapshot();showStatus('Next test: '+tasks.status()+'\nQueued reports: '+q.count+'\nDelivery: '+lastDelivery+'\nIf retained, reload ChatGPT for a bounded retry after pairing is ready.')});
GM_registerMenuCommand('Crystal Messenger · Cancel next test',()=>{tasks.cancel();showStatus('Next diagnostic consent cancelled. Any already queued authorized report is retained.')});
GM_registerMenuCommand('Crystal Messenger · Revoke device',async()=>{if(!window.confirm('Revoke this standalone Messenger device?'))return;tasks.cancel();try{const c=getClient();showStatus(c?await c.signout():'Not configured.')}catch{showStatus('Revocation could not be confirmed.')}});
function foreground(){if(!document.hidden)void flush()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',foreground,{once:true});else foreground();
document.addEventListener('visibilitychange',foreground);
})();
