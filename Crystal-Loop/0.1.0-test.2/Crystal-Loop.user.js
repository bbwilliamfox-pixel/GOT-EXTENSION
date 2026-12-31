// ==UserScript==
// @name Crystal Loop
// @namespace crystal.remote-loop.standalone
// @version 0.1.0-test.2
// @description Separate, explicitly armed private mailbox loop; no Crystal Light features.
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @inject-into content
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{'use strict';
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
 let record=storage.get(DEVICE_KEY),busy=false,messages=[],lastSentId=null;const states=['pending','ready','denied'];
 function validRecord(r){return r&&r.origin===target&&typeof r.secret==='string'&&SECRET.test(r.secret)&&states.includes(r.state)&&(r.pending===null||(r.pending&&ID.test(r.pending.id)&&HEX.test(r.pending.hash)));}
 // A mismatched or corrupted record must not leak a device secret to a new origin.
 if(record!==null&&!validRecord(record))throw Error('Existing device does not match mailbox address');
 function persist(next){const existing=storage.get(DEVICE_KEY);if(JSON.stringify(existing)!==JSON.stringify(record)){record=validRecord(existing)?existing:null;messages=[];throw Error('Device changed in another tab');}storage.set(DEVICE_KEY,next);const x=storage.get(DEVICE_KEY);if(JSON.stringify(x)!==JSON.stringify(next))throw Error('Could not verify local storage');record=next;}
 const snapshot=()=>({state:record?.state||'unpaired',busy,pending:!!record?.pending,lastSentId,messages:messages.map(m=>({...m}))});
 async function pair(){if(busy)throw Error('Busy');if(!record){persist({origin:target,secret:'d1.'+hex(crypto.getRandomValues(new Uint8Array(32))),state:'pending',pending:null});}const fingerprint=await digest(record.secret);return {fingerprint,url:target+'#pair='+fingerprint};}
 async function responseJson(r){if(!r.body||Number(r.headers.get('content-length'))>262144)throw Error('Invalid response');const reader=r.body.getReader();let bytes=0;const chunks=[];try{while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>262144){await reader.cancel();throw Error('Response too large')}chunks.push(x.value)}}finally{reader.releaseLock()}const a=new Uint8Array(bytes);let pos=0;for(const c of chunks){a.set(c,pos);pos+=c.byteLength}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(a));}
 async function request(action,body){if(!record)throw Error('No device');const routes={status:'GET',send:'POST',inbox:'GET',revoke:'POST'};if(!Object.hasOwn(routes,action))throw Error('Invalid route');const method=routes[action],url=target+'device-mail/v1/'+action;const r=await fetcher(url,{method,headers:{Authorization:'Bearer '+record.secret,'X-Crystal-Client':'widget-v1',...(method==='POST'?{'Content-Type':'application/json'}:{})},body:method==='POST'?JSON.stringify(body):undefined,mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(r.redirected||(r.url&&r.url!==url))throw Error('Unexpected redirect');return {status:r.status,data:await responseJson(r)};}
 function denied(){persist({...record,state:'denied'});messages=[];return 'denied';}
 async function run(fn,fallback='unavailable'){if(busy)return 'busy';busy=true;try{return await fn()}catch{return fallback}finally{busy=false}}
 async function check(){if(!record)return 'not_paired';return run(async()=>{const r=await request('status');if(r.status===401||r.status===403)return denied();if(r.status!==200||r.data.state!=='ready')return 'unavailable';persist({...record,state:'ready'});return 'ready'});}
 async function messageHash(body){const key=await crypto.subtle.importKey('raw',encoder.encode(record.secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,encoder.encode('crystal-draft-v1|'+body)))}
 async function send(body){if(record?.state!=='ready')return 'not_ready';if(!validBody(body))return 'invalid_draft';return run(async()=>{const hash=await messageHash(body);if(record.pending&&record.pending.hash!==hash)return 'pending_conflict';if(!record.pending)persist({...record,pending:{id:crypto.randomUUID(),hash}});const id=record.pending.id,r=await request('send',{id,body});if(r.status===401||r.status===403)return denied();if(r.status===409)return 'conflict';const x=r.data.receipt;if(((r.status===201&&r.data.state==='sent')||(r.status===200&&r.data.state==='already_sent'))&&x?.id===id&&SHA.test(x.blob)&&(x.commit===null||SHA.test(x.commit))){persist({...record,pending:null});lastSentId=id;return r.data.state;}return 'uncertain';},'uncertain')}
 async function receive(){if(record?.state!=='ready')return 'not_ready';return run(async()=>{const r=await request('inbox');if(r.status===401||r.status===403)return denied();const m=r.data.messages;if(r.status!==200||r.data.state!=='received'||!Array.isArray(m)||m.length>20||new Set(m.map(x=>x?.id)).size!==m.length||m.some(x=>!ID.test(x?.id)||!ID.test(x.replyTo)||!validBody(x.body)||!goodDate(x.createdAt)||!SHA.test(x.blob)))return 'unavailable';messages=m.map(x=>({id:x.id,replyTo:x.replyTo,body:x.body,createdAt:x.createdAt,blob:x.blob}));return 'received'})}
 async function signout(){if(!record)return 'not_paired';return run(async()=>{const r=await request('revoke',{});if(r.status===401||r.status===403)return denied();if(r.status!==200||r.data.state!=='revoked')return 'uncertain';persist(null);messages=[];return 'revoked'},'uncertain')}
 function forget(){if(busy)throw Error('Busy');persist(null);messages=[];}
 return Object.freeze({snapshot,pair,check,send,receive,signout,forget});
}

return {parseRememberedOrigin,createRememberedMailbox};})();

