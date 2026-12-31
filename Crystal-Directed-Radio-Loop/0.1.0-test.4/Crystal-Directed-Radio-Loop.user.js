// ==UserScript==
// @name Crystal Directed Radio Loop
// @namespace crystal.directed.radio.v2
// @version 0.1.0-test.4
// @description One private authorized five-step station, 20-second evidence-gated cooldown.
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @inject-into content
// @run-at document-idle
// @noframes
// ==/UserScript==
(function(){"use strict";
function createDirectedLoop({host,authority,ledger,now=()=>performance.now(),messages,onState=()=>{}}){
 if(!Array.isArray(messages)||messages.length!==5||messages[0]===messages[1]||messages[2]!==messages[3]||messages[3]!==messages[4]||messages.some(x=>typeof x!=="string"||!x.trim()))throw Error("Invalid five-step plan");
 const plan=Object.freeze(messages.slice());let phase="idle",lease=null,claim=null,seq=0,epoch=0,busy=false,completion=null,stableAt=0,cooldownUntil=0,preparedAt=0,submittedAt=0,reason="",lastNow=-Infinity,recheck=false,abort=null;const userIds=new Set(),assistantIds=new Set();
 function status(){return {phase,seq,remaining:5-seq,reason,cooldownUntil}}
 function show(){onState(status())}
 function halt(msg,kind="stopped"){abort?.abort();epoch++;phase=kind;reason=msg;show();return false}
 function clock(){const t=now();if(!Number.isFinite(t)||t<lastNow){halt("Clock uncertain");return null}lastNow=t;return t}
 function valid(t){return t!==null&&lease&&t<lease.expiresAt&&host.route()===lease.route&&host.visible()}
 function samePrior(){if(!seq)return true;const c=host.completion(plan[seq-1]);return !!c&&JSON.stringify([c.id,c.assistantId,c.fingerprint??""])===completion}
 function done(){return phase==="stopped"||phase==="paused"||phase==="complete"}
 async function arm(budget=5){if(phase!=="idle"||budget!==5)return false;const t=clock();if(t===null||!host.visible()||!host.preflight())return false;try{if(ledger.load())return halt("Prior run journal exists; replay refused")}catch{return halt("Journal unavailable")}abort=new AbortController();const id=++epoch;phase="arming";show();
 try{const a=await authority.arm(abort.signal);if(epoch!==id||phase!=="arming")return false;
 if(!a||typeof a.jobId!=="string"||!a.jobId||a.route!==host.route()||!Number.isFinite(a.expiresAt)||!host.visible()||!host.preflight()||clock()>=a.expiresAt)return halt("Arm refused");
 if(ledger.load())return halt("Prior run journal exists; replay refused");
 lease=Object.freeze({...a});phase="armed";show();return true}catch{return halt("Arm unverified")}}
 function start(){if(phase!=="armed"||!valid(clock())||!host.preflight())return false;phase="ready";show();return true}
 function pause(){return halt("Paused; no resumed pending actions","paused")}
 function stop(){return halt("Stopped; native in-flight response may finish")}
 async function tick(){if(busy||phase==="idle"||phase==="arming"||phase==="armed"||done())return;busy=true;let id=epoch;
 try{let t=clock();if(!valid(t))return halt("Lease, visibility, route or clock changed");
 if(phase==="cooldown"){if(host.generationResumed?.()){recheck=true;stableAt=0;cooldownUntil=t+20000;return}if(recheck){const c=host.completion(plan[seq-1]);if(!c)return;if(!samePrior())return halt("Prior response changed; receipt needs review");if(!stableAt){stableAt=t;return}if(t-stableAt<3000)return;recheck=false;cooldownUntil=t+20000;return}if(!samePrior())return halt("Prior response changed; receipt needs review");if(t<cooldownUntil)return;phase="ready"}
 if(phase==="ready"){
 if(seq>=5||!host.preflight()||!samePrior())return halt("No safe next action");
 const next=seq+1,p=plan[seq],a=await authority.claim(next,p,lease,abort.signal);
 if(epoch!==id||phase!=="ready")return;
 if(!valid(clock())||!a||a.jobId!==lease.jobId||a.seq!==next||typeof a.claimId!=="string"||!a.claimId)return halt("Claim uncertain");
 const j={jobId:lease.jobId,seq:next,claimId:a.claimId,route:lease.route};const old=ledger.load();
 if((next===1&&old)||(next>1&&(!old||old.jobId!==lease.jobId||old.seq!==next-1||old.verified!==true)))return halt("Journal conflict");
 if(ledger.save(j)!==true||JSON.stringify(ledger.load())!==JSON.stringify(j))return halt("Claim journal unverified");
 claim=a;if(!host.preflight()||!samePrior()||!host.prepare(p))return halt("Composer could not safely prepare");preparedAt=clock();phase="prepared";show();return
 }
 if(phase==="prepared"){
 if(t-preparedAt>5000)return halt("Native send control timed out");
 if(host.preparedReady&&!host.preparedReady(plan[seq])){if(host.preparedUnsafe?.(plan[seq]))return halt("Draft changed");return}
 const old=ledger.load();if(!old||old.claimId!==claim.claimId||old.seq!==seq+1)return halt("Claim journal changed");
 seq++;phase="response";submittedAt=t;completion=null;stableAt=0;show();
 if(host.send(plan[seq-1])!==true)return halt("Native submission uncertain; no retry");return
 }
 if(phase==="response"){
 if(t-submittedAt>900000)return halt("Native response timeout");
 const c=host.completion(plan[seq-1]);
 if(!c||!c.id||!c.assistantId||userIds.has(c.id)||assistantIds.has(c.assistantId)){completion=null;stableAt=0;return}
 const key=JSON.stringify([c.id,c.assistantId,c.fingerprint??""]);if(completion!==key){completion=key;stableAt=t;return}
 if(t-stableAt<3000)return;
 const r=await authority.verify(seq,claim,{id:c.id,assistantId:c.assistantId},abort.signal);
 if(epoch!==id||phase!=="response")return;
 const t2=clock();if(!valid(t2)||!r||r.verified!==true||r.jobId!==lease.jobId||r.seq!==seq||r.claimId!==claim.claimId)return halt("Receipt unverified; no continuation");
 const fresh=host.completion(plan[seq-1]);if(!fresh||JSON.stringify([fresh.id,fresh.assistantId,fresh.fingerprint??""])!==key)return halt("Completion changed during receipt verification");
 const old=ledger.load();if(!old||old.claimId!==claim.claimId||old.seq!==seq)return halt("Receipt journal conflict");
 const committed={...old,verified:true};if(ledger.save(committed)!==true||JSON.stringify(ledger.load())!==JSON.stringify(committed))return halt("Receipt journal unverified");
 userIds.add(c.id);assistantIds.add(c.assistantId);if(seq===5){phase="complete";show();return}
 cooldownUntil=t2+20000;phase="cooldown";show();return
 }
 }catch{return halt("Uncertain execution; no retry")}finally{busy=false}
 }return {arm,start,pause,stop,tick,status}
}
function createChatHost(d,w,competing=()=>false){
 const CID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
 function route(){const l=w.location;if(l.origin!=='https://chatgpt.com'||l.search||l.hash)return null;const m=/^\/c\/([^/]+)\/?$/.exec(l.pathname);return m&&CID.test(m[1])?m[1]:null}
 const norm=x=>String(x??'').replace(/[\u200B\uFEFF]/g,'').replace(/\r\n?/g,'\n').trim();
 const shown=n=>!!n?.getClientRects?.().length&&!n.closest?.('[aria-hidden="true"],[hidden]');
 const all=(r,s)=>[...r.querySelectorAll(s)];
 function editor(){const modern='[data-composer-markdown][contenteditable="true"][role="textbox"]',list=[...new Set([...all(d,'#prompt-textarea'),...all(d,modern)])].filter(e=>shown(e)&&!e.disabled&&(e.tagName==='TEXTAREA'||e.getAttribute('contenteditable')==='true'));if(list.length!==1)return null;const e=list[0],current=e.getAttribute('data-composer-markdown')!==null,scope=e.closest('form')||(!current&&(e.closest('[data-testid="composer"]')||e.closest('[data-type="unified-composer"]')));if(!scope||!scope.contains(e))return null;if(current){const body=e.closest('[data-composer-body]');if(!body||!scope.contains(body))return null}return {e,scope,current}}
 const read=e=>norm(e?.tagName==='TEXTAREA'?e.value:e?.innerText??e?.textContent);
 function attached(scope){return !scope||all(scope,'[data-testid*="attachment-preview"],[data-testid*="file-preview"],[data-testid="attachment"],button[aria-label^="Remove attachment" i],button[aria-label^="Remove file" i],button[aria-label^="Remove image" i],button[aria-label^="Cancel upload" i],[data-testid*="upload-progress"]').length>0||all(scope,'input[type="file"]').some(x=>x.files?.length>0)}
 function hostBlocked(){return competing()||all(d,'[role="alert"],[data-testid="rate-limit-message"]').some(x=>shown(x)&&/rate[- ]limit|usage limit|message limit|limit reached|too many requests|request denied|unable to send|sending failed|not allowed/i.test(x.textContent||''))}
 const streaming=()=>all(d,'button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="Stop response"],button[aria-label="Stop generating response"]').some(shown);
 const id=n=>{const x=n?.getAttribute('data-message-id');return typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x)?x:null};
 function legacyEvidence(nodes){if(nodes.length>1000)return {user:null,assistant:null,streaming:true};let ui=-1,ai=-1;for(let i=nodes.length-1;i>=0&&(ui<0||ai<0);i--){const r=nodes[i].getAttribute('data-message-author-role');if(ui<0&&r==='user')ui=i;if(ai<0&&r==='assistant')ai=i}
  const un=nodes[ui],an=nodes[ai],uid=id(un),aid=id(an);if((uid&&nodes.filter(n=>id(n)===uid).length!==1)||(aid&&nodes.filter(n=>id(n)===aid).length!==1))return {user:null,assistant:null,streaming:true};
  const ut=uid?read(un):'',at=aid?read(an):'',u=uid&&ut.length<=4096?{id:uid,text:ut}:null;
  const turn=an?.closest('article[data-testid^="conversation-turn-"],[data-testid^="conversation-turn-"]'),own=turn?all(turn,'[data-message-author-role="assistant"]'):[],busy=an?.getAttribute('aria-busy')==='true'||an?.getAttribute('data-is-streaming')==='true'||turn?.getAttribute?.('aria-busy')==='true'||turn?.getAttribute?.('data-is-streaming')==='true',copy=turn&&all(turn,'button[data-testid="copy-turn-action-button"],button[aria-label="Copy response"]').filter(x=>shown(x)&&!x.disabled&&x.getAttribute('aria-disabled')!=='true');
  return {user:u,assistant:aid&&at.length<=100000?{id:aid,text:at,afterUser:ui<ai?u?.id||null:null,complete:!busy&&own.length===1&&own[0]===an&&copy?.length===1}:null,streaming:busy}
 }
 // Current ordinary ChatGPT contract independently observed read-only.
 function modernEvidence(heads){if(heads.length>1000)return {user:null,assistant:null,streaming:true};let ui=-1,ai=-1;for(let i=heads.length-1;i>=0&&(ui<0||ai<0);i--){const role=heads[i].getAttribute('data-conversation-role');if(ui<0&&role==='user')ui=i;if(ai<0&&role==='assistant')ai=i}
  const un=heads[ui],an=heads[ai],ut=un?.closest('[data-turn-key]'),at=an?.closest('[data-turn-key]'),us=un?.closest('[data-talvt-turn-state]'),as=an?.closest('[data-talvt-turn-state]');
  const has=(el,k)=>el?.getAttribute(k)!==null&&el?.getAttribute(k)!==undefined,direct=(el,keys)=>{const found=[...(el?.children||[])].filter(n=>keys.every(k=>has(n,k)));return found.length===1?found[0]:null};
  const unique=(el,k)=>{const val=el?.getAttribute(k);return typeof val==='string'&&CID.test(val)&&all(d,'['+k+']').filter(n=>n.getAttribute(k)===val).length===1?val:null};
  const utId=unique(ut,'data-turn-key'),atId=ut===at?utId:unique(at,'data-turn-key');
  const box=direct(un?.parentElement,['data-chatgpt-search-message-ids','data-accepted-prompt-id']),ub=direct(box,['data-content-search-unit-key']),uid=unique(box,'data-accepted-prompt-id'),utext=ub?read(ub):'';
  const u=utId&&uid&&ub&&utext.length<=4096?{id:uid,text:utext}:null;
  const parent=an?.parentElement,ab=has(parent,'data-final-response')&&has(parent,'data-chatgpt-assistant-response')?direct(parent,['data-response-body']):null,transcript=an?.closest('[data-transcript-key][data-turn-response][data-local-conversation-final-assistant]'),aid=unique(transcript,'data-transcript-key'),atext=ab?read(ab):'';
  const same=!!u&&!!utId&&ut===at&&us===as&&ui<ai&&all(ut,'h4[data-conversation-role]').length===2;
  const busy=!!(us&&us.getAttribute('data-talvt-turn-state')!=='complete')||!!(as&&as.getAttribute('data-talvt-turn-state')!=='complete');
  const copy=at?all(at,'button[aria-label="Copy"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&!!b.closest('[data-markdown-copy]')&&b.closest('[data-talvt-turn-state]')===as&&b.closest('[data-turn-key]')===at):[];
  return {user:u,assistant:atId&&aid&&ab&&atext.length<=100000?{id:aid,text:atext,afterUser:same?u.id:null,complete:same&&!busy&&as?.getAttribute('data-talvt-turn-state')==='complete'&&copy.length===1}:null,streaming:busy}
 }
 function turnEvidence(){const modern=all(d,'h4[data-conversation-role]'),legacy=all(d,'[data-message-author-role="user"],[data-message-author-role="assistant"]');if(modern.length&&legacy.length)return {user:null,assistant:null,streaming:true};return modern.length?modernEvidence(modern):legacyEvidence(legacy)}
 function probe(){try{const x=editor(),t=turnEvidence(),g=streaming()||t.streaming;return {route:route(),visible:!d.hidden,exact:!!x,composer:x?.e||null,empty:!!x&&!read(x.e),draft:x?read(x.e):'',attachments:attached(x?.scope),generating:g,blocked:hostBlocked(),user:t.user,assistant:t.assistant?{...t.assistant,complete:t.assistant.complete===true&&!g}:null}}catch{return {route:null,visible:!d.hidden,exact:false,composer:null,empty:false,draft:'',attachments:true,generating:true,blocked:true,user:null,assistant:null}}}
 function usable(c,e){return c.route&&c.visible===true&&c.exact===true&&c.composer===e&&c.attachments===false&&c.generating===false&&c.blocked===false}
 function insert(e,p){const c=probe();if(!usable(c,e)||!c.empty||norm(p)!==p)return false;try{e.focus();if(e.tagName==='TEXTAREA'){const setter=Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement?.prototype??{},'value')?.set;if(!setter)return false;setter.call(e,p);e.dispatchEvent(new w.Event('input',{bubbles:true}))}else if(!d.execCommand('insertText',false,p))return false;return read(e)===p}catch{return false}}
 function sendControl(e,p){const c=probe(),x=editor();if(!usable(c,e)||c.draft!==p||!x||x.e!==e)return false;const buttons=all(x.scope,x.current?'button[data-composer-primary-action][aria-label="Send prompt"],button[data-composer-primary-action][aria-label="Send message"],button[data-composer-primary-action][aria-label="Send"]':'button[data-testid="send-button"],button[aria-label="Send prompt"],button[aria-label="Send message"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');return buttons.length===1?buttons[0]:null}
 function submit(e,p){const b=sendControl(e,p);if(!b)return false;try{b.click();return true}catch{return false}}
 return Object.freeze({route,probe,insert,submit,canSubmit:(e,p)=>!!sendControl(e,p)});
}
function createDirectedHost(d,w,competing=()=>false){
 const native=createChatHost(d,w,competing);let prepared=null,baseU=null,baseA=null;
 const get=()=>native.probe(),route=()=>native.route()?w.location.href:null;
 const safe=c=>!!c.route&&c.visible&&c.exact&&c.composer&&!c.attachments&&!c.generating&&!c.blocked&&d.hasFocus();
 const completed=c=>c.user?.id&&c.assistant?.id&&c.assistant.complete===true&&c.assistant.afterUser===c.user.id;
 function preflight(){const c=get();return !!(safe(c)&&c.empty&&completed(c)&&d.hasFocus())}
 function prepare(p){const c=get();if(!preflight()||!c.composer)return false;baseU=c.user.id;baseA=c.assistant.id;prepared=c.composer;return native.insert(prepared,p)}
 function preparedUnsafe(p){const c=get();return !safe(c)||c.composer!==prepared||c.user?.id!==baseU||c.assistant?.id!==baseA||(c.draft!==p&&c.draft!=="")}
 function preparedReady(p){const c=get();return safe(c)&&c.composer===prepared&&c.user?.id===baseU&&c.assistant?.id===baseA&&c.draft===p&&native.canSubmit(prepared,p)}
 function send(p){if(!preparedReady(p))return false;return native.submit(prepared,p)}
 function completion(p){const c=get();if(!safe(c)||!c.empty||!completed(c)||c.user.id===baseU||c.assistant.id===baseA||c.user.text!==p)return null;return {id:c.user.id,assistantId:c.assistant.id,fingerprint:c.assistant.text}}
 return {route,visible:()=>!d.hidden,preflight,prepare,preparedUnsafe,preparedReady,send,completion,generationResumed:()=>{const c=get();return c.generating||!completed(c)}}
}
function mountDirectedWidget({d=document,w=window,authority,ledger,messages,now=()=>performance.now()}){
 const ID="crystal-directed-loop-experiment";if(w.location.origin!=="https://chatgpt.com"||!d.body||d.getElementById(ID))return null;
 const competing=()=>!!d.getElementById("crystal-two-door-beta")||!!d.getElementById("crystal-integrated-scratch")||!!d.getElementById("crystal-committee-home-scratch")||!!d.getElementById("crystal-remote-loop");
 const host=d.createElement("div");host.id=ID;host.style.cssText="position:fixed;right:12px;bottom:80px;z-index:2147483647";const root=host.attachShadow({mode:"open"});d.body.append(host);
 root.innerHTML='<style>[hidden]{display:none!important}:host{font:14px system-ui;color:#eef4ef}button{font:inherit;border:1px solid #798c85;background:#233b35;color:#eef4ef;padding:9px;border-radius:6px;min-height:40px}button:disabled{opacity:.5}section{padding:12px;border:1px solid #798c85;border-radius:8px;background:#172b25;max-width:280px}p{margin:8px 0}</style><button id="chip" type="button" aria-expanded="false">Directed Loop</button><section id="panel" hidden><strong>Crystal directed test</strong><p>20s cooldown · one authorized experiment</p><p id="status" role="status">Not armed</p><p><button id="five" type="button" aria-pressed="true">5</button> <button id="ten" type="button" aria-pressed="false">10</button></p><p><button id="arm" type="button">Arm</button> <button id="start" type="button">Start</button> <button id="pause" type="button">Pause</button> <button id="stop" type="button">Stop</button></p></section>';
 const $=id=>root.getElementById(id);let budget=5,handle=null,ctrl,selected=false;
 function setBudget(b){budget=b;$("five").setAttribute("aria-pressed",String(b===5));$("ten").setAttribute("aria-pressed",String(b===10));render(ctrl.status())}
 function render(s){const active=["ready","prepared","response","cooldown"].includes(s.phase),idle=s.phase==="idle";
 $("status").textContent=(!authority?"Transport not connected. No sends enabled.":competing()?"Another Crystal loop is present. Disable it before arming.":budget===10&&idle?"This experiment authorizes 5 only. Choose 5 to arm.":s.phase+" · "+s.seq+"/5"+(s.reason?" · "+s.reason:"")+(s.phase==="cooldown"?" · "+Math.max(0,Math.ceil((s.cooldownUntil-now())/1000))+"s":""));
 $("five").disabled=$("ten").disabled=!idle;$("arm").disabled=!idle||!authority||budget!==5||competing();$("start").disabled=s.phase!=="armed";$("pause").disabled=!active&&s.phase!=="arming";$("stop").disabled=idle||["stopped","complete","paused"].includes(s.phase);
 if(!active&&handle!==null){w.clearTimeout(handle);handle=null}
 }
 const nope={arm:async()=>null,claim:async()=>null,verify:async()=>null};
 ctrl=createDirectedLoop({host:createDirectedHost(d,w,competing),authority:authority||nope,ledger,messages,now,onState:render});
 function schedule(){if(handle!==null)return;const active=["ready","prepared","response","cooldown"].includes(ctrl.status().phase);if(!active)return;handle=w.setTimeout(async()=>{handle=null;await ctrl.tick();render(ctrl.status());schedule()},250)}
 $("chip").onclick=e=>{if(!e.isTrusted)return;const p=$("panel");p.hidden=!p.hidden;$("chip").setAttribute("aria-expanded",String(!p.hidden))};
 $("five").onclick=e=>{if(e.isTrusted)setBudget(5)};$("ten").onclick=e=>{if(e.isTrusted)setBudget(10)};
 $("arm").onclick=async e=>{if(e.isTrusted&&authority&&!competing()){await ctrl.arm(budget);render(ctrl.status())}};
 $("start").onclick=e=>{if(e.isTrusted&&ctrl.start())schedule()};$("pause").onclick=e=>{if(e.isTrusted)ctrl.pause()};$("stop").onclick=e=>{if(e.isTrusted)ctrl.stop()};
 d.addEventListener("visibilitychange",()=>{if(d.hidden&&!["idle","complete","stopped","paused"].includes(ctrl.status().phase))ctrl.stop()});w.addEventListener("pagehide",()=>ctrl.stop());
 render(ctrl.status());return ctrl
}

// Generic client; owner-specific endpoint and plan data are never embedded.
const RUUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,RCHAT=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/,RSHA=/^[a-f0-9]{40}$/,SECRET=/^d1\.[a-f0-9]{64}$/;
const routeKeys=['stationId','leaseId','chatId','seq'];
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const pathOK=p=>typeof p==='string'&&p.length<=250&&/^[A-Za-z0-9._/-]+\.md$/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
function parseRadioOrigin(raw){if(typeof raw!=='string'||raw.length>160||raw!==raw.trim())return null;try{const u=new URL(raw);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev$/.test(u.hostname)?u.origin:null}catch{return null}}
function savedRoute(raw){try{const u=new URL(raw),m=/^\/c\/([^/]+)\/?$/.exec(u.pathname);return u.origin==='https://chatgpt.com'&&!u.search&&!u.hash&&m&&RCHAT.test(m[1])?{href:u.href,chatId:m[1]}:null}catch{return null}}
function validRegistration(r,route,wall=Date.now()){return exact(r,['stationId','leaseId','chatId','maxSteps','expiresAt'])&&RUUID.test(r.stationId||'')&&RUUID.test(r.leaseId||'')&&r.chatId===route.chatId&&r.maxSteps===5&&Number.isSafeInteger(r.expiresAt)&&r.expiresAt>wall&&r.expiresAt<=wall+1800000}
function validManifest(m,reg,wall=Date.now()){return exact(m,['stationId','leaseId','chatId','maxSteps','expiresAt','jobId','deskPath','messages','receiptPaths'])&&Object.entries(reg).every(([k,v])=>m[k]===v)&&m.expiresAt>wall&&RUUID.test(m.jobId||'')&&pathOK(m.deskPath)&&Array.isArray(m.messages)&&m.messages.length===5&&m.messages.every(p=>typeof p==='string'&&p===p.trim()&&p.length>0&&p.length<=4000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(p))&&m.messages[0]!==m.messages[1]&&m.messages[2]===m.messages[3]&&m.messages[3]===m.messages[4]&&Array.isArray(m.receiptPaths)&&m.receiptPaths.length===5&&new Set(m.receiptPaths).size===5&&m.receiptPaths.every((p,i)=>pathOK(p)&&p.endsWith('/'+String(i+1).padStart(2,'0')+'.md')&&p.slice(0,p.lastIndexOf('/'))===m.receiptPaths[0].slice(0,m.receiptPaths[0].lastIndexOf('/')))}
function createRadioTransport({origin,secret,fetcher=fetch}){
 const target=parseRadioOrigin(origin);if(!target||!SECRET.test(secret||''))throw Error('Invalid radio configuration');
 const routes=new Set(['status','revoke','register','manifest','poll','claim','finish','witness','stop']),encoder=new TextEncoder();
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
const radioWait=(ms,signal)=>new Promise((resolve,reject)=>{if(signal?.aborted)return reject(Error('Canceled'));const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve()},ms),abort=()=>{clearTimeout(timer);reject(Error('Canceled'))};signal?.addEventListener('abort',abort,{once:true})});
function createPrivateAuthority({registration,manifest,route,transport,now=()=>performance.now(),wall=Date.now,visible=()=>!document.hidden,locationHref=()=>location.href,uuid=()=>crypto.randomUUID(),onStop=()=>{}}){
 const keys={stationId:registration.stationId,leaseId:registration.leaseId,chatId:registration.chatId};let previous=null,stopping=false;
 const alive=signal=>!signal?.aborted&&visible()&&locationHref()===route&&wall()<registration.expiresAt;
 const verifiedManifest=x=>validManifest(x,registration,wall())&&JSON.stringify(x)===JSON.stringify(manifest);
 async function call(a,b,signal){if(!alive(signal))throw Error('Lease inactive');const x=await transport(a,b,signal);if(!alive(signal))throw Error('Lease inactive');return x}
 async function stop(){if(stopping)return;stopping=true;try{const x=await transport('stop',keys);onStop(x.state==='stopped'?'Stopped locally and on radio.':'Stopped locally; radio stop unverified.')}catch{onStop('Stopped locally; radio stop unverified. Lease expires automatically.')}}
 return Object.freeze({
  async arm(signal){signal?.addEventListener('abort',()=>void stop(),{once:true});const r=await call('manifest',keys,signal);if(r.state!=='manifest'||!verifiedManifest(r.manifest))return null;return {jobId:manifest.jobId,route,expiresAt:now()+Math.max(0,registration.expiresAt-wall())}},
  async claim(seq,prompt,lease,signal){
   if(lease.jobId!==manifest.jobId||lease.route!==route||manifest.messages[seq-1]!==prompt||seq<1||seq>5)return null;
   const deadline=now()+20000;
   while(alive(signal)&&now()<deadline){
    const p=await call('poll',{...keys,seq},signal);
    if(p.state==='waiting'){await radioWait(1000,signal);continue}
    const c=p.command;
    if(p.state!=='queued'||!exact(c,[...routeKeys,'jobId','commandId','deskPath','prompt','expiresAt','previousReceiptId','verifiedCheckpointBlob'])||Object.entries(keys).some(([k,v])=>c[k]!==v)||c.seq!==seq||c.jobId!==manifest.jobId||c.deskPath!==manifest.deskPath||c.prompt!==prompt||!RUUID.test(c.commandId||'')||!Number.isSafeInteger(c.expiresAt)||c.expiresAt<=wall()||c.expiresAt>registration.expiresAt||c.previousReceiptId!==(previous?.receiptId??null)||c.verifiedCheckpointBlob!==(previous?.witness??null))return null;
    const claimId=uuid(),ack=await call('claim',{...keys,seq,commandId:c.commandId,claimId},signal);
    if(ack.state!=='claimed')return null;return {jobId:manifest.jobId,seq,claimId,commandId:c.commandId}
   }return null
  },
  async verify(seq,claim,refs,signal){
   if(claim.jobId!==manifest.jobId||claim.seq!==seq||!RCHAT.test(refs.id||'')||!RCHAT.test(refs.assistantId||''))return null;
   const receiptId=uuid(),receipt={...keys,seq,commandId:claim.commandId,claimId:claim.claimId,receiptId,status:'completed',checkpointPath:manifest.receiptPaths[seq-1],summary:'Verified native turn '+refs.id+' assistant '+refs.assistantId};
   const recorded=await call('finish',receipt,signal);if(!['recorded','already-recorded'].includes(recorded.state))return null;
   const deadline=now()+120000;
   while(alive(signal)&&now()<deadline){
    const proof=await call('witness',{...keys,seq,commandId:claim.commandId,claimId:claim.claimId,receiptId},signal);
    if(proof.state==='waiting'){await radioWait(2000,signal);continue}
    if(proof.state!=='verified'||proof.jobId!==manifest.jobId||proof.seq!==seq||proof.claimId!==claim.claimId||proof.receiptId!==receiptId||!RSHA.test(proof.witness||''))return null;
    previous={receiptId,witness:proof.witness};return {verified:true,jobId:manifest.jobId,seq,claimId:claim.claimId}
   }return null
  },stop
 })
}
function mountRadioSetup(){
 if(document.getElementById('crystal-radio-setup')||!savedRoute(location.href)||!document.body)return;
 const configKey='private.crystal.radio.v2.device',leaseKey='private.crystal.radio.v2.station',journalKey='private.crystal.radio.v2.journal';
 const host=document.createElement('div');host.id='crystal-radio-setup';host.style.cssText='position:fixed;left:12px;bottom:12px;z-index:2147483647';const root=host.attachShadow({mode:'open'});document.body.append(host);
 root.innerHTML='<style>[hidden]{display:none!important}:host{color:#eee;font:14px system-ui}button,a{font:inherit;color:#eee;background:#233b35;border:1px solid #798c85;padding:8px;border-radius:6px}section{max-width:284px;padding:12px;border:1px solid #798c85;background:#172b25;border-radius:8px;overflow-wrap:anywhere}p{margin:8px 0}</style><button id=chip type=button>Radio setup</button><section id=panel hidden><p id=status role=status>Private five-step radio. No automatic setup.</p><button id=connect type=button>Connect / prepare</button><p id=fingerprint></p><a id=pair hidden target=_blank rel="noopener noreferrer">Approve device securely</a><p><button id=cancel type=button>Cancel setup</button> <button id=revoke type=button>Revoke radio</button></p></section>';
 const $=id=>root.getElementById(id),say=s=>$('status').textContent=s,load=()=>GM_getValue(configKey,null),save=r=>{GM_setValue(configKey,r);if(JSON.stringify(GM_getValue(configKey,null))!==JSON.stringify(r))throw Error('Device storage unverified')};
 let task=null,ctrl=null,authority=null;
 const route=()=>savedRoute(location.href),readyRecord=r=>r&&parseRadioOrigin(r.origin)===r.origin&&SECRET.test(r.secret||'');
 const pairLink=async r=>{const fp=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(r.secret))),x=>x.toString(16).padStart(2,'0')).join('');$('fingerprint').textContent=fp;$('pair').href=r.origin+'/radio/v2/pair#pair='+fp;$('pair').hidden=false};
 async function exclusive(fn){if(!navigator.locks?.request)throw Error('Browser cannot safely coordinate radio setup');return navigator.locks.request('private-crystal-radio-v2-setup',{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock)throw Error('Another radio setup is active');return fn()})}
 async function prepare(signal){
  const current=route();if(!current||document.hidden||!document.hasFocus())throw Error('Open an idle saved chat');
  let r=load();
  if(!r){const raw=window.prompt('Enter your own trusted private Radio Worker HTTPS address (not a password).','');if(raw===null)return;const origin=parseRadioOrigin(raw);if(!origin)throw Error('Invalid Radio address');if(!window.confirm('Use this trusted private Radio endpoint? '+origin))return;
   r={origin,secret:'d1.'+Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')};save(r);await pairLink(r);say('Approve this fingerprint at your private portal. Return and press Connect / prepare once.');return
  }
  if(!readyRecord(r))throw Error('Stored configuration invalid');
  const transport=createRadioTransport(r);let status;try{status=await transport('status',{},signal)}catch{await pairLink(r);say('Pairing not verified or endpoint unavailable. Use the secure approval link, then retry once.');return}
  if(status.state!=='ready')throw Error('Pairing not verified');$('pair').hidden=true;$('fingerprint').textContent='';
  let reg=GM_getValue(leaseKey,null);
  if(reg&&!validRegistration(reg,current)){say('Prior station is different or expired. Revoke/reset before a new job.');return}
  if(!reg){if(!window.confirm('Authorize exactly one five-step directed job in this saved chat? The private coordinator supplies the five prompts and verifies receipts. Nothing sends until you Arm and Start.'))return;reg={stationId:crypto.randomUUID(),leaseId:crypto.randomUUID(),chatId:current.chatId,maxSteps:5,expiresAt:Date.now()+1800000};GM_setValue(leaseKey,reg);if(JSON.stringify(GM_getValue(leaseKey,null))!==JSON.stringify(reg))throw Error('Station storage unverified')}
  const registered=await transport('register',reg,signal);if(!['registered','already-registered'].includes(registered.state))throw Error('Station unverified');
  const keys={stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId};say('Station '+reg.stationId.slice(0,8)+' registered. Waiting for your private five-step plan.');
  const end=performance.now()+60000;
  while(!signal.aborted&&!document.hidden&&location.href===current.href&&performance.now()<end){
   const result=await transport('manifest',keys,signal);
   if(result.state==='waiting'){await radioWait(2000,signal);continue}
   if(result.state!=='manifest'||!validManifest(result.manifest,reg))throw Error('Plan unverified');
   const manifest=result.manifest;authority=createPrivateAuthority({registration:reg,manifest,route:current.href,transport,onStop:say});
   const ledger={load:()=>GM_getValue(journalKey,null),save:v=>{GM_setValue(journalKey,v);return true}};
   ctrl=mountDirectedWidget({authority,ledger,messages:manifest.messages});if(!ctrl)throw Error('Another directed widget is already present');$('panel').hidden=true;say('Private plan ready: five steps, first two distinct then three continuations. Use Directed Loop → Arm → Start.');return
  }say('Plan not received within the bounded window. No sends. Press Connect / prepare to check again when your coordinator is ready.')
 }
 $('chip').onclick=e=>{if(e.isTrusted)$('panel').hidden=!$('panel').hidden};
 $('connect').onclick=e=>{if(!e.isTrusted||task||ctrl)return;task=new AbortController();$('connect').disabled=true;void exclusive(()=>prepare(task.signal)).catch(()=>say('Radio setup unverified. No sends enabled.')).finally(()=>{task=null;$('connect').disabled=!!ctrl})};
 $('cancel').onclick=e=>{if(e.isTrusted){task?.abort();ctrl?.stop();say('Stopped locally. No further automatic sends.')}};
 $('revoke').onclick=async e=>{if(!e.isTrusted||!window.confirm('Revoke this Radio-only device?'))return;task?.abort();ctrl?.stop();const r=load();if(!readyRecord(r))return;try{const x=await createRadioTransport(r)('revoke',{});if(x.state!=='revoked')throw Error();GM_setValue(configKey,null);GM_setValue(leaseKey,null);say('Revoked. Prior journal retained to prevent replay. Reload to pair again.')}catch{say('Stopped locally; server revocation unverified. Approve a revoke from your trusted portal.')}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)task?.abort()});window.addEventListener('pagehide',()=>task?.abort());
}
if(typeof module==='object'&&module.exports){module.exports={parseRadioOrigin,savedRoute,validRegistration,validManifest,createRadioTransport,createPrivateAuthority,createDirectedLoop,mountDirectedWidget};return}
if(location.origin==='https://chatgpt.com'&&document.body)mountRadioSetup();
})();