function createRemoteLoopController({now=Date.now,chatPath}={}){
 const UID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 const CID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
 const MAX_AGE=15*60*1000;
 const pathId=path=>{if(typeof path!=='string')return null;const m=/^\/c\/([^/]+)\/?$/.exec(path);return m&&CID.test(m[1])?m[1]:null};
 const exactKeys=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|');
 const deskOK=p=>typeof p==='string'&&p.length<=250&&/^(?:research\/|research-desks\/)[A-Za-z0-9._/-]+\.md$/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
 const textOK=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=1400&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
 let a=null;
 function disarm(){a=null}
 function live(){if(!a)return false;const t=now();if(!Number.isSafeInteger(t)||t<a.startedAt||t>=a.expiresAt||pathId(chatPath())!==a.chatId){disarm();return false}return true}
 function arm({nonce,maxIterations,expiresAt}={}){disarm();const t=now(),cid=pathId(chatPath());if(!cid||!UID.test(nonce||'')||!Number.isInteger(maxIterations)||maxIterations<1||maxIterations>10||!Number.isSafeInteger(expiresAt)||expiresAt<=t||expiresAt>t+MAX_AGE)return {ok:false};a={chatId:cid,nonce,maxIterations,expiresAt,startedAt:t,receipt:null};return{ok:true,registration:{kind:'crystal.loop.registration.v1',chatId:cid,tabNonce:nonce,maxIterations,expiresAt}}}
 function register(id){if(!live()||a.receipt!==null||!UID.test(id||''))return false;a.receipt=id;return true}
 function parse(m){if(!m||m.replyTo!==a.receipt||typeof m.body!=='string'||m.body.length>4096)return null;let j;try{j=JSON.parse(m.body)}catch{return null}if(!exactKeys(j,['kind','jobId','chatId','tabNonce','deskPath','objective','iterations','expiresAt'])||j.kind!=='crystal.loop.assignment.v1'||!UID.test(j.jobId||'')||m.id!==j.jobId||j.chatId!==a.chatId||j.tabNonce!==a.nonce||!deskOK(j.deskPath)||!textOK(j.objective)||!Number.isInteger(j.iterations)||j.iterations<1||j.iterations>a.maxIterations||!Number.isSafeInteger(j.expiresAt)||j.expiresAt<=now()||j.expiresAt>a.expiresAt)return null;return j}
 function prompt(j){return 'Crystal desk assignment '+j.jobId+'.\nOpen the current START-HERE.md in bbwilliamfox-pixel/Crystal. Then open the exact assigned desk: '+j.deskPath+'. Read its latest checkpoint, verified evidence and current founder corrections.\nObjective: '+j.objective+'\nExecute only one bounded iteration per message; if this same assignment appears again, resume from the checkpoint rather than restarting. Stay within the assigned desk and preserve exact sources and test evidence in authorized locations. Do not change unrelated projects. State the result, blockers, and next valuable step. When the objective is complete or genuinely blocked, end with CRYSTAL_LOOP_COMPLETE or CRYSTAL_LOOP_BLOCKED on its own line. Maximum continuation attempts: '+j.iterations+'.'}
 function dispatch(messages,ctx,start){if(!a)return'not-armed';if(pathId(chatPath())!==a.chatId||pathId(ctx?.path)!==a.chatId){disarm();return'route-changed'}if(!live()||!a.receipt)return'not-armed';if(!Array.isArray(messages)||messages.length>20)return'no-assignment';const found=messages.map(parse).filter(Boolean);if(!found.length)return'no-assignment';if(found.length!==1){disarm();return'ambiguous'}if(ctx.ready!==true||ctx.empty!==true||ctx.attachments!==false||ctx.active!==false||ctx.generating!==false||ctx.blocked!==false)return'not-ready';const j=found[0];disarm();try{return start({jobId:j.jobId,chatId:j.chatId,deskPath:j.deskPath,iterations:j.iterations,expiresAt:j.expiresAt,prompt:prompt(j)})===true?'started':'start-unconfirmed'}catch{return'start-unconfirmed'}}
 return Object.freeze({arm,register,dispatch,disarm,status:()=>live()?(a.receipt?'armed':'registering'):'disarmed'});
}
function createRemoteBridge({controller,makeClient,exclusive,uuid,clock=Date.now,ctx,start,status,setTimer,clearTimer,hidden,listen,unlisten}){
 let timer=0,generation=0,busy=false,listening=false;
 const clear=()=>{if(timer)clearTimer(timer);timer=0};
 const cleanup=()=>{clear();if(listening){unlisten(onVisible);listening=false}};
 function disarm(reason='Not armed.'){generation++;busy=false;controller.disarm();cleanup();status(reason)}
 const ready=c=>c?.ready===true&&c.empty===true&&c.attachments===false&&c.active===false&&c.generating===false&&c.blocked===false;
 function lease(){return controller.status()==='armed'}
 function queue(){clear();if(!lease())return disarm('Remote lease expired or chat changed.');if(hidden())return;timer=setTimer(()=>{timer=0;void poll()},60000)}
 async function poll(){if(busy)return;if(!lease())return disarm('Remote lease expired or chat changed.');if(hidden())return clear();busy=true;const g=generation;
  try{const r=await exclusive(async()=>{if(g!==generation||hidden()||!lease())return null;const client=makeClient();if(!client||client.snapshot().state!=='ready')return {failure:'Mailbox not paired or revoked.'};const result=await client.receive();return {result,messages:result==='received'?client.snapshot().messages:[]}});if(g!==generation)return;if(hidden())return;if(!lease())return disarm('Remote lease expired or chat changed.');if(!r.ok){status(r.reason||'Mailbox in use by another tab. Waiting.');return}if(!r.value)return;if(r.value.failure)return disarm(r.value.failure);if(['denied','not_ready'].includes(r.value.result))return disarm('Mailbox access unavailable.');if(r.value.result==='received'){const s=controller.dispatch(r.value.messages,ctx(),start);if(['started','start-unconfirmed','route-changed','ambiguous','not-armed'].includes(s)){disarm(s==='started'?'Remote loop started.':s==='start-unconfirmed'?'Start not confirmed; inspect chat. No retry.':'Remote assignment stopped: '+s);return}status(s==='not-ready'?'Assignment waiting: chat must have a verified idle composer.':'Armed for Dot; no assignment yet.')}}catch{if(g===generation)status('Mailbox check unavailable; waiting.')}finally{if(g===generation){busy=false;queue()}}}
 function onVisible(){if(hidden()){clear();return}if(!lease())return disarm('Remote lease expired or chat changed.');clear();void poll()}
 function routeChanged(){if(controller.status()==='disarmed'&&(busy||listening||timer))disarm('Saved chat changed. Remote assignment disarmed.')}
 async function arm(maxIterations=1){if(busy||controller.status()!=='disarmed')return false;if(hidden()||!ready(ctx())){status('Open an exact saved chat with a verified idle, empty composer.');return false}const g=++generation;busy=true;
  try{const result=controller.arm({nonce:uuid(),maxIterations,expiresAt:clock()+15*60*1000});if(!result.ok){disarm('Open a saved ChatGPT conversation first.');return false}status('Registering this exact chat…');
   const r=await exclusive(async()=>{if(g!==generation||hidden()||controller.status()!=='registering'||!ready(ctx()))return null;const client=makeClient();if(!client||client.snapshot().state!=='ready')return {failure:'Pair your existing mailbox first.'};const sent=await client.send(JSON.stringify(result.registration));return {sent,id:client.snapshot().lastSentId}});
   if(g!==generation)return false;if(!r.ok){disarm(r.reason||'Mailbox lock unavailable. No registration attempted.');return false}if(!r.value||r.value.failure){disarm(r.value?.failure||'Chat changed before registration. No automatic start.');return false}if(!['sent','already_sent'].includes(r.value.sent)||!controller.register(r.value.id)){disarm('Registration not confirmed. Inspect secure mailbox; no new registration retry.');return false}listen(onVisible);listening=true;status('Armed for Dot for 15 min (up to '+maxIterations+' iterations).');return true
  }catch{if(g===generation)disarm('Registration unavailable; no automatic start.');return false}finally{if(g===generation){busy=false;if(lease())queue()}}}
 return Object.freeze({arm,disarm,poll,routeChanged,state:()=>controller.status(),busy:()=>busy});
}
// Standalone bounded remote execution. No document access or storage in this controller.
function createSafeLoop({clock=Date.now,probe,insert,submit,setTimer,clearTimer,status=()=>{}}){
 let job=null,timer=0,phase='idle',remaining=0,composer=null,baseU=null,baseA=null,submittedUser=null,quietSince=0,quietKey='',preparedAt=0,sentAt=0,startedAt=0,lastClock=0,knownUsers=new Set(),knownAssistants=new Set(),expected=null,pageVisible=true;
 const emit=msg=>status(msg);
 const cancel=()=>{if(timer)clearTimer(timer);timer=0};
 function stop(msg='Stopped. Current response may finish.'){cancel();job=null;phase='idle';remaining=0;composer=baseU=baseA=submittedUser=expected=null;quietSince=0;quietKey='';knownUsers.clear();knownAssistants.clear();emit(msg)}
 function current(){try{return probe()}catch{return null}}
 const valid=(c,j)=>!!c&&c.route===j.chatId&&c.exact===true&&c.composer&&c.visible===true&&c.attachments===false&&c.blocked===false;
 const completed=c=>!!c?.user?.id&&typeof c.user.text==='string'&&!!c.assistant?.id&&c.assistant.afterUser===c.user.id&&c.assistant.complete===true&&c.generating===false;
 const timely=t=>Number.isSafeInteger(t)&&t>=lastClock&&t>=startedAt&&t<job?.expiresAt;
 function schedule(ms=1000){cancel();if(!job)return;if(!pageVisible)return;timer=setTimer(tick,ms)}
 function ready(c,t){if(!valid(c,job)||!c.empty||!completed(c))return stop('Chat no longer has an idle, empty, verified composer. Nothing sent.');
  if(expected&&(c.user.id!==expected.u||c.assistant.id!==expected.a))return stop('Conversation advanced outside this loop. Nothing sent.');
  if(remaining<=0)return stop('Iteration budget exhausted.');baseU=c.user.id;baseA=c.assistant.id;knownUsers.add(baseU);knownAssistants.add(baseA);composer=c.composer;
  preparedAt=t;phase='prepared';try{if(insert(composer,job.prompt)!==true)return stop('Could not verify insertion. Inspect the existing draft. Nothing sent.')}catch{return stop('Could not verify insertion. Inspect the existing draft. Nothing sent.')}emit('Prompt prepared. Checking the exact composer before sending.');schedule(1000)}
 function tick(){timer=0;if(!job)return;const t=clock();if(!timely(t))return stop('Remote assignment expired or system clock changed.');lastClock=t;const c=current();if(!c||c.route!==job.chatId)return stop('Saved chat changed.');pageVisible=c.visible;if(!c.visible){if(phase==='prepared')return stop('Tab hidden before send. Draft left untouched. Inspect before continuing.');emit('Paused while tab is hidden.');return}if(!valid(c,job))return stop('Chat changed, composer ambiguous, attachment or host block. Inspect chat.');
  if(phase==='ready')return ready(c,t);
  if(phase==='prepared'){if(t-preparedAt>5000||c.composer!==composer||c.draft!==job.prompt||c.generating!==false||c.user?.id!==baseU||c.assistant?.id!==baseA)return stop('Prepared draft or chat changed. Nothing sent.');phase='await';sentAt=t;remaining--;submittedUser=null;quietSince=0;quietKey='';try{if(submit(composer,job.prompt)!==true)return stop('Send not confirmed. Inspect chat; no retry.')}catch{return stop('Send not confirmed. Inspect chat; no retry.')}emit('Sent one bounded continuation. Waiting for the exact new user turn.');return schedule(1000)}
  if(phase!=='await'&&phase!=='response')return stop('Unknown loop state.');
  if(!submittedUser){if(c.user?.id&&c.user.id!==baseU){if(knownUsers.has(c.user.id)||c.user.text!==job.prompt)return stop('A different or previously seen user turn appeared. No automatic retry.');submittedUser=c.user.id;knownUsers.add(submittedUser);phase='response'}else{if(t-sentAt>20000)return stop('Submission not confirmed. Inspect chat; no retry.');return schedule(1000)}}
  if(c.user?.id!==submittedUser||c.user.text!==job.prompt)return stop('User turn changed or is no longer verifiable. Stopped.');
  if(!c.empty){return stop('Existing draft preserved. Remote loop stopped.')}
  const a=c.assistant;
  if(!a?.id||a.afterUser!==submittedUser||knownAssistants.has(a.id)||typeof a.text!=='string'||!a.text.trim()||a.complete!==true||c.generating!==false){quietSince=0;quietKey='';emit('Waiting for the new assistant response to finish.');return schedule(1000)}
  const k=a.id+'\n'+a.text;if(k!==quietKey){quietKey=k;quietSince=t;return schedule(1000)}
  if(t-quietSince<3000)return schedule(1000);
  knownAssistants.add(a.id);const marker=a.text.trim().split(/\r?\n/).pop()?.trim();
  if(marker==='CRYSTAL_LOOP_COMPLETE'||marker==='CRYSTAL_LOOP_BLOCKED')return stop(marker==='CRYSTAL_LOOP_COMPLETE'?'Remote assignment complete.':'Remote assignment blocked.');
  if(remaining===0)return stop('Iteration budget exhausted. Last response verified.');
  expected={u:submittedUser,a:a.id};phase='ready';quietSince=0;quietKey='';emit('New assistant response verified. Preparing next bounded continuation.');return schedule(0)
 }
 function start(j){if(job||!j||typeof j.chatId!=='string'||typeof j.prompt!=='string'||!j.prompt.trim()||j.prompt.length>4096||!Number.isInteger(j.iterations)||j.iterations<1||j.iterations>10)return false;const t=clock(),c=current();if(!Number.isSafeInteger(t)||!Number.isSafeInteger(j.expiresAt)||j.expiresAt<=t||j.expiresAt>t+900000||!valid(c,j)||!c.empty||!completed(c))return false;job={...j};pageVisible=c.visible;startedAt=lastClock=t;remaining=j.iterations;phase='ready';expected={u:c.user.id,a:c.assistant.id};schedule(0);return true}
 function visibility(v){if(!job)return;pageVisible=v;cancel();if(!v){if(phase==='prepared')return stop('Tab hidden before send. Draft left untouched. Inspect before continuing.');quietSince=0;quietKey='';emit('Paused while tab is hidden.');return}schedule(0)}
 function routeChanged(){if(job&&current()?.route!==job.chatId)stop('Saved chat changed.')}
 return Object.freeze({start,stop,visibility,routeChanged,active:()=>!!job,phase:()=>phase});
}
// Deliberately narrow native ChatGPT adapter. Unknown or ambiguous DOM refuses.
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
 function submit(e,p){const c=probe(),x=editor();if(!usable(c,e)||c.draft!==p||!x||x.e!==e)return false;const buttons=all(x.scope,x.current?'button[data-composer-primary-action][aria-label="Send prompt"],button[data-composer-primary-action][aria-label="Send message"],button[data-composer-primary-action][aria-label="Send"]':'button[data-testid="send-button"],button[aria-label="Send prompt"],button[aria-label="Send message"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');if(buttons.length!==1)return false;try{buttons[0].click();return true}catch{return false}}
 return Object.freeze({route,probe,insert,submit});
}
function createMailboxExclusive(n){return async fn=>{if(!n?.locks||typeof n.locks.request!=='function')return {ok:false,reason:'Browser cannot safely coordinate this shared mailbox across tabs. No registration sent.'};try{return await n.locks.request('crystal-mailbox-widget-v1',{mode:'exclusive',ifAvailable:true},async lock=>lock?{ok:true,value:await fn()}:{ok:false,reason:'Mailbox is busy in another tab. Try again when it finishes.'})}catch{return {ok:false,reason:'Mailbox operation could not be confirmed. Inspect the secure portal; no automatic retry.'}}}}
// A separate install; no Crystal Light settings, rendering patches or research mission UI.
const hostId='crystal-remote-loop',originKey='crystal.mailbox.origin.v1',deviceKey='crystal.mailbox.device.v1';
if(location.origin!=='https://chatgpt.com'||!document.body||document.getElementById(hostId))return;
const d=document,w=window;const storage={get:k=>GM_getValue(k,null),set:(k,v)=>GM_setValue(k,v)};
const competing=()=>!!d.getElementById('crystal-two-door-beta')||!!d.getElementById('crystal-integrated-scratch')||!!d.getElementById('crystal-committee-home-scratch')||Array.from(d.body.children).some(n=>{const s=n.shadowRoot;return Boolean(s?.getElementById('loopStart')&&s?.getElementById('loopPrompt')&&s?.getElementById('loopReset'))});
const native=createChatHost(d,w,competing),exclusive=createMailboxExclusive(w.navigator);
function config(){try{return parseRememberedOrigin(GM_getValue(originKey,''))}catch{return null}}
function makeClient(){try{const addr=config();return addr?createRememberedMailbox({origin:addr,storage}):null}catch{return null}}
let uiBusy=false,message='Pair your private mailbox once to receive Dot assignments.';
const host=d.createElement('div');host.id=hostId;host.style.cssText='position:fixed;right:max(9px,env(safe-area-inset-right));bottom:max(112px,calc(env(safe-area-inset-bottom) + 96px));z-index:2147483647';
const shadow=host.attachShadow({mode:'closed'});shadow.innerHTML='<style>:host{font:14px system-ui;color:#eef4ef}button,select{font:inherit;background:#243a30;color:#eef4ef;border:1px solid #8ba995;border-radius:9px;padding:8px;min-height:40px}button:disabled{opacity:.45}#chip{min-width:64px;background:#234e3d}section{background:#172c23;border:1px solid #5f8b73;border-radius:12px;padding:12px;width:min(280px,calc(100vw - 32px));box-shadow:0 5px 24px #0006;max-height:60dvh;overflow:auto}[hidden]{display:none!important}p{margin:7px 0;overflow-wrap:anywhere}a{color:#b5ecce}details{padding-top:7px}summary{cursor:pointer}#fingerprint{font-size:11px;overflow-wrap:anywhere}</style><button type="button" id="chip" aria-expanded="false">Loop</button><section id="panel" hidden aria-label="Crystal Loop"><strong>Crystal Loop</strong><p id="state" role="status"></p><label id="budgetLabel">Max iterations <select id="budget"><option value="1">1</option><option value="3">3</option><option value="5">5</option><option value="10">10</option></select></label><p><button type="button" id="primary">Set up mailbox</button> <button type="button" id="stop">Stop</button> <button type="button" id="check" hidden>Check now</button></p><a id="pairLink" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" hidden>Approve pairing in secure portal ↗</a><p id="fingerprint" hidden></p><details id="settings"><summary>Pairing settings</summary><p><button type="button" id="address">Set Worker address</button> <button type="button" id="pairAgain" hidden>Get pairing link</button></p><p><button type="button" id="revoke" hidden>Sign out</button> <button type="button" id="forget" hidden>Forget device</button></p><small>Credentials remain in this userscript on this device. No chat starts without explicit arming. Hidden tabs do not send.</small></details></section>';
d.body.append(host);const $=id=>shadow.getElementById(id);
const note=s=>{message=String(s);render()};
const engine=createSafeLoop({probe:native.probe,insert:native.insert,submit:native.submit,setTimer:(f,n)=>w.setTimeout(f,n),clearTimer:i=>w.clearTimeout(i),status:note});
const path=()=>native.route()?'/c/'+native.route():'';
const controller=createRemoteLoopController({chatPath:path});
function context(){const c=native.probe();return {path:path(),ready:!!c.route&&c.visible&&c.exact&&!!c.user?.id&&c.assistant?.complete===true&&c.assistant.afterUser===c.user.id,empty:c.empty,attachments:c.attachments,active:engine.active(),generating:c.generating,blocked:c.blocked}}
const bridge=createRemoteBridge({controller,makeClient,exclusive,uuid:()=>crypto.randomUUID(),ctx:context,start:j=>engine.start(j),status:note,setTimer:(f,n)=>w.setTimeout(f,n),clearTimer:i=>w.clearTimeout(i),hidden:()=>d.hidden,listen:f=>d.addEventListener('visibilitychange',f),unlisten:f=>d.removeEventListener('visibilitychange',f)});
function render(){const addr=config(),client=makeClient(),device=client?.snapshot().state||'unpaired',lease=bridge.state(),armed=lease!=='disarmed',running=engine.active(),busy=uiBusy||bridge.busy();
 $('state').textContent=competing()?'Disable the old Crystal Loop/combined widget before arming. Light may remain installed.':message;
 $('budgetLabel').hidden=device!=='ready';$('budget').disabled=busy||armed||running;
 $('primary').textContent=!addr?'Set up mailbox':device==='unpaired'?'Pair device':device==='pending'?'Check approval':device==='denied'?'Check sign-in':running?'Running':armed?'Armed':'Arm this chat';
 $('primary').disabled=busy||armed||running||competing()||(device==='ready'&&!native.route());
 $('check').hidden=lease!=='armed';$('check').disabled=busy||d.hidden;
 $('stop').disabled=!armed&&!running&&!bridge.busy();
 $('address').disabled=busy||armed||running||device!=='unpaired';$('pairAgain').hidden=device!=='pending'&&device!=='denied';$('pairAgain').disabled=busy;
 $('revoke').hidden=device==='unpaired';$('revoke').disabled=busy||armed||running;$('forget').hidden=device==='unpaired';$('forget').disabled=busy||armed||running;
 $('chip').textContent=running?'Loop ▶':armed?'Loop ·':'Loop';
}
function clearPairUI(){for(const id of ['pairLink','fingerprint'])$(id).hidden=true;$('pairLink').removeAttribute('href');$('fingerprint').textContent=''}
async function setAddress(){if(uiBusy||engine.active()||bridge.state()!=='disarmed')return;const raw=w.prompt('Enter your existing HTTPS mailbox Worker address (not a password).',config()||'');if(raw===null)return;const addr=parseRememberedOrigin(raw);if(!addr){note('Enter the existing HTTPS workers.dev address.');return}uiBusy=true;render();try{const r=await exclusive(async()=>{if(d.hidden)return 'hidden';if(storage.get(deviceKey)!==null&&addr!==config())return 'locked';storage.set(originKey,addr);if(storage.get(originKey)!==addr)throw Error('write not verified');return 'saved'});if(!r.ok)return note(r.reason);if(r.value==='locked')return note('Sign out or explicitly forget the existing device before changing address.');if(r.value!=='saved')return note('Address not saved.');clearPairUI();note('Address saved. Tap Pair device.')}catch{note('Could not verify saved address.')}finally{uiBusy=false;render()}}
async function mailboxOp(action){if(uiBusy||d.hidden||bridge.state()!=='disarmed'||engine.active())return;uiBusy=true;render();try{const r=await exclusive(async()=>{if(d.hidden)return 'hidden';const c=makeClient();if(!c)return 'unavailable';return action(c)});if(!r.ok){note(r.reason);return}const v=r.value;if(v&&typeof v==='object'&&v.url&&v.fingerprint){$('pairLink').href=v.url;$('pairLink').hidden=false;$('fingerprint').textContent='Fingerprint: '+v.fingerprint;$('fingerprint').hidden=false;note('Open the secure pairing page, compare the fingerprint, approve this device, then tap Check approval.');return}
 const labels={ready:'Paired on this device. Open a saved chat and arm it.',denied:'Device approval missing or access revoked. Approve in the secure portal or reset the pairing.',revoked:'Signed out and revoked.',unavailable:'Mailbox unavailable; no automatic retry.',uncertain:'Cannot confirm operation. Inspect your secure portal.',not_paired:'Pair the device first.',busy:'Mailbox operation already running.',hidden:'Tab hidden before operation; nothing started.'};if(v==='ready'||v==='revoked')clearPairUI();note(labels[v]||String(v));
 }catch{note('Could not confirm mailbox operation.')}finally{uiBusy=false;render()}}
 $('chip').addEventListener('click',e=>{if(!e.isTrusted)return;$('panel').hidden=!$('panel').hidden;$('chip').setAttribute('aria-expanded',String(!$('panel').hidden));render()});
 $('primary').addEventListener('click',e=>{if(!e.isTrusted||uiBusy||engine.active()||bridge.state()!=='disarmed')return;const addr=config(),s=makeClient()?.snapshot().state||'unpaired';if(!addr)return setAddress();if(s==='unpaired')return void mailboxOp(c=>c.pair());if(s==='pending'||s==='denied')return void mailboxOp(c=>c.check());void bridge.arm(Number($('budget').value))});
 $('check').addEventListener('click',e=>{if(e.isTrusted&&!uiBusy)void bridge.poll()});
 $('stop').addEventListener('click',e=>{if(!e.isTrusted)return;bridge.disarm();engine.stop()});
 $('address').addEventListener('click',e=>{if(e.isTrusted)setAddress()});
 $('pairAgain').addEventListener('click',e=>{if(e.isTrusted)void mailboxOp(c=>c.pair())});
 $('revoke').addEventListener('click',e=>{if(!e.isTrusted||uiBusy||!w.confirm('Sign out and revoke this remembered device?'))return;bridge.disarm();engine.stop();void mailboxOp(c=>c.signout())});
 $('forget').addEventListener('click',e=>{if(!e.isTrusted||uiBusy||!w.confirm('Forget this local device? Server revocation is not confirmed; revoke it in the secure portal.'))return;bridge.disarm();engine.stop();void mailboxOp(c=>{c.forget();clearPairUI();return 'Local device forgotten. Server revocation not confirmed.'})});
 function changed(){bridge.routeChanged();if(engine.active())engine.routeChanged();render()}
 w.addEventListener('popstate',changed);w.addEventListener('hashchange',changed);w.navigation?.addEventListener?.('currententrychange',changed);
 d.addEventListener('visibilitychange',()=>{if(engine.active())engine.visibility(!d.hidden);if(!d.hidden)changed()});
 w.addEventListener('pagehide',()=>{bridge.disarm();if(engine.active())engine.stop()});w.addEventListener('pageshow',render);
 if(config()&&makeClient()?.snapshot().state==='ready')message='Open a saved conversation, choose its iteration cap, and arm only that tab.';
 render();

})();
