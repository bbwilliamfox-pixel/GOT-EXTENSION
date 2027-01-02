// ==UserScript==
// @name Crystal Unified Testing Beta
// @namespace crystal.unified.testing.v1
// @version 0.19.0-beta.12
// @description Crystal Testing Beta with integrated private Radio Loop setup and existing Light/performance tools.
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @grant GM_setClipboard
// @grant GM_registerMenuCommand
// @inject-into content
// @run-at document-idle
// @noframes
// @updateURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Unified-Beta/update-channel/experimental/Crystal-Unified.user.js
// @downloadURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Crystal-Unified-Beta/update-channel/experimental/Crystal-Unified.user.js
// ==/UserScript==
(()=>{'use strict';
const betaHostId='crystal-two-door-beta';
let unifiedRadio=null;
const externalRadio=()=>!!document.getElementById('crystal-remote-loop')||!!document.getElementById('crystal-radio-setup')||!!document.getElementById('crystal-directed-loop-experiment');
const radioExclusive=()=>externalRadio()||!!unifiedRadio?.busy();
const competingCrystal=()=>Array.from(document.body.children).some(node=>{
  if(node.id===betaHostId)return false;
  if(node.id==='crystal-integrated-scratch'||node.id==='crystal-committee-home-scratch')return true;
  const panel=node.shadowRoot;
  return Boolean(panel?.getElementById('loopStart')&&panel.getElementById('loopReset')&&panel.getElementById('loopPrompt'));
});
if(location.origin!=='https://chatgpt.com'||!document.body||document.getElementById(betaHostId)||competingCrystal())return;
const host=document.createElement('div');host.id=betaHostId;host.style.cssText='position:fixed;right:12px;bottom:80px;z-index:2147483647';
const root=host.attachShadow({mode:'open'});document.body.append(host);
root.innerHTML="<style>[hidden]{display:none!important}button,textarea,input{font:inherit;color:#eee;background:#202938;border:1px solid #64748b;border-radius:6px;padding:8px}textarea,input:not([type=checkbox]){width:100%;box-sizing:border-box}section{background:#10151d;color:#eee;padding:12px;width:min(460px,88vw);max-height:70vh;overflow:auto;font:14px system-ui}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>\n<button id=\"toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"panel\">Crystal</button>\n<button type=\"button\" id=\"crystalMinimalReveal\" hidden title=\"Reveal original ChatGPT page\">Reveal chat</button>\n<button type=\"button\" id=\"manualContinue\" title=\"Send Continue once\">Continue</button><span id=\"manualContinueStatus\" role=\"status\"></span>\n<section id=\"panel\" hidden aria-label=\"Crystal test widget\">\n<h2>Crystal · Testing beta.12</h2><nav id=\"crystalCardNav\" aria-label=\"Crystal tool cards\"><button type=\"button\" id=\"crystalCardLoop\" aria-controls=\"crystalLoopMenu\" aria-expanded=\"false\"><span>1</span>Loop Controls</button><button type=\"button\" id=\"crystalCardPerformance\" aria-controls=\"crystalPerformanceMenu\" aria-expanded=\"false\"><span>2</span>Performance</button><button type=\"button\" id=\"crystalCardTools\" aria-controls=\"crystalToolsMenu\" aria-expanded=\"false\"><span>3</span>Recovery &amp; Testing Tools</button></nav><div id=\"crystalSecondaryNav\"><button type=\"button\" id=\"crystalCardInbox\" aria-controls=\"crystalInboxMenu\" aria-expanded=\"false\">Inbox / Changes</button><button type=\"button\" id=\"crystalCardSettings\" aria-controls=\"crystalSettingsMenu\" aria-expanded=\"false\">Settings</button></div>\n<div aria-label=\"Work mode\" hidden><button type=\"button\" id=\"crystalModeOptimized\" aria-pressed=\"true\">Optimized</button><button type=\"button\" id=\"crystalModeLoop\" aria-pressed=\"false\">Crystal Loop</button></div>\n<p id=\"crystalModeStatus\" role=\"status\" hidden>Ordinary ChatGPT; optional tools off.</p>\n<details id=\"crystalLoopMenu\" hidden><summary hidden>Loop controls</summary><p>Nothing runs until you press Start. Choose a finite budget before running.</p><button type=\"button\" id=\"crystalManualToggle\" aria-pressed=\"true\">Continue shortcut: On</button>\n<label>Continuation instruction<textarea id=\"loopPrompt\" rows=\"5\"></textarea></label><button type=\"button\" id=\"loopPaste\">Paste prompt</button><button type=\"button\" id=\"loopDelete\">Delete prompt</button><button type=\"button\" id=\"loopClearDraft\">Clear chat draft</button>\n<fieldset><legend>Iteration budget</legend><button type=\"button\" id=\"budget1\">1</button><button type=\"button\" id=\"budget5\">5</button><button type=\"button\" id=\"budget25\">+25</button><p id=\"budgetStatus\" aria-live=\"polite\"></p></fieldset>\n<label for=\"loopWait20\"><input type=\"checkbox\" id=\"loopWait20\"> Wait 20 seconds after each reply</label><button type=\"button\" id=\"loopStart\">Start / Resume</button><button type=\"button\" id=\"loopPause\">Pause</button><button type=\"button\" id=\"loopReset\">Stop / Reset</button><pre id=\"loopStatus\" role=\"status\"></pre><button type=\"button\" id=\"crystalMinimalToggle\" aria-pressed=\"false\">Minimal view: Off</button><p id=\"crystalMinimalStatus\" role=\"status\"></p></details>\n<details id=\"crystalPerformanceMenu\" hidden><summary hidden>Performance</summary><p>Crystal Light. All optimizations start off for a clean comparison.</p><button type=\"button\" id=\"lightStatic\" aria-pressed=\"false\">Static Dot status: Off</button><button type=\"button\" id=\"lightRender\" aria-pressed=\"false\">Defer heavy rendering: Off</button><p id=\"lightStatus\" role=\"status\"></p><button type=\"button\" id=\"lightFocus\">Focus composer</button><p><a id=\"lightDot\" href=\"https://chatgpt.com/dots\">Open Dot</a></p><button type=\"button\" id=\"lightDiag\">Start 45-second diagnostic</button><button type=\"button\" id=\"lightRenderTest\">Test heavy rendering (45 seconds)</button><button type=\"button\" id=\"lightDiagAgain\" hidden>New 45-second diagnostic</button><p id=\"lightDiagStatus\" role=\"status\"></p><textarea id=\"lightDiagOutput\" aria-label=\"Diagnostic report; select and copy\" readonly hidden rows=\"5\"></textarea></details>\n<details id=\"crystalToolsMenu\" hidden><summary hidden>Recovery &amp; testing tools</summary>\n<button type=\"button\" id=\"crystalRecoveryToggle\" aria-pressed=\"false\">Open Conversation Recovery</button><p id=\"crystalRecoveryStatus\" role=\"status\">0.3.0-beta.1 · source-only / chat ZIP, local export.</p><div id=\"crystalRecoveryMount\" hidden></div>\n<div id=\"crystalDiagnosticsMount\"><button type=\"button\" id=\"crystalDiagnosticDownload\">Download diagnostic ZIP</button><p id=\"crystalDiagnosticStatus\" role=\"status\">No prompts, replies, URLs or credentials in diagnostics.</p></div></details><details id=\"crystalSettingsMenu\" hidden><summary hidden>Settings</summary><p>Recovery and Radio troubleshooting. Normal browsing does not require these controls.</p><button type=\"button\" id=\"crystalSafeReset\">Safe reset</button><div id=\"crystalMailboxMount\"></div></details><details id=\"crystalInboxMenu\" hidden><summary hidden>Inbox / Changes</summary><h3>Running widget</h3><p id=\"crystalInboxVersion\"></p><p>Running source confirms the code currently executing, not a separate manager installation receipt.</p><h3>Included changes</h3><ul><li>Three exclusive tool cards and a compact Settings area.</li><li>Working Mode removed from the visible interface; optional Minimal view remains in Loop Controls.</li><li>Radio and safe reset moved to Settings.</li><li>Local update and test information in this Inbox.</li></ul><h3>Release history</h3><ul><li>Beta 10: automatic update confirmed in an earlier device test; this is historical evidence, not a receipt for this instance.</li><li>Beta 11: 45-second opt-in Imprinter, first microphone press excluded; 23 controlled lab checks passed; published experimentally. Actual device test results are separate.</li></ul><h3>Local events and tests</h3><p id=\"crystalInboxTest\"></p><ol id=\"crystalInboxEvents\"></ol><p>Latest 12 events observed by this widget instance, refreshed when opened. Prepared or queued remote updates, manager receipts, and remote tests are not available to this script.</p></details></section>";
// SKIM ISOLATED CANDIDATE: opt-in placement only.
const skimMove=document.createElement('button');skimMove.type='button';skimMove.textContent='Move';skimMove.style.touchAction='none';skimMove.setAttribute('aria-label','Move Crystal with pointer or arrow keys');root.insertBefore(skimMove,root.getElementById('toggle'));
const placementKey='crystal.unified.placement.v1';let skimPos=null,skimDrag=null;try{const v=GM_getValue(placementKey,null);if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y))skimPos={x:Math.max(0,Math.min(1,v.x)),y:Math.max(0,Math.min(1,v.y))}}catch{}
const skimClamp=n=>Math.max(0,Math.min(1,n));
function skimPlace(){if(!skimPos)return;const r=host.getBoundingClientRect();host.style.right='auto';host.style.bottom='auto';host.style.left=(8+skimPos.x*Math.max(0,innerWidth-r.width-16))+'px';host.style.top=(8+skimPos.y*Math.max(0,innerHeight-r.height-16))+'px'}
function skimCurrent(){const r=host.getBoundingClientRect();return {x:skimClamp((r.left-8)/Math.max(1,innerWidth-r.width-16)),y:skimClamp((r.top-8)/Math.max(1,innerHeight-r.height-16))}}
skimMove.addEventListener('pointerdown',e=>{if(skimDrag||e.button!==0)return;const r=host.getBoundingClientRect();skimDrag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};skimMove.setPointerCapture(e.pointerId)});
skimMove.addEventListener('pointermove',e=>{if(skimDrag?.id!==e.pointerId)return;const r=host.getBoundingClientRect();skimPos={x:skimClamp((e.clientX-skimDrag.x-8)/Math.max(1,innerWidth-r.width-16)),y:skimClamp((e.clientY-skimDrag.y-8)/Math.max(1,innerHeight-r.height-16))};skimPlace()});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])skimMove.addEventListener(ev,e=>{if(skimDrag?.id===e.pointerId){skimDrag=null;try{GM_setValue(placementKey,skimPos)}catch{}}});
skimMove.addEventListener('keydown',e=>{const d={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();const p=skimPos||skimCurrent();skimPos={x:skimClamp(p.x+d[0]),y:skimClamp(p.y+d[1])};skimPlace();try{GM_setValue(placementKey,skimPos)}catch{}});
addEventListener('resize',skimPlace);new ResizeObserver(skimPlace).observe(host);
GM_registerMenuCommand('Reset Crystal placement',()=>{skimPos=null;try{GM_setValue(placementKey,null)}catch{}host.style.left='';host.style.top='';host.style.right='12px';host.style.bottom='80px'});
function resetPlacement(){skimPos=null;try{GM_setValue(placementKey,null)}catch{}host.style.left='';host.style.top='';host.style.right='12px';host.style.bottom='80px'}
const $=id=>root.getElementById(id);
let diagnostics=null,lightPerformance=null,modeSyncReady=false,manualEpoch=0,recoveryActive=false,mailboxOpen=false;
const report=(feature,code)=>{try{diagnostics?.record(feature,code)}catch{}};
const toggle=()=>{$('panel').hidden=!$('panel').hidden;$('toggle').setAttribute('aria-expanded',String(!$('panel').hidden));fitDock()};
$('toggle').onclick=toggle;GM_registerMenuCommand('Toggle Crystal',toggle);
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
  return {user:u,assistant:aid&&at.length<=100000?{id:aid,identitySource:'legacy-message-id',text:at,afterUser:ui<ai?u?.id||null:null,complete:!busy&&own.length===1&&own[0]===an&&copy?.length===1}:null,streaming:busy}
 }
 // Current ordinary ChatGPT contract independently observed read-only.
 function modernEvidence(heads){if(heads.length>1000)return {user:null,assistant:null,streaming:true};let ui=-1,ai=-1;for(let i=heads.length-1;i>=0&&(ui<0||ai<0);i--){const role=heads[i].getAttribute('data-conversation-role');if(ui<0&&role==='user')ui=i;if(ai<0&&role==='assistant')ai=i}
  const un=heads[ui],an=heads[ai],ut=un?.closest('[data-turn-key]'),at=an?.closest('[data-turn-key]'),us=un?.closest('[data-talvt-turn-state]'),as=an?.closest('[data-talvt-turn-state]');
  const has=(el,k)=>el?.getAttribute(k)!==null&&el?.getAttribute(k)!==undefined,direct=(el,keys)=>{const found=[...(el?.children||[])].filter(n=>keys.every(k=>has(n,k)));return found.length===1?found[0]:null};
  const unique=(el,k)=>{const val=el?.getAttribute(k);return typeof val==='string'&&CID.test(val)&&all(d,'['+k+']').filter(n=>n.getAttribute(k)===val).length===1?val:null};
  const utId=unique(ut,'data-turn-key'),atId=ut===at?utId:unique(at,'data-turn-key');
  const box=direct(un?.parentElement,['data-chatgpt-search-message-ids','data-accepted-prompt-id']),ub=direct(box,['data-content-search-unit-key']),uid=unique(box,'data-accepted-prompt-id'),utext=ub?read(ub):'';
  const u=utId&&uid&&ub&&utext.length<=4096?{id:uid,text:utext}:null;
  const parent=an?.parentElement,ab=has(parent,'data-final-response')&&has(parent,'data-chatgpt-assistant-response')?direct(parent,['data-response-body']):null,transcript=an?.closest('[data-transcript-key][data-turn-response][data-local-conversation-final-assistant]'),atext=ab?read(ab):'';
  const same=!!u&&!!utId&&ut===at&&us===as&&ui<ai&&all(ut,'h4[data-conversation-role]').length===2;
  const busy=!!(us&&us.getAttribute('data-talvt-turn-state')!=='complete')||!!(as&&as.getAttribute('data-talvt-turn-state')!=='complete');
  const copy=at?all(at,'button[aria-label="Copy"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&!!b.closest('[data-markdown-copy]')&&b.closest('[data-talvt-turn-state]')===as&&b.closest('[data-turn-key]')===at):[];
  return {user:u,assistant:atId&&transcript&&ab&&atext.length<=100000?{id:atId,identitySource:'native-turn-key',text:atext,afterUser:same?u.id:null,complete:same&&!busy&&as?.getAttribute('data-talvt-turn-state')==='complete'&&copy.length===1}:null,streaming:busy}
 }
 function turnEvidence(){const modern=all(d,'h4[data-conversation-role]'),legacy=all(d,'[data-message-author-role="user"],[data-message-author-role="assistant"]');if(modern.length&&legacy.length)return {user:null,assistant:null,streaming:true};return modern.length?modernEvidence(modern):legacyEvidence(legacy)}
 function probe(){try{const x=editor(),t=turnEvidence(),g=streaming()||t.streaming;return {route:route(),visible:!d.hidden,exact:!!x,composer:x?.e||null,empty:!!x&&!read(x.e),draft:x?read(x.e):'',attachments:attached(x?.scope),generating:g,blocked:hostBlocked(),user:t.user,assistant:t.assistant?{...t.assistant,complete:t.assistant.complete===true&&!g}:null}}catch{return {route:null,visible:!d.hidden,exact:false,composer:null,empty:false,draft:'',attachments:true,generating:true,blocked:true,user:null,assistant:null}}}
 // A narrowly scoped neutral-test local observation. It never prepares or sends.
 // Requires positive local completion, exact latest pair and no ambiguous mixed layout.
 function neutralSnapshot(allowDraft=false){
  try{
   const x=editor(),c=probe();if(!route()||d.hidden||!x||!c.exact||(!allowDraft&&!c.empty)||c.attachments||c.blocked||c.generating||streaming())return null;
   const modern=all(d,'h4[data-conversation-role]'),legacy=all(d,'[data-message-author-role="user"],[data-message-author-role="assistant"]');if(modern.length&&legacy.length)return null;
   if(modern.length){
    const u=modern.at(-2),a=modern.at(-1),turn=u?.closest('[data-turn-key]'),state=u?.closest('[data-talvt-turn-state]');
    if(u?.getAttribute('data-conversation-role')!=='user'||a?.getAttribute('data-conversation-role')!=='assistant'||!turn||turn!==a.closest('[data-turn-key]')||!state||state!==a.closest('[data-talvt-turn-state]')||state.getAttribute('data-talvt-turn-state')!=='complete'||all(turn,'h4[data-conversation-role]').length!==2)return null;
    const ubox=all(u.parentElement,':scope > [data-chatgpt-search-message-ids][data-accepted-prompt-id]'),parent=a.parentElement,ab=all(parent,':scope > [data-response-body]');if(ubox.length!==1||!parent.hasAttribute('data-final-response')||!parent.hasAttribute('data-chatgpt-assistant-response')||ab.length!==1)return null;
    const ub=all(ubox[0],':scope > [data-content-search-unit-key]');if(ub.length!==1)return null;
    const copy=all(turn,'button[aria-label="Copy"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&!!b.closest('[data-markdown-copy]')&&b.closest('[data-talvt-turn-state]')===state&&b.closest('[data-turn-key]')===turn);if(copy.length!==1)return null;
    const primary=all(x.scope,'button[data-composer-primary-action]').filter(shown);if(!allowDraft&&(primary.length!==1||primary[0].getAttribute('aria-label')!=='Start Voice'))return null;
    const uid=ubox[0].getAttribute('data-accepted-prompt-id');return {userNode:u,assistantNode:a,uid:CID.test(uid||'')?uid:null,layout:'modern',prompt:read(ub[0]),reply:read(ab[0])}
   }
   if(legacy.length<2)return null;const u=legacy.at(-2),a=legacy.at(-1);
   if(u.getAttribute('data-message-author-role')!=='user'||a.getAttribute('data-message-author-role')!=='assistant')return null;
   const turn=a.closest('article[data-testid^="conversation-turn-"],[data-testid^="conversation-turn-"]'),own=turn?all(turn,'[data-message-author-role="assistant"]'):[],copy=turn?all(turn,'button[data-testid="copy-turn-action-button"],button[aria-label="Copy response"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'):[];
   if(own.length!==1||own[0]!==a||copy.length!==1||a.getAttribute('aria-busy')==='true'||a.getAttribute('data-is-streaming')==='true'||turn.getAttribute('aria-busy')==='true'||turn.getAttribute('data-is-streaming')==='true')return null;
   return {userNode:u,assistantNode:a,uid:null,layout:'legacy',prompt:read(u),reply:read(a)}
  }catch{return null}
 }
 function usable(c,e){return c.route&&c.visible===true&&c.exact===true&&c.composer===e&&c.attachments===false&&c.generating===false&&c.blocked===false}
 function insert(e,p){const c=probe();if(!usable(c,e)||!c.empty||norm(p)!==p)return false;try{e.focus();if(e.tagName==='TEXTAREA'){const setter=Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement?.prototype??{},'value')?.set;if(!setter)return false;setter.call(e,p);e.dispatchEvent(new w.Event('input',{bubbles:true}))}else if(!d.execCommand('insertText',false,p))return false;return read(e)===p}catch{return false}}
 function sendControl(e,p){const c=probe(),x=editor();if(!usable(c,e)||c.draft!==p||!x||x.e!==e)return false;const buttons=all(x.scope,x.current?'button[data-composer-primary-action][aria-label="Send prompt"],button[data-composer-primary-action][aria-label="Send message"],button[data-composer-primary-action][aria-label="Send"]':'button[data-testid="send-button"],button[aria-label="Send prompt"],button[aria-label="Send message"]').filter(b=>shown(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');return buttons.length===1?buttons[0]:null}
 function submit(e,p){const b=sendControl(e,p);if(!b)return false;try{b.click();return true}catch{return false}}
 return Object.freeze({route,probe,insert,submit,neutralSnapshot,sendControl,canSubmit:(e,p)=>!!sendControl(e,p)});
}
// Shared current-host evidence for manual/local controls; existing legacy/mobile branch retained.
const localNative=createChatHost(document,window);
const currentModern=()=>!!localNative.route()&&(!!document.querySelector('h4[data-conversation-role]')||!!document.querySelector('[data-composer-markdown][contenteditable="true"][role="textbox"]')&&!document.querySelector('[data-message-author-role="assistant"],[data-message-author-role="user"],ol[data-conversation-transcript][role="list"]'));
const modernProbe=()=>currentModern()?localNative.probe():null;
const modernPair=c=>c?.route&&c.exact&&c.composer&&c.visible&&!c.generating&&!c.blocked&&!c.attachments&&c.user?.id&&c.assistant?.id&&c.assistant.identitySource==='native-turn-key'&&c.assistant.complete===true&&c.assistant.afterUser===c.user.id?{route:c.route,user:c.user.id,assistant:c.assistant.id}:null;
const samePair=(a,b)=>!!a&&!!b&&a.route===b.route&&a.user===b.user&&a.assistant===b.assistant;
const newerMountedPair=(before,after)=>{const ids=[...document.querySelectorAll('[data-turn-key]')].map(n=>n.getAttribute('data-turn-key'));const i=ids.indexOf(before.assistant),j=ids.indexOf(after.assistant);return i>=0&&j>i&&ids.lastIndexOf(before.assistant)===i&&ids.lastIndexOf(after.assistant)===j;};
const modernNorm=x=>String(x??'').replace(/[\u200B\uFEFF]/g,'').replace(/\r\n?/g,'\n').trim();
let preparedModern=null,baseModern=null;
const findEditor=()=>{const m=modernProbe();if(m)return m.exact&&m.composer&&!m.composer.disabled&&!m.composer.readOnly?m.composer:null;const selectors=['form[data-mobile-composer] textarea#mobile-composer-prompt[data-mobile-composer-prompt]','#prompt-textarea[contenteditable="true"]','textarea#prompt-textarea','form [contenteditable="true"][role="textbox"]','[data-testid="composer"] [contenteditable="true"]','[data-type="unified-composer"] [contenteditable="true"]'];const visibleEditors=[...new Set(selectors.flatMap(sel=>[...document.querySelectorAll(sel)]))].filter(e=>e.getClientRects().length&&!e.closest('[aria-hidden="true"]')&&!e.disabled&&!e.readOnly);if(visibleEditors.length!==1)return null;return visibleEditors[0]};
const loopKey='crystal.unified.loop.v1';
let lc={prompt:"Execute the next most valuable operation under Crystal's adaptive research protocol. Continue productive research, verify findings, preserve results in authorized repositories and transition to other worthwhile investigations. Identify necessary human intervention. Keep chat concise.",...GM_getValue(loopKey,{})};
let remaining=null,finiteAttemptPrompt=null;
let active=false,used=0,stage='ready',due=0,expiry=0,baseA=0,baseU=0,quiet=0,conversation='',prepared='',preparedEditor=null;
let beforeResponse='',lastSnapshot='',lastChange=0,seenResponse=false;
const nativeSurface=()=>{const rs=document.querySelectorAll('ol[data-conversation-transcript][role="list"]'),fs=document.querySelectorAll('form[data-mobile-composer]');if(rs.length!==1||fs.length!==1)return null;const r=rs[0],f=fs[0];return r.contains(f)||f.contains(r)||f.querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length!==1||f.querySelectorAll('button[data-composer-submit]').length!==1?null:{r,f}};
function nativeInteractionRecognized(){const m=modernProbe();if(m)return !!(m.route&&m.exact&&m.composer&&!m.composer.disabled&&!m.composer.readOnly);const path=location.pathname;if(!/^\/(?:$|(?:c|uc)\/[a-z0-9-]{8,}\/?$|g\/[^/]+\/c\/[a-z0-9-]{8,}\/?$)/i.test(path)||!findEditor())return false;const rs=document.querySelectorAll('ol[data-conversation-transcript][role="list"]'),fs=document.querySelectorAll('form[data-mobile-composer]');if(rs.length||fs.length){const s=nativeSurface();if(s)return minimalView.isOn()||!s.r.querySelector(':scope > :not(li[data-message-role="user"],li[data-message-role="assistant"])');return path==='/'&&rs.length===0&&fs.length===1&&fs[0].querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length===1&&fs[0].querySelectorAll('button[data-composer-submit]').length===1}return true}
const legacyAssist=()=>[...document.querySelectorAll('[data-message-author-role="assistant"]')];
const legacyUser=()=>[...document.querySelectorAll('[data-message-author-role="user"]')];
const nativeTurns=(s,role)=>s.r.querySelectorAll(':scope > li[data-message-role="'+role+'"]');
const latestNative=s=>[...nativeTurns(s,'assistant')].at(-1);
const responseSnapshot=()=>{if(minimalView.isOn())return minimalView.snapshot();const m=modernProbe();if(m)return JSON.stringify([m.user?.id,m.assistant?.id,m.assistant?.complete,m.assistant?.text,m.generating]);const s=nativeSurface();if(s){const last=latestNative(s);return nativeTurns(s,'assistant').length+':'+nativeTurns(s,'user').length+':'+(last?.hasAttribute('data-message-complete')?'complete':'pending')}const a=legacyAssist(),last=a.at(-1);return a.length+':'+legacyUser().length+':'+(last?.textContent?.length||0)};
const countA=()=>{if(minimalView.isOn())return minimalView.countA();const m=modernProbe();if(m)return m.assistant?.id?1:0;const s=nativeSurface();return s?nativeTurns(s,'assistant').length:legacyAssist().length};
const countU=()=>{if(minimalView.isOn())return minimalView.countU();const m=modernProbe();if(m)return m.user?.id?1:0;const s=nativeSurface();return s?nativeTurns(s,'user').length:legacyUser().length};
const generating=()=>{if(minimalView.incomplete())return true;const m=modernProbe();if(m)return m.generating;const s=nativeSurface(),last=s&&latestNative(s);if(last&&!last.hasAttribute('data-message-complete'))return true;return [...document.querySelectorAll('button,[role="button"]')].some(b=>b.getClientRects().length&&(/^(stop-button|stop generating|stop streaming|stop response|stop generating response)$/i.test(b.getAttribute('data-testid')||'')||/^(stop generating|stop streaming|stop response|stop generating response|stop)$/i.test(b.getAttribute('aria-label')||b.getAttribute('title')||'')))};
const responseActions=()=>document.querySelectorAll('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[data-testid="bad-response-turn-action-button"],button[aria-label="Copy response"],[data-assistant-message-actions][data-message-actions]').length;let baseActions=0;
const completionEvidence=()=>{if(minimalView.isOn())return minimalView.completeAfter(baseA);if(baseModern){const m=modernProbe(),pair=modernPair(m);return !!(pair&&pair.route===baseModern.route&&pair.user!==baseModern.user&&pair.assistant!==baseModern.assistant&&newerMountedPair(baseModern,pair)&&modernNorm(m.user.text)===modernNorm(prepared));}if(currentModern())return false;const s=nativeSurface();if(s)return countA()>baseA&&!!latestNative(s)?.hasAttribute('data-message-complete');const a=legacyAssist(),last=a.at(-1),turn=last?.closest('[data-testid^="conversation-turn-"],article')||last;return a.length>baseA&&responseActions()>baseActions&&!!turn?.querySelector('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[aria-label="Copy response"]')};
const sendButton=()=>{
const e=findEditor();if(!e)return null;const m=modernProbe();if(m){const b=localNative.sendControl(e,m.draft);return b&&(!b.hasAttribute('data-visually-disabled')||b.getAttribute('data-visually-disabled')==='false')?b:null;}
const usable=b=>b&&b.getClientRects().length&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&(!b.hasAttribute('data-visually-disabled')||b.getAttribute('data-visually-disabled')==='false');
const selector='button[data-composer-submit],button[data-testid="send-button"],button[aria-label="Send prompt"],button[aria-label="Send message"],#composer-submit-button,button[aria-label="Send"],button[title="Send"],button[data-testid="composer-send-button"]';
const scopes=[e.closest('form'),e.closest('[data-testid="composer"]'),e.closest('[data-type="unified-composer"]')].filter(Boolean);
for(const scope of scopes){for(const b of scope.querySelectorAll(selector))if(usable(b)&&!(/stop|voice|microphone/i.test((b.getAttribute('aria-label')||'')+' '+(b.getAttribute('data-testid')||''))))return b}
for(const scope of scopes){for(const b of scope.querySelectorAll('button,[role="button"]')){const label=[b.getAttribute('aria-label'),b.getAttribute('title'),b.getAttribute('data-testid'),b.textContent].filter(Boolean).join(' ').trim();if(usable(b)&&/^(send|submit)(\s+(prompt|message|button))?$/i.test(label))return b}}
const form=e.closest('form');if(form){const buttons=[...form.querySelectorAll('button[type="submit"],input[type="submit"]')].filter(usable);if(buttons.length===1&&!/stop|voice|microphone/i.test(buttons[0].getAttribute('aria-label')||''))return buttons[0]}
return null;
};
const normalizePrompt=t=>String(t??'').replace(/[\u200B\uFEFF]/g,'').replace(/\s+/g,' ').trim();
const readEditor=e=>normalizePrompt(e?.value??e?.innerText??e?.textContent??'');
const matchesPrompt=(e,p)=>readEditor(e)===normalizePrompt(p);
// BEGIN MANUAL CONTINUE
const manualContinue=$('manualContinue'),manualContinueStatus=$('manualContinueStatus');
let manualPending=false;
const manualComposerHasAttachment=e=>{
 if(!e)return true;const m=modernProbe();if(m)return !m.exact||m.composer!==e||m.attachments;const scopes=[e.closest('form'),e.closest('[data-testid="composer"]'),e.closest('[data-type="unified-composer"]')].filter(Boolean);
 return scopes.some(scope=>Boolean(scope.querySelector('[data-testid*="attachment"],[data-testid*="file-preview"],button[aria-label*="remove file" i],button[aria-label*="remove attachment" i],button[aria-label*="remove image" i],button[aria-label*="cancel upload" i]')));
};
const manualHostBlocked=()=>[...document.querySelectorAll('[role="alert"],[data-testid="rate-limit-message"]')].some(x=>x.getClientRects().length&&/rate[- ]limit|usage limit|message limit|limit reached|too many requests|request denied|unable to send|sending failed|not allowed/i.test(x.textContent||''));
manualContinue.addEventListener('click',event=>{
 if(!event.isTrusted||manualPending)return;
 const ownEpoch=++manualEpoch;const finish=(message,hold=0)=>{manualContinueStatus.textContent=message;manualContinue.title=message||'Send Continue once';report('manualContinue',message?'blocked':'activated');if(hold)setTimeout(()=>{if(ownEpoch===manualEpoch){manualPending=false;manualContinue.disabled=false}},hold);else{manualPending=false;manualContinue.disabled=false}};
 manualPending=true;manualContinue.disabled=true;manualContinueStatus.textContent='';
 if(recoveryActive||recoveryBusy())return finish('Close Conversation Recovery and wait for any requested export before sending.');
  if(active||competingCrystal()||radioExclusive())return finish('Pause other research loops, including Directed Radio, first.');
 if(generating())return finish('Wait for the current response.');
 if(manualHostBlocked())return finish('ChatGPT blocked sending; inspect chat.');if(!nativeInteractionRecognized())return finish('Unknown or ambiguous chat composer. Nothing sent.');
 const e=findEditor(),href=location.href;
 if(!e)return finish('Chat input unavailable.');
 if(readEditor(e)||manualComposerHasAttachment(e))return finish('Your existing draft or attachment was preserved.');
 try{
  if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Continue');e.dispatchEvent(new Event('input',{bubbles:true}))}
  else{if(!document.hasFocus())return finish('Return to this window before preparing Continue.');e.focus();document.execCommand('insertText',false,'Continue');}
 }catch{return finish('Could not prepare Continue. Check your draft.')}
 const deadline=performance.now()+1000;
 function submitOnce(){
  if(ownEpoch!==manualEpoch)return;if(!nativeInteractionRecognized()||location.href!==href||findEditor()!==e||active||competingCrystal()||radioExclusive()||generating()||manualHostBlocked()||manualComposerHasAttachment(e)||!matchesPrompt(e,'Continue'))return finish('Chat changed; check the draft. Nothing sent.');
  const b=sendButton();
  if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'){
   if(performance.now()<deadline)return setTimeout(submitOnce,50);
   return finish('Continue is in the draft. Press Send yourself.');
  }
  try{b.click();finish('',750)}catch{return finish('Send could not be confirmed. Check chat.')}
 }
 setTimeout(submitOnce,50);
});
// END MANUAL CONTINUE
const optInWaitMs=20000;let waitUntil=null;
function loopSettings(){if(active)return;lc={prompt:$('loopPrompt').value.trim(),waitAfterReply:$('loopWait20').checked===true};GM_setValue(loopKey,lc)}
$('loopPrompt').value=lc.prompt;
$('loopWait20').checked=lc.waitAfterReply===true;
$('loopWait20').onchange=()=>{if(!active)loopSettings()};
$('loopPaste').onclick=async()=>{try{const value=await navigator.clipboard.readText();if(!value.trim()){loopStatus('Clipboard is empty');return}if(active){loopStatus('Pause the loop before replacing its prompt');return}$('loopPrompt').value=value;loopSettings();loopStatus('Prompt pasted and saved')}catch(e){$('loopPrompt').focus();loopStatus('Clipboard access denied. Paste directly into the prompt field.')}};
for(const id of ['loopPrompt']){const e=$(id);e.addEventListener('input',loopSettings);for(const ev of ['keydown','keyup','paste','beforeinput','input'])e.addEventListener(ev,x=>x.stopPropagation())}
function budgetStatus(){ $('budgetStatus').textContent=remaining===null?'No finite budget selected':remaining+' continuation attempts left'; }
function setBudget(n){remaining=n;budgetStatus()}
$('budget1').onclick=()=>setBudget(1);
$('budget5').onclick=()=>setBudget(5);
$('budget25').onclick=()=>setBudget(Math.min(Number.MAX_SAFE_INTEGER,(remaining??0)+25));
function loopStatus(msg){$('loopWait20').disabled=active;$('loopPrompt').disabled=active;budgetStatus();$('loopStatus').textContent=used+' | '+msg;$('toggle').textContent=active?'Crystal ▶ '+used:'Crystal'}
function halt(msg){if(active)report('loop',/blocked|timeout|mismatch|uncertain|unavailable/i.test(msg)?'blocked':/exhausted/i.test(msg)?'completed':'paused');active=false;loopStatus(msg);scheduleWatchdog();}
$('loopDelete').onclick=()=>{halt('Prompt deleted');$('loopPrompt').value='';loopSettings()};
$('loopClearDraft').onclick=()=>{if(active||radioExclusive()||generating())return loopStatus('Pause loops and wait for generation to finish');const e=findEditor();if(!e)return loopStatus('Chat editor unavailable');if(manualComposerHasAttachment(e))return loopStatus('Attachment preserved.');if(!readEditor(e))return loopStatus('Chat draft already empty');if(!confirm('Delete the current ChatGPT draft?'))return;e.focus();if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'');e.dispatchEvent(new Event('input',{bubbles:true}))}else{const range=document.createRange();range.selectNodeContents(e);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);document.execCommand('delete',false,null)}loopStatus(readEditor(e)?'Draft could not be cleared; inspect chat':'Draft cleared. Press Start / Resume.')};
$('loopStart').onclick=event=>{if(!event.isTrusted||active||manualPending)return;if(radioExclusive())return halt('Directed Radio is active. Stop it before starting the local loop.');if(recoveryActive||recoveryBusy())return halt('Close Conversation Recovery and wait for any requested export before starting.');if(competingCrystal())return halt('Disable other Crystal scripts and reload before starting this beta.');loopSettings();if(!lc.prompt)return halt('Enter continuation instruction');if(remaining===0)return halt('Iteration budget exhausted. Choose 1, 5, or +25, then Start / Resume.');if(remaining===null)return halt('Choose a finite iteration budget before starting.');if(manualHostBlocked())return halt('Host blocked the request. Inspect chat; no retry.');if(!nativeInteractionRecognized())return halt('Unknown or ambiguous chat composer. Inspect chat manually.');offscreenView.disable('Loop started; native rendering restored.');conversation=location.pathname;preparedModern=null;baseModern=null;active=true;report('loop','started');stage='ready';quiet=0;due=0;waitUntil=null;loopStatus('Waiting for chat editor');scheduleWatchdog()};
$('loopPause').onclick=()=>halt('Paused. Current response may finish.');
$('loopReset').onclick=()=>{halt('Stopped');report('loop','stopped');used=0;remaining=null;stage='ready';loopStatus('Stopped and reset')};
function loopTick(){
if(!active)return;if(radioExclusive())return halt('Directed Radio is active. Local loop stopped.');
if(location.pathname!==conversation)return halt('Conversation changed. Resume manually.');if(!(baseModern&&(stage==='await'||stage==='response')&&localNative.route()===baseModern.route)&&!nativeInteractionRecognized())return halt('Unknown or ambiguous chat composer. Inspect chat manually.');
if(manualHostBlocked())return halt('Host blocked the request. Inspect chat; no retry.');
if(stage==='await'){
const changed=responseSnapshot()!==beforeResponse;
if(generating()||countU()>baseU||countA()>baseA||changed||(!readEditor(findEditor())&&findEditor())){stage='response';quiet=0;expiry=Date.now()+900000;lastSnapshot=responseSnapshot();lastChange=Date.now();seenResponse=generating()||countA()>baseA||changed;loopStatus('Monitoring response')}else if(Date.now()>expiry)halt('Submission not confirmed. Inspect chat.');return}
if(stage==='response'){
if(Date.now()>expiry)return halt('Response timeout. Inspect chat.');
const snapshot=responseSnapshot(),now=Date.now();
if(snapshot!==lastSnapshot){lastSnapshot=snapshot;lastChange=now;seenResponse=true}
if(generating()){seenResponse=true;lastChange=now;loopStatus('Generation control detected; waiting');return}
if(countA()>baseA||responseActions()>baseActions)seenResponse=true;
if(!seenResponse){loopStatus('Waiting for response evidence');return}
 if(!completionEvidence()){loopStatus('Waiting for verified response completion');return;}if(now-lastChange<1500){loopStatus('Waiting for stable completed response');return;}
const e=findEditor();if(!e||readEditor(e)){lastChange=now;return}

stage='ready';quiet=0;due=now;finiteAttemptPrompt=null;baseModern=null;preparedModern=null;if(remaining===0)return halt('Iteration budget exhausted. Last response observed.');waitUntil=lc.waitAfterReply===true?performance.now()+optInWaitMs:null;loopStatus(waitUntil===null?'Response complete':'Next prompt in 20s');return}
if(remaining===0)return halt('Iteration budget exhausted.');
if(stage==='verifyInsertion'){if(manualHostBlocked()||manualComposerHasAttachment(preparedEditor)||generating()||findEditor()!==preparedEditor)return halt('Editor changed during insertion');if(matchesPrompt(preparedEditor,prepared)){stage='prepared';expiry=Date.now()+20000;return}if(Date.now()>expiry)return halt('Insertion mismatch: expected '+normalizePrompt(prepared).length+' characters, found '+readEditor(preparedEditor).length+'. Inspect draft.');return}
if(stage==='prepared'){if(preparedModern&&!samePair(preparedModern,modernPair(modernProbe())))return halt('Conversation evidence changed; draft preserved.');if(currentModern()&&!preparedModern)return halt('Current conversation not verified; draft preserved.');if(manualHostBlocked()||manualComposerHasAttachment(preparedEditor)||generating()||findEditor()!==preparedEditor||!matchesPrompt(preparedEditor,prepared))return halt('Chat draft changed. Inspect chat.');const b=sendButton();if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'){if(Date.now()>expiry)halt('Send control unavailable. Inspect draft.');return}baseActions=responseActions();baseA=countA();baseU=countU();baseModern=preparedModern;beforeResponse=responseSnapshot();if(remaining!==null){remaining--;finiteAttemptPrompt=normalizePrompt(prepared)}used++;stage='await';expiry=Date.now()+20000;b.click();loopStatus('Submitted continuation');return}

if(generating()){quiet=0;due=0;if(waitUntil!==null)waitUntil=performance.now()+optInWaitMs;loopStatus('Waiting for current response');return}
if(waitUntil!==null){
const left=waitUntil-performance.now();
if(left>0){loopStatus('Next prompt in '+Math.ceil(left/1000)+'s');return}
waitUntil=null;
}
const e=findEditor();if(!e){quiet=0;due=0;loopStatus('Waiting for chat editor (retrying)');return}if(currentModern()){preparedModern=modernPair(modernProbe());if(!preparedModern)return halt('Current response completion is unverified. Inspect chat; nothing sent.');}else preparedModern=null;
if(manualComposerHasAttachment(e))return halt('Attachment preserved; pause and inspect chat.');if(readEditor(e)){if(matchesPrompt(e,lc.prompt)){if(remaining!==null&&finiteAttemptPrompt===readEditor(e))return halt('Previous send is uncertain. Inspect the draft; no automatic retry.');prepared=lc.prompt;preparedEditor=e;stage='prepared';expiry=Date.now()+20000;loopStatus('Resuming matching continuation draft');return}return halt('Existing draft preserved. Use Clear chat draft, then resume.');}

if(!lc.prompt)return halt('Continuation instruction empty');if(!currentModern()&&!nativeSurface()&&!document.querySelector('[data-message-author-role="assistant"], [data-message-author-role="user"]'))return halt('Unknown conversation layout; inspect chat manually.');
prepared=lc.prompt;preparedEditor=e;
if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,prepared);e.dispatchEvent(new Event('input',{bubbles:true}))}else{if(!document.hasFocus())return halt('Return to this window to use contenteditable composer.');e.focus();document.execCommand('insertText',false,prepared);}
if(!matchesPrompt(e,prepared)){stage='verifyInsertion';expiry=Date.now()+5000;loopStatus('Waiting for editor update');return}
stage='prepared';expiry=Date.now()+20000;loopStatus('Preparing continuation');
}
let watchdogTimer=null;
function scheduleWatchdog(){
 if(watchdogTimer!==null){clearTimeout(watchdogTimer);watchdogTimer=null}
 if(active||minimalView.isOn())watchdogTimer=setTimeout(watchdogTick,active?750:1500);
}
function watchdogTick(){
 watchdogTimer=null;
 try{if(minimalView.isOn())minimalView.check(true);if(active&&competingCrystal())return halt('Another Crystal build is mounted. Disable it and reload.');if(active)loopTick()}catch(e){halt('Error: '+e.message)}finally{scheduleWatchdog()}
}
loopStatus('Stopped');

// BEGIN CRYSTAL MINIMAL NATIVE VIEW (beta.12)
const minimalView=(()=>{
 const MARK='data-crystal-minimal-root',NAVMARK='data-crystal-minimal-nav',STYLE='crystal-minimal-view-style-v01';
 const TRANSCRIPT='ol[data-conversation-transcript][role="list"]',ASSIST='li[data-message-role="assistant"]',USER='li[data-message-role="user"]',BODY='section[aria-label="DIL content"]',PROMPT='p[data-user-message-copy]',COMPLETE='data-message-complete';
 const UNSAFE='iframe,video,audio,object,embed,form,input,textarea,select,[contenteditable="true"],[role="alert"],[role="alertdialog"],[role="dialog"],[role="status"],[aria-live],dialog,[data-message-intervention],[data-testid*="rate-limit"],button:not([aria-label="Copy code"])';
 const CONFLICTS=['crystal-early-preview-style-v02','crystal-compact-reply-style-v01'];
 const t=$('crystalMinimalToggle'),reveal=$('crystalMinimalReveal'),status=$('crystalMinimalStatus');
 let on=false,transcript=null,form=null,nav=null,style=null,route='',obs=null,rootObs=null,scheduled=0,fullCheckPending=false,lastFullCheck=0;const dirtyTurns=new Set();
 const pathOK=p=>p==='/'||/^\/(?:c|uc)\/[a-z0-9-]{8,}\/?$/i.test(p);
 const css='ol['+MARK+'] > '+ASSIST+':has(> [data-message-attribution]):has(> [data-assistant-message-actions][data-message-actions]) '+BODY+':not([aria-live]):not([role=alert]):not([role=status]):not([role=dialog]):not(:is('+UNSAFE+')):not(:has('+UNSAFE+')):not(:focus-within),ol['+MARK+'] > '+USER+':has(> [data-message-attribution]) '+PROMPT+':not([aria-live]):not([role=alert]):not([role=status]):not(:is('+UNSAFE+')):not(:has(*)):not(:focus-within),nav['+NAVMARK+']:not(:is('+UNSAFE+')):not(:has([role="alert"],[role="status"],[aria-live],dialog,form,[aria-label*="log in" i],[aria-label*="sign in" i])):not(:focus-within){display:none!important}';
 const conflict=()=>CONFLICTS.some(id=>document.getElementById(id))||competingCrystal();
 const validTurn=child=>child.matches(USER+','+ASSIST)&&(!child.matches(ASSIST)||child.querySelectorAll(BODY).length<=1);
 const findSurface=(onlyDirty=null)=>{
  if(!pathOK(location.pathname)||conflict()||!window.CSS?.supports('selector(:has(*))'))return null;
  const roots=document.querySelectorAll(TRANSCRIPT), forms=document.querySelectorAll('form[data-mobile-composer]');
  if(roots.length!==1||forms.length!==1)return null;
  const r=roots[0],f=forms[0];
  if(r.contains(f)||f.contains(r)||f.querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length!==1||f.querySelectorAll('button[data-composer-submit]').length!==1)return null;
  for(const child of onlyDirty===null?r.children:onlyDirty){if(child.parentElement!==r||!validTurn(child))return null;}
  return {r,f};
 };
 const setText=(e,v)=>{if(e.textContent!==v)e.textContent=v};
 function reflect(message){
  setText(t,on?'Minimal view: On':'Minimal view: Off');t.setAttribute('aria-pressed',String(on));reveal.hidden=!on;
  if(message!==undefined)setText(status,message);if(modeSyncReady)syncMode();
 }
 function latest(){return transcript?.querySelector(':scope > '+ASSIST+':last-of-type')||[...transcript?.children||[]].reverse().find(e=>e.matches(ASSIST))||null}
 function count(sel){return on&&transcript?transcript.querySelectorAll(':scope > '+sel).length:0}
 function completeAfter(base){const l=latest();return on&&count(ASSIST)>base&&!!l?.hasAttribute(COMPLETE)}
 function incomplete(){const l=latest();return on&&!!l&&!l.hasAttribute(COMPLETE)}
 function updateStatus(){if(!on)return;const n=count(ASSIST),l=latest();reflect(n?(l?.hasAttribute(COMPLETE)?'Reply received · '+n:'Receiving reply…'):'Ready · no replies')}
 function selectedWithin(){const sel=window.getSelection?.();return !!(sel&&!sel.isCollapsed&&(transcript?.contains(sel.anchorNode)||transcript?.contains(sel.focusNode)||nav?.contains(sel.anchorNode)||nav?.contains(sel.focusNode)))}
 function disable(reason='Off'){
  if(active)halt('Minimal view changed. Resume manually.');
  // Unmount our own styles first; native markup and messages are untouched.
  on=false;obs?.disconnect();rootObs?.disconnect();obs=rootObs=null;
  if(scheduled)clearTimeout(scheduled);scheduled=0;fullCheckPending=false;dirtyTurns.clear();
  transcript?.removeAttribute(MARK);nav?.removeAttribute(NAVMARK);style?.remove();style=null;transcript=form=nav=null;route='';
  window.removeEventListener('popstate',check);window.removeEventListener('hashchange',check);document.removeEventListener('selectionchange',selectionChanged);
  if(active)halt('Minimal view changed. Resume manually.');
  reflect(reason);scheduleWatchdog();
 }
 function selectionChanged(){if(on&&selectedWithin())disable('Selection preserved; normal view restored.')}
 function check(light=false,onlyDirty=null){
  if(!on)return false;
  if(light===true&&performance.now()-lastFullCheck>=5000){light=false;onlyDirty=null}
  if(light!==true&&onlyDirty===null)lastFullCheck=performance.now();
  const next=light===true?{r:transcript,f:form}:findSurface(onlyDirty);
  if(!next||next.r!==transcript||next.f!==form||!transcript?.isConnected||!form?.isConnected||conflict()||!host.isConnected||!style?.isConnected||style.sheet?.disabled||document.getElementById(STYLE)!==style){disable('Page changed; normal view restored.');return false}
  if(location.pathname!==route){
   if(route==='/'&&pathOK(location.pathname)&&location.pathname!=='/')route=location.pathname;
   else{disable('New conversation; enable again.');return false}
  }
  if(selectedWithin()){disable('Selection preserved; normal view restored.');return false}
  return true;
 }
 function queue(full=true){if(!on)return;if(full)fullCheckPending=true;if(scheduled)return;scheduled=setTimeout(()=>{scheduled=0;const batch=fullCheckPending?null:[...dirtyTurns];fullCheckPending=false;dirtyTurns.clear();if(check(false,batch))updateStatus()},120)}
 function markDirty(records){
  let full=false;
  for(const record of records){
   let target=record.target.nodeType===1?record.target:record.target.parentElement;
   if(!target||target===transcript||!transcript.contains(target)){full=true;continue}
   while(target&&target.parentElement!==transcript)target=target.parentElement;
   if(!target){full=true;continue}
   dirtyTurns.add(target);
  }
  queue(full);
 }
 function enable(){
  if(on)return;
  if(manualPending){reflect('Wait for the pending manual send.');return}if(offscreenView.isOn()){reflect('Turn off offscreen rendering first.');return}
  const s=findSurface();
  if(!s){reflect('Unsupported page, or disable standalone Compact Reply.');return}
  if(document.getElementById(STYLE)||s.r.hasAttribute(MARK)){reflect('Another minimal view is present. Reload.');return}
  transcript=s.r;form=s.f;route=location.pathname;lastFullCheck=performance.now();
  const ns=document.querySelectorAll('nav[aria-label="Sidebar shortcuts"]');
  nav=ns.length===1&&!ns[0].contains(form)&&!ns[0].contains(transcript)?ns[0]:null;
  if(selectedWithin()||transcript.contains(document.activeElement)){transcript=form=nav=null;route='';reflect('Finish selecting or interacting with the chat first.');return}
  style=document.createElement('style');style.id=STYLE;style.textContent=css;(document.head||document.documentElement).append(style);
  if(!style.sheet){style.remove();style=null;transcript=form=nav=null;route='';reflect('Styles unavailable; normal view unchanged.');return}
  if(active)halt('Minimal view enabled; resume manually.');
  on=true;transcript.setAttribute(MARK,'');if(nav)nav.setAttribute(NAVMARK,'');
  // Browser CSS targets new recognized bodies before first paint; unknown bodies remain visible.
  rootObs=new MutationObserver(markDirty);
  rootObs.observe(transcript,{childList:true,subtree:true,attributes:true,attributeFilter:[COMPLETE,'data-message-role','role','aria-label','aria-live','data-message-attribution','data-assistant-message-actions','data-message-actions']});
  obs=new MutationObserver(records=>{if(records.some(r=>!transcript.contains(r.target)&&([...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(!transcript.isConnected||!form.isConnected||!style?.isConnected||n.matches?.(TRANSCRIPT+',form[data-mobile-composer],#'+STYLE)||n.querySelector?.(TRANSCRIPT+',form[data-mobile-composer]'))))))queue()});
  obs.observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('popstate',check);window.addEventListener('hashchange',check);document.addEventListener('selectionchange',selectionChanged);
  // Detect blocked CSS on a known, non-interactive body before claiming mode is enabled.
  const plain=[...transcript.querySelectorAll(':scope > '+ASSIST+' '+BODY)].find(b=>b.closest(ASSIST)?.querySelector(':scope > [data-assistant-message-actions][data-message-actions]')&&b.closest(ASSIST)?.querySelector(':scope > [data-message-attribution]')&&!b.matches(UNSAFE)&&!b.querySelector(UNSAFE)&&!b.matches(':focus-within'));
  if(plain&&getComputedStyle(plain).display!=='none'){disable('Styles unavailable; normal view restored.');return}
  updateStatus();scheduleWatchdog();
 }
 t.addEventListener('click',e=>{if(e.isTrusted)changeMode(on?'optimized':'loop')});reveal.addEventListener('click',e=>{if(e.isTrusted)changeMode('optimized')});
 reflect('Reveal the original before copying or archiving.');
 return {isOn:()=>on,enable,disable,check,countA:()=>count(ASSIST),countU:()=>count(USER),snapshot:()=>{const l=latest();return count(ASSIST)+':'+count(USER)+':'+(l?.hasAttribute(COMPLETE)?'complete':'pending')},completeAfter,incomplete};
})();
// END CRYSTAL MINIMAL NATIVE VIEW

// Keep the loop's original conflict interface; Light owns rollback and scheduling.
const offscreenView={isOn:()=>!!lightPerformance?.rendering(),disable:reason=>lightPerformance?.restoreRender(reason)};
/* Crystal Conversation Recovery 0.3.0-beta.1 adapter.
 * Original IIFE preserved verbatim, standalone metadata omitted.
 * Call mountCrystalRecovery only when the user enables/selects recovery.
 * No session read or download is triggered by mounting/opening.
 */
function mountCrystalRecovery(mount) {
  if (!mount || typeof mount.append !== 'function' || typeof mount.querySelector !== 'function') return {ok:false, status:'Recovery mount unavailable.'};
  const recoveryId='crystal-conversation-recovery-structured';
  if (mount.querySelector('#'+recoveryId)) return {ok:true, status:'Recovery ready. Choose an export.'};
  if (document.getElementById(recoveryId)) return {ok:false, status:'Separate Recovery already active. Disable that script and reload before enabling unified Recovery.'};
  try {
(()=>{'use strict';
const VERSION='0.3.0-beta.1',LIMIT=48*1024*1024,enc=new TextEncoder();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function routeId(path){const m=/^(?:\/g\/[^/]+)?\/c\/([^/]+)\/?$/.exec(path);return m&&UUID.test(m[1])?m[1]:null;}
function visible(m){return !!m&&['assistant','user'].includes(m.author?.role)&&(!m.channel||m.channel==='final')&&m.metadata?.is_visually_hidden_from_conversation!==true&&['text','multimodal_text','code'].includes(m.content?.content_type);}
const safe=s=>String(s??'').replace(/[^a-z0-9_-]/gi,'_').slice(0,90)||'unknown';
function pick(input,id,allowMissingId=false){if(!UUID.test(id))throw Error('Open a regular ChatGPT conversation.');const a=Array.isArray(input)?input:Array.isArray(input?.conversations)?input.conversations:[input?.conversation??input];const match=a.filter(x=>x&&[x.id,x.conversation_id].filter(Boolean).includes(id));if(match.length!==1){if(allowMissingId&&a.length===1&&a[0]&&!a[0].id&&!a[0].conversation_id&&a[0].mapping)return a[0];throw Error('The selected conversation ID was not found exactly once.');}return match[0];}
function fences(text){
 const lines=text.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g)||[],out=[];let current=null;
 for(const line of lines){if(!line)continue;const naked=line.replace(/\r?\n$|\r$/,'');if(!current){const m=/^ {0,3}(`{3,}|~{3,})([^\r\n]*)$/.exec(naked);if(m)current={ch:m[1][0],length:m[1].length,language:m[2].trim().split(/\s+/)[0],text:''};continue;}
  const end=/^ {0,3}(`{3,}|~{3,})\s*$/.exec(naked);
  if(end&&end[1][0]===current.ch&&end[1].length>=current.length){out.push(current);current=null;}else current.text+=line;
 }
 return {blocks:out,unclosed:current?1:0};
}
const EXT={html:'html.txt',htm:'html.txt',svg:'svg.txt',js:'js',javascript:'js',typescript:'ts',ts:'ts',tsx:'tsx',jsx:'jsx',css:'css',json:'json',python:'py',py:'py',xml:'xml',sql:'sql',sh:'sh',bash:'sh',text:'txt',dil:'dil.txt'};
function collectConversation(input,id,allBranches=true,allowMissingId=false){
 const c=pick(input,id,allowMissingId), map=c.mapping;
 if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).length>50000)throw Error('Conversation mapping missing or too large.');
 const nodes=Object.entries(map),activeKeys=[],visited=new Set();let cur=c.current_node;
 if(typeof cur!=='string'||!map[cur])throw Error('Active branch was not found.');
 while(cur){if(visited.has(cur)||!map[cur])throw Error('Broken or cyclic active branch.');visited.add(cur);activeKeys.push(cur);cur=map[cur].parent??null;}
 activeKeys.reverse();const selected=allBranches?nodes:activeKeys.map(k=>[k,map[k]]);
 const allowedNodes=new Set(selected.filter(([_,n])=>visible(n?.message)).map(([k])=>k));
 const messages=[],sources=[];let objectsNotExported=0,unclosedFences=0,attachmentRefs=0,unmatchedAppBlocks=0;
 function add(mid,kind,text,index,ext){if(typeof text!=='string'||!text.trim())return;const base='source/'+safe(mid)+'-'+String(index).padStart(3,'0')+'-'+kind+'.'+ext;sources.push({messageId:mid,kind,path:base,text});}
 function parentOf(key){let p=map[key]?.parent,seen=new Set();while(p&&!allowedNodes.has(p)){if(seen.has(p)||!map[p])return null;seen.add(p);p=map[p].parent;}return p||null;}
 for(const [key,n] of selected){const m=n?.message;if(!visible(m))continue;const mid=String(m.id||key),parts=Array.isArray(m.content.parts)?m.content.parts:typeof m.content.text==='string'?[m.content.text]:[];
 const strings=parts.flatMap((p,i)=>typeof p==='string'?[{index:i,text:p}]:[]);objectsNotExported+=parts.length-strings.length;
 const refs=Array.isArray(m.metadata?.attachments)?m.metadata.attachments:[];attachmentRefs+=refs.length;
 const msg={nodeId:key,messageId:mid,parentNodeId:parentOf(key),role:m.author.role,createdAt:typeof m.create_time==='number'?m.create_time:null,contentType:m.content.content_type,parts:strings,hasNativeDIL:!!m.metadata?.model_dil_v2,attachmentCount:refs.length,unexportedNonTextParts:parts.length-strings.length};
 messages.push(msg);if(m.author.role!=='assistant')continue;let count=0;
 for(const p of strings){const t=p.text;
  if((msg.hasNativeDIL||/\{@body\b|\bDIL\.useState\s*\(/.test(t))&&/<(?:box|row|svg|text|title|caption|pressable|column|card|segmented-control)\b/i.test(t))add(mid,'dil-part',t,++count,'dil.txt');
  const f=fences(t);unclosedFences+=f.unclosed;
  for(const b of f.blocks){const ext=EXT[b.language.toLowerCase()]||'txt';add(mid,'fenced-code',b.text,++count,ext);}
  if(m.content.content_type==='code'&&!f.blocks.length)add(mid,'code-content',t,++count,EXT[String(m.content.language||'').toLowerCase()]||'txt');
  // Plain SVG is an asset, not proof of a whole interactive source.
  if(!f.blocks.length&&!msg.hasNativeDIL&&!/\{@body\b|DIL\.useState/.test(t)){
    for(const match of t.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi))add(mid,'svg-fragment',match[0],++count,'svg.txt');
  }
 }
 const appIds=new Set();for(const p of strings)for(const tag of p.text.matchAll(/<AppBlock\b[^>]*>/gi)){const idMatch=/\bapp_block_id\s*=\s*(["'])([^"']+)\1/i.exec(tag[0]);if(idMatch)appIds.add(idMatch[2]);}
 const exportedApps=new Set();
 for(const ref of Array.isArray(m.metadata?.content_references)?m.metadata.content_references:[]){const d=ref?.data; if(ref?.type==='client_defined_widget'&&typeof d?.app_block_id==='string'&&appIds.has(d.app_block_id)&&typeof d.content==='string'&&d.content.trim()&&String(d.language||'html').toLowerCase()==='html'&&!exportedApps.has(d.app_block_id)){add(mid,'appblock-html',d.content,++count,'html.txt');exportedApps.add(d.app_block_id);}}
 unmatchedAppBlocks+=appIds.size-exportedApps.size;
 }
 if(!messages.length)throw Error('No accessible visible conversation messages.');
 const active=activeKeys.filter(k=>allowedNodes.has(k));
 return {conversationId:id,title:typeof c.title==='string'?c.title:'ChatGPT conversation',allBranches,active,messages,sources,counts:{visibleMessages:messages.length,activeMessages:active.length,omittedNodes:selected.length-messages.length,objectsNotExported,attachmentRefs,unclosedFences,unmatchedAppBlocks}};
}
async function digest(value){const b=enc.encode(value);const h=globalThis.crypto?.subtle;return {bytes:b.length,sha256:h?Array.from(new Uint8Array(await h.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join(''):null};}
async function makeArchive(s,sourceOnly){const entries=[],idx=[];
 for(const x of s.sources){entries.push([x.path,x.text]);idx.push({path:x.path,kind:x.kind,messageId:x.messageId,...await digest(x.text),classification:'original available string or block slice; complete artifact unverified'});}
 // Source-only contains source candidates and IDs, never the unrelated conversation text.
 if(!sourceOnly){const {sources,...conversation}=s;entries.push(['conversation.json',JSON.stringify(conversation,null,2)]);const byId=new Map(s.messages.map(m=>[m.nodeId,m]));const text=s.active.map(n=>byId.get(n)).filter(Boolean).map(m=>'## '+m.role+' · '+m.messageId+'\n\n'+m.parts.map(p=>p.text).join('\n')).join('\n\n---\n\n');entries.push(['active-branch.md',text]);}
 entries.push(['source-index.json',JSON.stringify({conversationId:s.conversationId,sources:idx},null,2)]);
 const receipt={version:VERSION,mode:sourceOnly?'source-only':'conversation',scope:s.allBranches?'selected conversation, all available visible branches':'selected conversation, active visible branch',conversationId:s.conversationId,counts:s.counts,sourceCandidates:idx.length,verifiedCompleteArtifacts:0,excluded:'system and hidden/non-final messages; nontext part contents; unrelated conversations; session data; attachments themselves',warning:'Source candidates may include rendered markup or partial text. Missing source is not proof of deletion. No binary attachments downloaded. All raw source saved as inert files; inspect before reuse.'};
 entries.push(['recovery-report.json',JSON.stringify(receipt,null,2)]);
 const manifest=[];for(const [path,text] of entries)manifest.push({path,...await digest(text)});
 entries.push(['manifest.json',JSON.stringify({version:VERSION,entries:manifest},null,2)]);
 return entries;
}
// One click, one same-origin session check and one selected conversation request.
// Session credentials remain ephemeral, never persisted, logged, or put into an archive.
async function fetchCurrent(f,id,signal){
 if(!UUID.test(id))throw Error('Invalid conversation ID.');
 const opts={credentials:'same-origin',cache:'no-store',redirect:'error',signal};
 const sr=await f('/api/auth/session',opts);if(!sr.ok)throw Error('Session unavailable (HTTP '+sr.status+'). Import a selected export instead.');
 const session=await sr.json();const headers={Accept:'application/json'};
 if(typeof session.accessToken==='string'&&session.accessToken)headers.Authorization='Bearer '+session.accessToken;
 const r=await f('/backend-api/conversation/'+id,{...opts,headers});if(!r.ok)throw Error('Conversation unavailable (HTTP '+r.status+'). No retry or alternate account attempted. Import JSON instead.');
 const data=await r.json(),c=data?.conversation??data;return c;
}
function crc32(arr){let c=0xffffffff;for(const x of arr){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function header(n){const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,s:(i,x)=>v.setUint16(i,x,true),l:(i,x)=>v.setUint32(i,x,true)};}
function zip(entries){
  if(entries.length>4096)throw Error('Too many files. Try a smaller set.');
  const local=[],central=[],seen=new Set();
  let at=0,size=0;
  for(const [path,value] of entries){
    if(typeof path!=='string'||path.startsWith('/')||/[\\\x00-\x1f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Unsafe file name.');
    const folded=path.toLowerCase();if(seen.has(folded))throw Error('Duplicate file name.');seen.add(folded);
    const name=enc.encode(path), a=typeof value==='string'?enc.encode(value):value;
    if(a.byteLength+at>LIMIT)throw Error('Backup exceeds 48 MiB. Remove some selected files and retry.');
    const crc=crc32(a),h=header(30),q=header(46);
    h.l(0,0x04034b50);h.s(4,20);h.s(6,0x800);h.s(12,33);h.l(14,crc);h.l(18,a.length);h.l(22,a.length);h.s(26,name.length);
    q.l(0,0x02014b50);q.s(4,20);q.s(6,20);q.s(8,0x800);q.s(14,33);q.l(16,crc);q.l(20,a.length);q.l(24,a.length);q.s(28,name.length);q.l(42,at);
    local.push(h.b,name,a);central.push(q.b,name);
    at+=30+name.length+a.length;size+=46+name.length;
  }
  if(at+size+22>LIMIT)throw Error('Backup exceeds 48 MiB.');
  const z=header(22);z.l(0,0x06054b50);z.s(8,entries.length);z.s(10,entries.length);z.l(12,size);z.l(16,at);
  return new Blob([...local,...central,z.b],{type:'application/zip'});
}

if(typeof document==='undefined'){if(typeof module==='object')module.exports={routeId,collectConversation,makeArchive,fetchCurrent,zip,fences};return;}
if(location.origin!=='https://chatgpt.com'||window.top!==window||document.getElementById('crystal-conversation-recovery-structured'))return;
const host=document.createElement('div');host.id='crystal-conversation-recovery-structured';document.body.append(host);const sh=host.attachShadow({mode:'open'});
sh.innerHTML='<style>:host{position:fixed;bottom:5rem;left:1rem;z-index:2147483645;color:#dce9de;font:15px/1.5 system-ui}section{max-width:min(22rem,calc(100vw - 3rem));max-height:65vh;overflow:auto;background:#172a21;border:1px solid #779680;padding:1rem;border-radius:.65rem;margin-bottom:.35rem}section[hidden]{display:none}button{font:inherit;color:inherit;background:#2b4837;border:1px solid #779680;padding:.7rem;border-radius:.5rem;margin:.25rem 0;min-height:44px;cursor:pointer}button:disabled{opacity:.55}button:focus-visible{outline:2px solid white}label{display:block}p{margin:.4rem 0}#status{overflow-wrap:anywhere}#panel button{display:block;width:100%}</style><section id="panel" hidden><strong>Crystal Conversation Recovery · Beta 1</strong><p>Current regular ChatGPT chat only. Local download; no uploads or background tracking.</p><label><input type="checkbox" id="branches" checked> Include all available branches of this conversation</label><button id="full">Download entire conversation</button><button id="source">Download all source code only</button><details><summary>Import conversation JSON instead</summary><input type="file" id="import" accept=".json,application/json"><p>Use a JSON export containing this exact conversation if direct access is unavailable.</p></details><p id="status" role="status">No capture started.</p></section><button id="open" aria-expanded="false" aria-controls="panel">Crystal Recovery</button>';
const $=id=>sh.getElementById(id),panel=$('panel'),open=$('open'),status=$('status'),full=$('full'),source=$('source'),input=$('import');let openedRoute=null;
open.onclick=()=>{panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){openedRoute=location.pathname;input.value='';status.textContent=routeId(openedRoute)?'Ready. Choose one export.':'Open a regular ChatGPT conversation first.';}};
sh.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;open.setAttribute('aria-expanded','false');open.focus();}});
async function download(sourceOnly){
 const target=location.pathname,id=routeId(target);if(!id){status.textContent='Open a regular ChatGPT conversation (not Dot or shared preview).';return;}
 if(openedRoute!==target){input.value='';openedRoute=target;status.textContent='Chat changed. Review and press the export button again.';return;}
 full.disabled=source.disabled=true;let timer;try{
 const picked=input.files[0];let data,via;
 if(picked){if(picked.size>250*1024*1024)throw Error('JSON file exceeds pilot safety limit. Select one conversation shard.');data=JSON.parse(await picked.text());via='imported JSON';}
 else{status.textContent='Reading this selected conversation…';const controller=new AbortController();timer=setTimeout(()=>controller.abort(),45000);data=await fetchCurrent(window.fetch.bind(window),id,controller.signal);via='current chat response';}
 if(location.pathname!==target)throw Error('Chat changed during capture. Nothing downloaded.');
 const s=collectConversation(data,id,$('branches').checked,!picked);const entries=await makeArchive(s,sourceOnly);
 if(location.pathname!==target)throw Error('Chat changed before download. Nothing downloaded.');
 const url=URL.createObjectURL(zip(entries)),a=document.createElement('a');a.href=url;a.download='crystal-'+(sourceOnly?'source':'conversation')+'-'+id.slice(0,8)+'-'+Date.now()+'.zip';a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 status.textContent='Download requested from '+via+': '+s.counts.visibleMessages+' accessible messages · '+s.sources.length+' source candidates. '+(s.sources.length?'Completeness unverified.':'No source found; see report.')+' No upload.';
 }catch(e){status.textContent=e?.name==='AbortError'?'Request timed out. Import conversation JSON instead.':String(e?.message||'Export failed.');}finally{clearTimeout(timer);full.disabled=source.disabled=false;}}
full.onclick=()=>download(false);source.onclick=()=>download(true);
})();

    const recoveryHost=document.getElementById(recoveryId);
    if (!recoveryHost) return {ok:false, status:'Recovery unavailable in this context. Use the standalone fallback.'};
    // Move the complete original host, including its shadow tree/listeners; leave extraction/export behavior untouched.
    Object.assign(recoveryHost.style,{position:'static',inset:'auto',zIndex:'auto',display:'block',color:'inherit',font:'inherit'});
    mount.append(recoveryHost);
    return {ok:true, status:'Recovery ready. Choose an export.'};
  } catch (_) {
    const failedHost=document.getElementById(recoveryId);
    if (failedHost) failedHost.remove();
    return {ok:false,status:'Recovery initialization failed. Use the standalone fallback.'};
  }
}

/* Crystal unified test widget — diagnostic module, not a standalone userscript.
 * No URLs, conversation text, raw user agent, account identifiers, DOM snapshots,
 * credentials, error messages, clipboard values, storage, or network reads/writes.
 * Resource Timing aggregates are collected only on a trusted diagnostic download.
 */
function createCrystalDiagnostics({version,readState,readResourceSummary,onReset}={}){
  const FEATURES=Object.freeze(['mode','quiet','offscreen','compact','earlyPreview','minimal','keyboard','recovery','resourceCensus','delay','manualContinue','loop','mailbox','widget','diagnostics','safeReset']);
  const CODES=Object.freeze(['initialized','enabled','disabled','activated','deactivated','unavailable','blocked','failed','restored','started','paused','stopped','completed','reset','downloadRequested','unsupported','pendingReload']);
  const MODES=Object.freeze(['optimized','loop']);
  const MAX_EVENTS=60,CAP=1000;
  const GROUPS=Object.freeze(['Scripts','Images','Fetch / XHR','CSS / link initiated','Audio / video','Frames','Other']);
  const TYPES=Object.freeze({script:0,img:1,image:1,fetch:2,xmlhttprequest:2,css:3,link:3,audio:4,video:4,iframe:5,frame:5});
  const NUM_KEYS=Object.freeze(['entries','positiveTransfer','zeroTransferReportedWithBody','unknownTransfer','reportedTransferBytes','reportedEncodedBytes','reportedDecodedBytes','positiveBodyEntries','unreportedOrEmptyBodyEntries']);
  const integer=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
  const versionSafe=typeof version==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}(?:-beta\.\d{1,4})?$/.test(version)?version:'unknown';
  let sequence=0; const events=[];
  function record(feature,code){
    if(!FEATURES.includes(feature)||!CODES.includes(code))return false;
    events.push({sequence:++sequence,feature,code});
    if(events.length>MAX_EVENTS)events.shift();
    return true;
  }
  function state(){
    const out={mode:'unknown',toggles:{}};
    try {
      const s=typeof readState==='function'?readState():null;
      if(MODES.includes(s?.mode))out.mode=s.mode;
      for(const key of FEATURES){
        if(typeof s?.toggles?.[key]==='boolean')out.toggles[key]=s.toggles[key];
      }
    }catch{record('diagnostics','failed')}
    return out;
  }
  function browser(){
    let family='unknown',major=null;
    try{
      const ua=typeof navigator?.userAgent==='string'?navigator.userAgent:'';
      const match=ua.match(/(?:EdgA|Edg|Edge)\/(\d{1,4})(?:\.| |$)/i);
      const gecko=ua.match(/(?:Firefox|FxiOS)\/(\d{1,4})(?:\.| |$)/i);
      const blink=ua.match(/(?:Chrome|CriOS|Chromium)\/(\d{1,4})(?:\.| |$)/i);
      const webkit=ua.match(/Version\/(\d{1,4})(?:\.| |$)/i);
      if(match){family='edge';major=Number(match[1])}
      else if(gecko){family='firefox';major=Number(gecko[1])}
      else if(blink){family='chromium';major=Number(blink[1])}
      else if(/Safari\//.test(ua)&&webkit){family='safari';major=Number(webkit[1])}
    }catch{}
    let offscreenStyle=false;
    try{offscreenStyle=typeof CSS!=='undefined'&&Boolean(CSS.supports?.('content-visibility','auto'))}catch{}
    return {family,major,capabilities:{mutationObserver:typeof MutationObserver!=='undefined',resizeObserver:typeof ResizeObserver!=='undefined',resourceTiming:typeof performance!=='undefined'&&typeof performance.getEntriesByType==='function',offscreenStyle,blobDownload:typeof Blob!=='undefined'&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'}};
  }
  function metric(){
    return Object.fromEntries([...NUM_KEYS.map(k=>[k,0]),['overflow',false]]);
  }
  function add(row,key,n){
    if(!integer(n)||n===0)return;
    const next=row[key]+n;
    if(!Number.isSafeInteger(next)){row[key]=Number.MAX_SAFE_INTEGER;row.overflow=true}else row[key]=next;
  }
  function accrue(row,e){
    const t=e?.transferSize,b=e?.encodedBodySize,d=e?.decodedBodySize;
    const body=(integer(b)&&b>0)||(integer(d)&&d>0);
    row.entries++;
    if(integer(t)&&t>0)row.positiveTransfer++;
    else if(t===0&&body)row.zeroTransferReportedWithBody++;
    else row.unknownTransfer++;
    if(body)row.positiveBodyEntries++;else row.unreportedOrEmptyBodyEntries++;
    add(row,'reportedTransferBytes',t);add(row,'reportedEncodedBytes',b);add(row,'reportedDecodedBytes',d);
  }
  function boundedResourceSample(entries){
    if(!Array.isArray(entries))return {available:false};
    const rows=GROUPS.map(category=>({category,...metric()})),totals=metric();
    for(const e of entries.slice(-CAP)){
      const t=e?.initiatorType;
      const i=typeof t==='string'&&Object.prototype.hasOwnProperty.call(TYPES,t)?TYPES[t]:6;
      accrue(rows[i],e);accrue(totals,e);
    }
    return {available:true,availableEntries:entries.length,sampleLimit:CAP,omittedBySampleLimit:Math.max(0,entries.length-CAP),rows,totals};
  }
  function cleanMetric(input){
    const out={};
    for(const key of NUM_KEYS)if(integer(input?.[key]))out[key]=input[key];
    if(typeof input?.overflow==='boolean')out.overflow=input.overflow;
    return out;
  }
  function sanitizeCensus(input){
    if(input?.available!==true)return {available:false};
    const out={available:true};
    for(const key of ['availableEntries','sampleLimit','omittedBySampleLimit'])if(integer(input[key]))out[key]=input[key];
    if(input.totals&&typeof input.totals==='object')out.totals=cleanMetric(input.totals);
    if(Array.isArray(input.rows)){
      out.rows=GROUPS.map(category=>{
        const first=input.rows.slice(0,20).find(row=>row?.category===category);
        return first?{category,...cleanMetric(first)}:null;
      }).filter(Boolean);
    }
    return out;
  }
  function resource(){
    try{
      if(typeof readResourceSummary==='function')return sanitizeCensus(readResourceSummary());
      return sanitizeCensus(boundedResourceSample(performance.getEntriesByType('resource')));
    }catch{return {available:false}}
  }
  function snapshot(){
    return {schema:'crystal-diagnostics-v1',version:versionSafe,browser:browser(),state:state(),
      resourceTiming:resource(),eventBuffer:{capacity:MAX_EVENTS,dropped:Math.max(0,sequence-events.length),events:events.map(row=>({...row}))},
      limitations:['Resource Timing covers retained browser entries, not complete network usage or RAM/CPU.',
        'Zero or unavailable transfer sizes are not proof of zero cost.',
        'Activation reports describe the widget, not verified live-site behavior.',
        'The ZIP contains no conversation content, URLs, identifiers, raw errors or credentials.']};
  }
  function ascii(s){
    const out=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if(c>127)throw Error('NON_ASCII');out[i]=c}
    return out;
  }
  function crc32(bytes){
    let crc=0xffffffff;
    for(let i=0;i<bytes.length;i++){
      crc^=bytes[i];
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return (crc^0xffffffff)>>>0;
  }
  // One small uncompressed PKZIP entry. No local file paths or timestamp metadata.
  function buildArchive(report){
    const name=ascii('crystal-diagnostics.json'),data=ascii(JSON.stringify(report,null,2)+'\n'),crc=crc32(data);
    if(data.length>128000)throw Error('ZIP_SIZE');
    const local=30+name.length+data.length,central=46+name.length,bytes=new Uint8Array(local+central+22);
    const view=new DataView(bytes.buffer);
    const u16=(offset,value)=>view.setUint16(offset,value,true);
    const u32=(offset,value)=>view.setUint32(offset,value,true);
    u32(0,0x04034b50);u16(4,20);u16(6,0);u16(8,0);
    u16(10,0);u16(12,33);u32(14,crc);u32(18,data.length);u32(22,data.length);u16(26,name.length);u16(28,0);
    bytes.set(name,30);bytes.set(data,30+name.length);
    let c=local;
    u32(c,0x02014b50);u16(c+4,20);u16(c+6,20);u16(c+8,0);u16(c+10,0);
    u16(c+12,0);u16(c+14,33);u32(c+16,crc);u32(c+20,data.length);u32(c+24,data.length);u16(c+28,name.length);
    u16(c+30,0);u16(c+32,0);u16(c+34,0);u16(c+36,0);u32(c+38,0);u32(c+42,0);
    bytes.set(name,c+46);c=local+central;
    u32(c,0x06054b50);u16(c+4,0);u16(c+6,0);u16(c+8,1);u16(c+10,1);u32(c+12,central);u32(c+16,local);u16(c+20,0);
    return bytes;
  }
  function download(event){
    if(event?.isTrusted!==true)return {ok:false,message:'Use the diagnostic download button.'};
    let uri=null,anchor=null;
    try{
      record('diagnostics','downloadRequested');
      const bytes=buildArchive(snapshot());
      uri=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
      anchor=document.createElement('a');anchor.download='Crystal-Diagnostics.zip';anchor.href=uri;
      document.body.append(anchor);anchor.click();
      return {ok:true,message:'Diagnostic ZIP download requested. Check Downloads.'};
    }catch{
      record('diagnostics','failed');
      return {ok:false,message:'Diagnostic download failed. Try a screenshot or retry in the active window.'};
    }finally{
      try{anchor?.remove()}catch{}
      if(uri)try{setTimeout(()=>{try{URL.revokeObjectURL(uri)}catch{}},1500)}catch{try{URL.revokeObjectURL(uri)}catch{}}
    }
  }
  function reset(event){
    if(event?.isTrusted!==true)return {ok:false,message:'Use the safe reset button.'};
    try{
      if(typeof onReset==='function'&&onReset()===true){
        record('safeReset','reset');
        return {ok:true,message:'Loop stopped and default view restored. Re-enable tools individually.'};
      }
    }catch{}
    record('safeReset','failed');
    return {ok:false,message:'Reset incomplete. Disable this script in your userscript manager and reload.'};
  }
  function bind({downloadButton,resetButton,status}={}){
    const show=result=>{if(status)status.textContent=result.message;};
    const dl=e=>show(download(e)),rs=e=>show(reset(e));
    downloadButton?.addEventListener('click',dl);resetButton?.addEventListener('click',rs);
    return ()=>{downloadButton?.removeEventListener('click',dl);resetButton?.removeEventListener('click',rs)};
  }
  return Object.freeze({record,download,reset,bind,recent:()=>events.slice(-12).map(x=>({...x}))});
}


// Plan once, on explicit activation. Never walk the page indefinitely.
// Prefer one whole old reply when eligible; otherwise select disjoint static children.
function planHeavyRenderTargets(body,{inspect,children,max=8,budget=64}){
 const out=[],queue=[{node:body,depth:0}],seen=new Set();let probes=0;
 while(queue.length&&out.length<max&&probes<budget){
  const {node,depth}=queue.shift();if(!node||seen.has(node))continue;seen.add(node);probes++;
  const target=inspect(node,depth===0?'old-body':'heavy-block');if(target){out.push(target);continue}
  if(depth>=4)continue;
  for(const child of children(node)){if(queue.length+probes>=budget)break;queue.push({node:child,depth:depth+1})}
 }
 return out;
}

function createRenderMode(d,w){
 const HOST='main [data-mcp-app-scroll-host][data-app-action-timeline-scroll]',WRAP='[data-virtualized-turn]',ASSIST='[data-chatgpt-assistant-response][data-final-response]',BODY='[data-response-body]',DIL='[data-dil-response]',MARK='data-crystal-light-render';
 const UNSAFE='a,button,input,textarea,select,form,iframe,img,picture,source,video,audio,canvas,svg,math,object,embed,details,dialog,[contenteditable],[tabindex],[role="button"],[role="link"],[role="img"],[role="menuitem"],[role="alert"],[role="status"],[role="dialog"],[role="alertdialog"],[aria-live],[aria-busy="true"],[aria-expanded],[aria-controls],[data-message-intervention],[data-is-streaming="true"]';
 let sheet=null,marked=[],obs=null,resizeObs=null,route='',reading=null,reason='Off';
 const one=(root,sel)=>{const a=root?.querySelectorAll(sel);return a?.length===1?a[0]:null};
 const routeOK=()=>w.location.origin==='https://chatgpt.com'&&/^\/(?:c|uc)\/[^/]+\/?$/.test(w.location.pathname);
 const css=e=>w.getComputedStyle(e);const number=x=>Number.parseFloat(x)||0;
 function viewport(s){const v=w.visualViewport||{},r=s===d.scrollingElement?{top:0,bottom:w.innerHeight,left:0,right:w.innerWidth}:s.getBoundingClientRect();return{top:Math.max(r.top,v.offsetTop||0),bottom:Math.min(r.bottom,(v.offsetTop||0)+(v.height||w.innerHeight)),left:Math.max(r.left,v.offsetLeft||0),right:Math.min(r.right,(v.offsetLeft||0)+(v.width||w.innerWidth))}}
 function scrolling(e){for(let p=e.parentElement,n=0;p&&n++<16;p=p.parentElement){if(/^(auto|scroll|overlay)$/.test(css(p).overflowY)&&p.scrollHeight>p.clientHeight+2)return p}return d.scrollingElement}
 function capture(s){if(!s?.isConnected)return null;const v=viewport(s),top=s.scrollTop,gap=s.scrollHeight-s.clientHeight-top;if(top<=2)return{s,top,gap,mode:'top'};if(gap<=2)return{s,top,gap,mode:'bottom'};const anchor=d.elementFromPoint(Math.max(v.left+4,Math.min(v.right-4,(v.left+v.right)/2)),Math.max(v.top+4,Math.min(v.bottom-4,(v.top+v.bottom)/2)));if(!anchor?.isConnected)return null;return{s,top,gap,anchor,anchorY:anchor.getBoundingClientRect().top,mode:'element'}}
 function drift(a){if(!a?.s?.isConnected)return Infinity;if(a.mode==='top')return Math.abs(a.s.scrollTop-a.top);if(a.mode==='bottom')return Math.abs(a.s.scrollHeight-a.s.clientHeight-a.s.scrollTop-a.gap);return a.anchor?.isConnected?Math.abs(a.anchor.getBoundingClientRect().top-a.anchorY):Infinity}
 // No forced scroll or nested-scroll writes: if invalid geometry, remove our style immediately.
 function stop(why='Native view restored.'){const current=marked;marked=[];try{obs?.disconnect()}catch{}obs=null;try{resizeObs?.disconnect()}catch{}resizeObs=null;try{sheet?.remove()}catch{}sheet=null;for(const {b,token} of current){try{if(b.getAttribute(MARK)===token)b.removeAttribute(MARK)}catch{}}for(const k of ['resize','popstate','hashchange','pagehide','pageshow'])w.removeEventListener(k,onStop);w.visualViewport?.removeEventListener('resize',onStop);w.navigation?.removeEventListener('currententrychange',onStop);for(const k of ['focusin','selectionchange','visibilitychange'])d.removeEventListener(k,onStop);route='';reading=null;reason=typeof why==='string'?why:'Native view restored.'}
 function onStop(event){if(event?.type==='focusin'&&!marked.some(x=>x.b.contains(event.target)))return;if(event?.type==='selectionchange'&&w.getSelection()?.isCollapsed!==false)return;stop()}
 const refuse=msg=>{reason=msg;return false};
 function start(){if(sheet)return true;if(!routeOK()||d.hidden||!w.CSS?.supports('content-visibility','auto')||!w.CSS?.supports('contain-intrinsic-block-size','auto 100px')||!w.CSS?.supports('selector(:has(*))'))return refuse('Unsupported ordinary chat.');
 try{if(d.querySelectorAll('['+MARK+']').length||d.querySelectorAll('[data-crystal-faststart],[data-crystal-minimal-root],[data-crystal-offscreen]').length)return refuse('Conflicting render mode.');const host=one(d,HOST),editors=[...d.querySelectorAll('form[data-chatgpt-composer][data-thread-find-composer] [role="textbox"][contenteditable="true"][data-composer-markdown],form[data-mobile-composer] textarea#mobile-composer-prompt[data-mobile-composer-prompt]')].filter(x=>x.getBoundingClientRect().width>0&&x.getBoundingClientRect().height>0&&!x.closest('[aria-hidden="true"],[inert]')),editor=editors.length===1?editors[0]:null;if(!host||!editor||host.contains(editor)||!['auto','scroll','overlay'].includes(css(host).overflowY)||host.scrollHeight-host.clientHeight<24)return refuse('Native scroller or composer unavailable.');if(w.getSelection()?.isCollapsed===false)return refuse('Selection preserved.');const turns=[...host.querySelectorAll(WRAP)];if(!turns.length||turns.length>12||new Set(turns).size!==turns.length)return refuse('Unknown native mounted window.');const candidates=[];
 // One explicit activation; scan at most eight disjoint targets and at most four mounted turns.
 for(const t of turns.slice(0,4)){
  if(candidates.length>=8)break;
  const a=one(t,ASSIST),rb=one(a,BODY),body=one(rb,DIL);
  if(!body||!t.contains(body)||!a.contains(body)||!rb.contains(body)||!body.isConnected||a.matches('[aria-busy="true"],[data-is-streaming="true"]'))continue;
  const inspect=(b,scope)=>{
   if(scope==='heavy-block'&&!['DIV','SECTION','PRE'].includes(b.tagName))return null;
   if(!b.isConnected||b.contains(editor)||b.contains(d.activeElement)||b.matches(UNSAFE)||b.querySelector(UNSAFE))return null;
   const c=css(b),rect=b.getBoundingClientRect(),s=scrolling(b),v=viewport(s);
   if(s!==host||c.display!=='block'||c.writingMode!=='horizontal-tb'||c.contentVisibility!=='visible'||!Number.isFinite(rect.height)||!Number.isFinite(rect.width)||rect.height<(scope==='old-body'?100:150)||rect.width<40)return null;
   const away=rect.bottom<v.top-32||(scope==='heavy-block'&&rect.top>v.bottom+32);if(!away)return null;
   let clean=false;for(let p=b.parentElement,n=0;p&&n++<16;p=p.parentElement){const q=css(p);if(q.contentVisibility==='auto'||q.contentVisibility==='hidden'||p.matches(UNSAFE))break;if(p===s){clean=true;break}}if(!clean)return null;
   const descendants=b.querySelectorAll('*').length;
   if(scope==='old-body'?(descendants<100||descendants>2000):(!(descendants>=100||(descendants>=20&&rect.height>=600))||descendants>8000))return null;
   const h=rect.height-number(c.paddingTop)-number(c.paddingBottom)-number(c.borderTopWidth)-number(c.borderBottomWidth);if(!Number.isFinite(h)||h<=0)return null;
   return {t,a,rb,b,s,h,rect,scope,token:'cl-'+Math.random().toString(36).slice(2)}
  };
  const selected=planHeavyRenderTargets(body,{inspect,children:b=>b.matches(UNSAFE)?[]:b.children,max:8-candidates.length,budget:64});candidates.push(...selected);
 }
 if(!candidates.length)return refuse('No eligible expensive mounted static block. Try a long ordinary chat with large code or tables.');if(candidates.some(x=>x.s!==candidates[0].s))return refuse('Ambiguous native scroller.');reading=capture(candidates[0].s);if(!reading)return refuse('No stable reading anchor.');route=w.location.pathname;sheet=d.createElement('style');sheet.textContent=candidates.map(({token,h,scope})=>HOST+' '+WRAP+' '+ASSIST+':not([aria-busy="true"]):not([data-is-streaming="true"]) '+BODY+' '+DIL+(scope==='heavy-block'?' ':'')+'['+MARK+'="'+token+'"]:not(:focus-within):not(:is('+UNSAFE+')):not(:has('+UNSAFE+')){content-visibility:auto!important;contain-intrinsic-block-size:auto '+h.toFixed(2)+'px!important;}').join('\n');d.head.append(sheet);if(!sheet.sheet){stop('Style unavailable.');return false}marked=candidates;for(const x of marked)x.b.setAttribute(MARK,x.token);if(marked.some(x=>css(x.b).contentVisibility!=='auto'||Math.abs(x.b.getBoundingClientRect().height-x.rect.height)>.75||Math.abs(x.b.getBoundingClientRect().width-x.rect.width)>.75)||drift(reading)>1){stop('Geometry changed; native view restored.');return false}
 obs=new w.MutationObserver(()=>stop('Native mounted content changed; restored.'));for(const x of marked){obs.observe(x.b,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-busy','aria-live','role','contenteditable','tabindex','data-is-streaming','aria-expanded','aria-controls','style','class','hidden','inert','aria-hidden']});for(let p=x.b.parentElement,n=0;p&&n++<16;p=p.parentElement){obs.observe(p,{childList:true,attributes:true,attributeFilter:['data-final-response','aria-busy','aria-live','role','contenteditable','data-is-streaming','style','class','hidden','inert','aria-hidden']})}}
 if(typeof w.ResizeObserver==='function'){const width=host.clientWidth,height=host.clientHeight;resizeObs=new w.ResizeObserver(()=>{if(host.clientWidth!==width||host.clientHeight!==height)stop('Native viewport changed; restored.')});resizeObs.observe(host)}
 for(const k of ['resize','popstate','hashchange','pagehide','pageshow'])w.addEventListener(k,onStop);w.visualViewport?.addEventListener('resize',onStop);w.navigation?.addEventListener('currententrychange',onStop);for(const k of ['focusin','selectionchange','visibilitychange'])d.addEventListener(k,onStop);reason='Rendering deferred for '+marked.length+' expensive static response section(s).';return true;
 }catch{stop('Native contract unavailable; restored.');return false}}
 return{start,stop,count:()=>marked.length,oldBodies:()=>marked.filter(x=>x.scope==='old-body').length,heavyBlocks:()=>marked.filter(x=>x.scope==='heavy-block').length,reason:()=>reason};
}
// Automatic Dot-only status styles; preference lasts for current document.
function createDotStaticStatus(d){
 const CSS='main.thread-pane span.loading-shimmer-pure-text.loading-shimmer-working{animation:none!important;background-image:none!important;-webkit-text-fill-color:currentColor!important}main.thread-pane .typing-indicator[role="status"][aria-live="polite"] .typing-bubble[aria-hidden="true"] > .typing-dots > span{animation:none!important;opacity:1!important}';
 let sheet=null;
 function enabled(){return !!(sheet?.isConnected&&sheet.sheet)}
 function stop(){try{sheet?.remove()}catch{}sheet=null}
 function start(){if(enabled())return true;try{const root=d.head||d.documentElement;if(!root)return false;sheet=d.createElement('style');sheet.id='crystal-light-static-status';sheet.textContent=CSS;root.append(sheet);if(!enabled()){stop();return false}return true}catch{stop();return false}}
 return{start,stop,enabled};
}

// Opt-in bounded diagnostic. No audio, text, route IDs, URLs, or outgoing requests.
function createStaticAssetTrace(state){
 const routes=['dot','instant-chat','chatgpt-home','project-chat','other'],kinds=['script','link','css','fetch','xmlhttprequest','other'];
 const id=createStaticAssetTrace.id;
 const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?Math.round(v):null;
 const safeRoute=x=>routes.includes(x)?x:'other',safeKind=x=>kinds.includes(x)?x:'other';
 const byte=x=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=1e12?Math.round(x):null;
 const byId=new Map(state.ids.map((x,i)=>[x,i])),initialKeys=new Map(state.initial.map((r,i)=>[r[0]+':'+r[1],i])),seen=new Set(state.loads.map(r=>r.slice(0,4).join(':')+':'+r[8]));
 function index(asset){if(byId.has(asset))return byId.get(asset);if(state.ids.length>=200){state.dropped.ids++;return null}const i=state.ids.length;state.ids.push(asset);byId.set(asset,i);return i}
 function initialId(asset,segment,source){if(!asset||!Number.isSafeInteger(segment)||bounded(segment,1,20)===null||![1,2,3].includes(source))return;const i=index(asset);if(i===null)return;const key=i+':'+segment;if(initialKeys.has(key)){state.initial[initialKeys.get(key)][2]|=source;return}if(state.initial.length>=240){state.dropped.initial++;return}initialKeys.set(key,state.initial.length);state.initial.push([i,segment,source])}
 function loadId(asset,segment,start,end,r0,r1,transfer,encoded,kind){if(!asset||!Number.isSafeInteger(segment)||bounded(segment,1,20)===null||bounded(start,-3600000,45000)===null||bounded(end,0,45000)===null||end<start)return;const i=index(asset);if(i===null)return;const row=[i,segment,Math.round(start),Math.round(end),safeRoute(r0),safeRoute(r1),byte(transfer),byte(encoded),safeKind(kind)],key=row.slice(0,4).join(':')+':'+row[8];if(seen.has(key))return;if(state.loads.length>=256){state.dropped.loads++;return}seen.add(key);state.loads.push(row)}
 function initial(u,seg,source){initialId(id(u,source===2),seg,source)}
 function load(e,seg,localStart,offset,r0,r1){const a=id(e?.name);if(!a||!Number.isFinite(e.startTime))return;const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart)return;loadId(a,seg,e.startTime-localStart+offset,end-localStart+offset,r0,r1,e.transferSize,e.encodedBodySize,e.initiatorType)}
 return {initial,load};
}
createStaticAssetTrace.empty=()=>({ids:[],initial:[],loads:[],census:[],dropped:{ids:0,initial:0,loads:0,census:0}});
createStaticAssetTrace.id=(u,relative=false)=>{const p='https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',r='/cdn/assets/startup-v2/optimized/assets/';if(typeof u!=='string'||u.length>180)return null;const x=u.startsWith(p)?u.slice(p.length):relative&&u.startsWith(r)?u.slice(r.length):null;return x&&x.length<=100&&!/\s/.test(x)&&/^(?:async\/)?(?:[0-9a-f]{12}\.(?:css|js)|manifest-[0-9a-f]{8}\.js|[0-9]{1,9}\.[0-9a-f]{10}\.js|router-entry-[0-9a-f]{64}\.js)$/.test(x)?x:null};
createStaticAssetTrace.clean=v=>{const s=createStaticAssetTrace.empty(),t=createStaticAssetTrace(s),p='https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',valid=(v,i)=>Number.isSafeInteger(i)&&i>=0&&i<200&&Array.isArray(v?.ids)&&typeof v.ids[i]==='string'&&createStaticAssetTrace.id(p+v.ids[i])?p+v.ids[i]:null;for(const r of (Array.isArray(v?.initial)?v.initial:[]).slice(0,240))if(Array.isArray(r)&&r.length===3&&valid(v,r[0])&&Number.isSafeInteger(r[1])&&r[1]>=1&&r[1]<=20&&[1,2,3].includes(r[2])){if(r[2]&1)t.initial(valid(v,r[0]),r[1],1);if(r[2]&2)t.initial(valid(v,r[0]),r[1],2)}for(const r of (Array.isArray(v?.loads)?v.loads:[]).slice(0,256))if(Array.isArray(r)&&r.length===9&&valid(v,r[0])&&Number.isSafeInteger(r[1])&&r[1]>=1&&r[1]<=20&&Number.isFinite(r[2])&&Number.isFinite(r[3])&&r[3]>=0&&r[3]<=45000&&r[2]<=r[3])t.load({name:valid(v,r[0]),startTime:r[2],responseEnd:r[3],duration:r[3]-r[2],transferSize:r[6],encodedBodySize:r[7],initiatorType:r[8]},r[1],0,0,r[4],r[5]);for(const r of (Array.isArray(v?.census)?v.census:[]).slice(0,20))if(Array.isArray(r)&&r.length===3&&Number.isSafeInteger(r[0])&&r[0]>=1&&r[0]<=20&&typeof r[1]==='boolean'&&typeof r[2]==='boolean')s.census.push([r[0],r[1],r[2]]);for(const k of Object.keys(s.dropped))if(Number.isSafeInteger(v?.dropped?.[k])&&v.dropped[k]>=0)s.dropped[k]+=Math.min(1000000,v.dropped[k]);return s};

// Crystal foreground, manually enabled diagnostic extension. Never transmits from the page.
const OPTIN_RESULT_KEY='crystal.performance.optin.result.v1';
const OPTIN_ROUTES=['dot','instant-chat','chatgpt-home','project-chat','other'];
const OPTIN_REASON=['completed','finished-early','page-left'];
const OPTIN_PHASES=['start','route','end'];
const optinAssetPrefix='https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/';
const optinAssetRe=/^(?:async\/)?(?:[0-9a-f]{12}\.js|manifest-[0-9a-f]{8}\.js|[0-9]{1,9}\.[0-9a-f]{10}\.js|router-entry-[0-9a-f]{64}\.js)$/;
const optinNum=(v,max=100000)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?Math.min(max,Math.round(v)):null;
const optinCount=(v,max=100000)=>optinNum(v,max)??0;
const optinSum=v=>optinCount(v,1000000);
const optinMs=v=>optinNum(v,45000);
const optinAssetId=url=>typeof url==='string'&&url.length<=180&&url.startsWith(optinAssetPrefix)&&optinAssetRe.test(url.slice(optinAssetPrefix.length))?url.slice(optinAssetPrefix.length):null;
const optinRoute=p=>/^\/dots(?:\/|$)/.test(p)?'dot':/^\/(?:c|uc)\/[^/]+\/?$/.test(p)?'instant-chat':p==='/'?'chatgpt-home':/^\/g\/[^/]+\/c\/[^/]+\/?$/.test(p)?'project-chat':'other';
const optinPct=(values,p)=>{const a=values.filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0).map(optinMs).sort((a,b)=>a-b);return a.length?a[Math.floor((a.length-1)*p)]:null};
const optinMax=values=>{const a=values.map(optinMs).filter(v=>v!==null);return a.length?Math.max(...a):null};
function buildCompactPerformanceReport(record,extra){
 const reason=OPTIN_REASON.includes(extra.reason)?extra.reason:'page-left',frames=(record.intervals||[]).slice(0,6000).filter(v=>optinMs(v)!==null),bins=(record.bins||[]).slice(0,45),api=record.support||{},long=record.longTasks||{},timing=record.eventTiming||{},net=record.network||{},own=record.ownCost||{};
 const mic=(record.actions||[]).slice(0,120).filter(a=>a&&a.kind==='mic-button'),warm=mic.slice(1).map(a=>a.micUiChangeMs).filter(v=>typeof v==='number'&&v>=0&&Number.isFinite(v)&&v<=8000);
 return {
  schema:'crystal.performance.optin.v1',runId:extra.runId,durationMs:optinMs(record.end)??0,reason,
  samples:{frames:frames.length,frameP95Ms:optinPct(frames,.95),frameMaxMs:optinMax(frames),frameOver50:frames.filter(v=>v>50).length,callbacks:optinCount(own.callbacks),callbackMs:optinSum(own.totalMs)},
  api:{event:api.event===true,longtask:api.longtask===true,longFrame:extra.longFrameSupport===true,resource:api.resource===true},
  event:{count:optinCount(timing.count),inputDelayMaxMs:timing.count?optinMs(timing.maxInputDelayMs):null,processingMaxMs:optinMax(bins.filter(b=>b.processingSamples>0).map(b=>b.maxProcessingMs)),presentationMaxMs:optinMax(bins.filter(b=>b.presentationSamples>0).map(b=>b.maxPresentationMs))},
  longtask:{count:optinCount(long.count),totalMs:optinSum(long.totalMs),maxMs:long.count?optinMs(long.maxMs):null},
  longFrame:{count:optinCount(extra.longFrame.count),totalMs:optinSum(extra.longFrame.totalMs),blockingMs:optinSum(extra.longFrame.blockingMs),maxMs:extra.longFrame.count?optinMs(extra.longFrame.maxMs):null,renderMs:optinSum(extra.longFrame.renderMs),layoutMs:optinSum(extra.longFrame.layoutMs),unknownScriptMs:optinSum(extra.longFrame.unknownScriptMs)},
  resources:{count:optinCount(net.count),script:optinCount(net.types?.script),fetch:optinCount((net.types?.fetch||0)+(net.types?.xmlhttprequest||0)),unknownSize:optinCount(net.unknownTransfer),knownBytes:optinCount(net.knownTransferBytes,1000000000)},
  mic:{presses:mic.length,warmupExcluded:mic.length?1:0,warmUiSamples:warm.length,warmUiP95Ms:optinPct(warm,.95),warmUiMaxMs:optinMax(warm)},
  assets:extra.assets.filter(a=>optinAssetRe.test(a.id)).sort((a,b)=>b.ms-a.ms||a.id.localeCompare(b.id)).slice(0,16).map(a=>({id:a.id,ms:optinSum(a.ms),forcedLayoutMs:optinSum(a.forcedLayoutMs),count:optinCount(a.count)})),
  phases:extra.phases.filter(a=>OPTIN_ROUTES.includes(a.route)&&OPTIN_PHASES.includes(a.kind)).slice(0,8).map(a=>({route:a.route,kind:a.kind,elapsedMs:optinMs(a.elapsedMs)??0,turns:optinNum(a.turns),rich:optinNum(a.rich),code:optinNum(a.code),interactive:optinNum(a.interactive),skipped:optinNum(a.skipped)}))
 };
}
function createPerformanceOptIn(w,d,sink){
 let owned=false,ob=null,runId=null,origin=0,longFrameSupport=false,lf=null,assets=null,phases=null,visible=true;
 function census(kind,elapsedMs){
  if(!owned||!visible||d.hidden||!OPTIN_PHASES.includes(kind)||phases.length>=8)return;
  const count=q=>{try{return optinCount(d.querySelectorAll(q).length)}catch{return null}};
  phases.push({route:optinRoute(w.location.pathname),kind,elapsedMs,
    turns:count('[data-virtualized-turn],ol[data-conversation-transcript] > li[data-message-role],main.thread-pane .message-list article'),
    rich:count('[data-dil-response]'),code:count('.cm-editor,[data-code-block],pre > code'),interactive:count('[data-dil-response] input,[data-dil-response] select,[data-dil-response] button,[data-dil-response] iframe'),skipped:count('[data-message-render-skipped]')});
 }
 function receive(entries){
  if(!owned||!visible||d.hidden)return;
  for(const e of Array.from(entries||[]).slice(0,256)){
   if(!Number.isFinite(e.startTime)||e.startTime<origin||e.startTime>origin+45000||!Number.isFinite(e.duration)||e.duration<50||lf.count>=1000)continue;
   lf.count++;const dur=optinMs(e.duration)??0;lf.totalMs+=dur;lf.maxMs=Math.max(lf.maxMs,dur);
   lf.blockingMs+=optinMs(e.blockingDuration)??0;
   const end=e.startTime+e.duration;
   if(Number.isFinite(e.renderStart)&&e.renderStart>0&&e.renderStart>=e.startTime&&e.renderStart<=end)lf.renderMs+=optinMs(end-e.renderStart)??0;
   if(Number.isFinite(e.styleAndLayoutStart)&&e.styleAndLayoutStart>0&&e.styleAndLayoutStart>=e.startTime&&e.styleAndLayoutStart<=end)lf.layoutMs+=optinMs(end-e.styleAndLayoutStart)??0;
   for(const s of Array.from(e.scripts||[]).slice(0,128)){
    const n=optinMs(s?.duration);if(n===null)continue;const id=optinAssetId(s?.sourceURL);
    if(!id||(!assets.has(id)&&assets.size>=64)){lf.unknownScriptMs+=n;continue}
    let a=assets.get(id);if(!a){a={id,ms:0,forcedLayoutMs:0,count:0};assets.set(id,a)}
    a.ms+=n;a.forcedLayoutMs+=optinMs(s.forcedStyleAndLayoutDuration)??0;a.count++;
   }
  }
 }
 function start(){
  if(owned||d.hidden||w.location.origin!=='https://chatgpt.com')return false;
  try{runId=w.crypto.randomUUID();if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(runId))return false}catch{return false}
  origin=w.performance.now();owned=true;visible=true;longFrameSupport=false;lf={count:0,totalMs:0,blockingMs:0,maxMs:0,renderMs:0,layoutMs:0,unknownScriptMs:0};assets=new Map();phases=[];
  try{const PO=w.PerformanceObserver;if(PO&&PO.supportedEntryTypes?.includes('long-animation-frame')){ob=new PO(list=>receive(list.getEntries()));ob.observe({type:'long-animation-frame'});longFrameSupport=true}}catch{try{ob?.disconnect()}catch{}ob=null}
  census('start',0);return true;
 }
 function finish(record,reason){
  if(!owned)return null;
  // No additional observation after the document becomes hidden. End census only while visible.
  if(!d.hidden){try{receive(ob?.takeRecords?.()||[])}catch{}census('end',record.end)}
  owned=false;visible=false;try{ob?.disconnect()}catch{}ob=null;
  const result=buildCompactPerformanceReport(record,{reason,runId,longFrameSupport,longFrame:lf,assets:[...assets.values()],phases});
  lf=assets=phases=null;runId=null;try{if(JSON.stringify(result).length<=16000)sink(result)}catch{}
  return result;
 }
 return {start,census,finish,active:()=>owned};
}

function createLightDiagnostic(w,d,notify=()=>{},clock=Date.now,emitCompact=()=>{}){
 const compact=createPerformanceOptIn(w,d,emitCompact);
 const KEY='crystal.unified.light.diagnostic.v4',DURATION=45000,PERF=w.performance;
 const ROUTES=['dot','instant-chat','chatgpt-home','project-chat','other'],ACTIONS=['mic-button','chat-navigation','button','link','other','composer-focus'],Reasons=['completed','cancelled','expired-after-navigation','page-left'];
 const number=(v,min=0,max=1e12)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):null;
 const route=p=>/^\/dots(?:\/|$)/.test(p)?'dot':/^\/(?:c|uc)\/[^/]+\/?$/.test(p)?'instant-chat':p==='/'?'chatgpt-home':/^\/g\/[^/]+\/c\/[^/]+\/?$/.test(p)?'project-chat':'other';
 const MIC_STATES=['idle','busy','recording','processing','transcribing','loading','on','off','changed','unknown','missing','ambiguous'];
 const binTemplate=()=>({frames:0,gapsOver50:0,maxGapMs:0,resourceStarts:0,resourceEnds:0,scriptEnds:0,fetchEnds:0,knownTransferBytes:0,unknownTransfer:0,eventCount:0,maxInputDelayMs:0,processingSamples:0,maxProcessingMs:0,presentationSamples:0,maxPresentationMs:0});
 const fresh=()=>({staticAssets:createStaticAssetTrace.empty(),schema:'crystal.light.diagnostic.v4',start:clock(),done:false,reason:null,end:null,segments:0,intervals:[],bins:Array.from({length:45},binTemplate),gaps:[],ownCost:{callbacks:0,totalMs:0,maxMs:0},routes:[],snapshots:[],actions:[],events:{click:0,mic:0,focus:0,scroll:0,resize:0,visibility:0},network:{count:0,alreadyInFlight:0,knownTransferBytes:0,unknownTransfer:0,knownEncodedBytes:0,unknownEncoded:0,types:{}},longTasks:{count:0,totalMs:0,maxMs:0},layoutShift:{count:0,total:0,noRecentInput:0},eventTiming:{count:0,maxDurationMs:0,maxInputDelayMs:0},support:{resource:false,longtask:false,event:false,'layout-shift':false},storage:true});
 let assetTrace=null,record=null,frame=0,timer=0,active=false,lastFrame=null,lastPath=null,localStart=0,segmentOffset=0,observers=[],pending=[],lastProbe=0,awaitComposer=false,resizePending=false,lastResizeProbe=0;
 const time=()=>record?number(clock()-record.start,0,DURATION):0;
 const relative=t=>segmentOffset+t-localStart;const bucket=t=>record.bins[Math.min(44,Math.max(0,Math.floor(t/1000)))];
 const read=()=>{try{const raw=w.sessionStorage.getItem(KEY);if(!raw||raw.length>180000)return null;const v=JSON.parse(raw);if(v?.schema!=='crystal.light.diagnostic.v4'||!Number.isSafeInteger(v.start)||v.start>clock()||clock()-v.start>3600000)return null;
  const n=fresh();n.staticAssets=createStaticAssetTrace.clean(v.staticAssets);n.start=v.start;n.done=v.done===true;n.reason=Reasons.includes(v.reason)?v.reason:null;n.end=number(v.end,0,DURATION);n.segments=number(v.segments,0,20)||0;n.intervals=(Array.isArray(v.intervals)?v.intervals:[]).slice(0,6000).map(x=>number(x,0,45000)).filter(x=>x!==null);
  const cleanRoute=x=>ROUTES.includes(x)?x:'other';n.routes=(Array.isArray(v.routes)?v.routes:[]).slice(0,60).filter(x=>x&&typeof x==='object').map(x=>({t:number(x.t,0,DURATION),route:cleanRoute(x.route),composerReadyMs:number(x.composerReadyMs,0,DURATION)}));
  n.actions=(Array.isArray(v.actions)?v.actions:[]).slice(0,120).filter(x=>x&&typeof x==='object'&&ACTIONS.includes(x.kind)).map(x=>({t:number(x.t,0,DURATION),kind:x.kind,route:cleanRoute(x.route),nextFrameMs:number(x.nextFrameMs,0,45000),micUiChangeMs:number(x.micUiChangeMs,0,8000),micBefore:MIC_STATES.includes(x.micBefore)?x.micBefore:null,micAfter:MIC_STATES.includes(x.micAfter)?x.micAfter:null,editorLostMs:number(x.editorLostMs,0,8000),editorReturnedMs:number(x.editorReturnedMs,0,8000),controlReplaced:x.controlReplaced===true}));
  n.snapshots=(Array.isArray(v.snapshots)?v.snapshots:[]).slice(0,60).filter(x=>x&&typeof x==='object').map(x=>({t:number(x.t,0,DURATION),route:cleanRoute(x.route),reason:['start','route','ready','end','pagehide','resize'].includes(x.reason)?x.reason:'route',width:number(x.width,0,10000),height:number(x.height,0,10000),layoutHeight:number(x.layoutHeight,0,10000),viewportOffsetTop:number(x.viewportOffsetTop,-10000,10000),composerSurface:{width:number(x.composerSurface?.width,0,10000),height:number(x.composerSurface?.height,0,10000),backdropBlurPx:number(x.composerSurface?.backdropBlurPx,0,100)},animationsRunning:number(x.animationsRunning,0,1000),domNodes:number(x.domNodes,0,100000),composerCount:number(x.composerCount,0,1000),visibleRouteComposerCount:number(x.visibleRouteComposerCount,0,1000),turns:number(x.turns,0,10000),nativeSkipped:number(x.nativeSkipped,0,10000),images:number(x.images,0,100000),heapBytes:number(x.heapBytes),navigation:{responseStart:number(x.navigation?.responseStart),domContentLoaded:number(x.navigation?.domContentLoaded),loadEnd:number(x.navigation?.loadEnd)},snapshotCostMs:number(x.snapshotCostMs,0,45000)}));
  for(const k of Object.keys(n.events))n.events[k]=number(v.events?.[k],0,1e7)||0;for(const k of Object.keys(n.network).filter(k=>k!=='types'))n.network[k]=number(v.network?.[k])||0;for(const k of ['script','css','img','fetch','xmlhttprequest','link','font','video','audio','other'])if(v.network?.types?.[k])n.network.types[k]=number(v.network.types[k],0,1e7)||0;
  for(const key of ['longTasks','layoutShift','eventTiming'])for(const k of Object.keys(n[key]))n[key][k]=typeof v[key]?.[k]==='number'&&Number.isFinite(v[key][k])?Math.max(0,Math.min(1e12,v[key][k])):0;for(const k of Object.keys(n.support))n.support[k]=v.support?.[k]===true;n.storage=v.storage===true;for(let i=0;i<45;i++)for(const k of Object.keys(n.bins[i]))n.bins[i][k]=number(v.bins?.[i]?.[k])||0;n.gaps=(Array.isArray(v.gaps)?v.gaps:[]).slice(0,12).filter(x=>x&&typeof x==='object').map(x=>({endMs:number(x.endMs,0,DURATION),durationMs:number(x.durationMs,0,DURATION),route:cleanRoute(x.route)}));for(const k of Object.keys(n.ownCost))n.ownCost[k]=number(v.ownCost?.[k])||0;return n
 }catch{return null}};
 function save(){try{w.sessionStorage.setItem(KEY,JSON.stringify(record))}catch{if(record)record.storage=false}}
 const count=q=>{try{return Math.min(100000,d.querySelectorAll(q).length)}catch{return null}};
 const composer=()=>count('textarea#mobile-composer-prompt,[role="textbox"][contenteditable="true"][data-composer-markdown],form[data-mobile-composer] [role="textbox"][contenteditable="true"],#prompt-textarea');
 function visibleComposerCount(){try{const k=route(w.location.pathname),sel=k==='dot'?'main.thread-pane .conversation-footer [role="textbox"][contenteditable="true"][data-composer-markdown]':k==='other'?null:'form[data-mobile-composer] textarea#mobile-composer-prompt,form[data-mobile-composer] [role="textbox"][contenteditable="true"],#prompt-textarea';if(!sel)return null;return Math.min(1000,[...d.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();return e.isConnected&&r.width>2&&r.height>2&&!e.closest('[aria-hidden="true"],[inert]')}).length)}catch{return null}}
 function surface(){try{const nodes=d.querySelectorAll('main [data-composer-layout][data-composer-overflow][data-composer-radius-variant][data-composer-density][data-composer-surface-variant][role="presentation"]');if(nodes.length!==1)return {width:null,height:null,backdropBlurPx:null};const e=nodes[0],r=e.getBoundingClientRect(),css=w.getComputedStyle(e),m=/blur\(([0-9.]+)px\)/.exec(css.backdropFilter||css.webkitBackdropFilter||'');return {width:number(r.width,0,10000),height:number(r.height,0,10000),backdropBlurPx:m?number(Number(m[1]),0,100):0}}catch{return {width:null,height:null,backdropBlurPx:null}}}
 function animations(){try{if(typeof d.getAnimations!=='function')return null;return d.getAnimations().slice(0,1000).filter(a=>a.playState==='running').length}catch{return null}}
 function snap(reason){if(!record||record.snapshots.length>=60)return;const begin=PERF.now(),nav=PERF.getEntriesByType?.('navigation')?.[0],vv=w.visualViewport;record.snapshots.push({t:time(),route:route(w.location.pathname),reason,width:number(vv?.width||w.innerWidth,0,10000),height:number(vv?.height||w.innerHeight,0,10000),layoutHeight:number(d.documentElement?.clientHeight||w.innerHeight,0,10000),viewportOffsetTop:number(vv?.offsetTop,-10000,10000),composerSurface:surface(),animationsRunning:animations(),domNodes:number(d.getElementsByTagName('*').length,0,100000),composerCount:composer(),visibleRouteComposerCount:visibleComposerCount(),turns:count('[data-message-author-role],main.thread-pane article,[data-virtualized-turn]'),nativeSkipped:count('[data-message-render-skipped]'),images:count('img'),heapBytes:number(PERF.memory?.usedJSHeapSize),navigation:{responseStart:number(nav?.responseStart),domContentLoaded:number(nav?.domContentLoadedEventEnd),loadEnd:number(nav?.loadEventEnd)},snapshotCostMs:number(PERF.now()-begin)})}
 function noteRoute(reason){const p=w.location.pathname;if(lastPath===p)return;lastPath=p;if(record.routes.length<60){record.routes.push({t:time(),route:route(p),composerReadyMs:null});awaitComposer=true}if(reason==='route')compact.census('route',time());snap(reason)}
 const micState=b=>{if(!b)return'missing';const attr=b.getAttribute?.('data-dictation-button');if(b.getAttribute?.('aria-busy')==='true')return'busy';if(attr!==null&&attr!==undefined)return ['idle','recording','processing','transcribing','loading','busy'].includes(attr)?attr:'changed';const label=[b?.getAttribute?.('aria-label'),b?.getAttribute?.('data-testid'),b?.getAttribute?.('title')].filter(Boolean).join(' ');if(/stop (?:dictation|recording|voice)|stop[-_ ](?:record|dictat)|end voice/i.test(label))return'on';if(b?.getAttribute?.('aria-pressed')==='true')return'on';if(b?.getAttribute?.('aria-pressed')==='false')return'off';return'unknown'};
 function actionKind(target){const b=target?.closest?.('button,[role="button"],a[href]');if(!b)return['other',null];const label=[b.getAttribute('aria-label'),b.getAttribute('data-testid'),b.getAttribute('title')].filter(Boolean).join(' ');if(b.getAttribute('data-dictation-button')!=null||/dictat|speech[- ]to[- ]text|microphone|(?:^|[-_ ])mic(?:[-_ ]|$)|voice[-_ ](?:input|mode)|(?:speech|voice|microphone)[-_ ]button|(?:start|stop)[-_ ](?:recording|voice)|transcrib/i.test(label))return['mic-button',b];if(b.tagName==='A'){const href=b.getAttribute('href')||'';return[/^(?:https:\/\/chatgpt\.com)?\/(?:dots(?:\/|$)|(?:c|uc)\/|g\/[^/]+\/c\/)/.test(href)?'chat-navigation':'link',b]}return['button',b]}
 function click(e){if(!e.isTrusted)return;record.events.click++;const [kind,b]=actionKind(e.target);if(kind==='mic-button')record.events.mic++;if(record.actions.length>=120)return;const a={t:time(),kind,route:route(w.location.pathname),nextFrameMs:null,micUiChangeMs:null,micBefore:kind==='mic-button'?micState(b):null,micAfter:null,editorLostMs:null,editorReturnedMs:null,controlReplaced:false};record.actions.push(a);if(pending.length<12)pending.push({a,b,at:PERF.now(),path:w.location.pathname,mic:kind==='mic-button',nativeDictation:kind==='mic-button'&&b?.getAttribute?.('data-dictation-button')!=null,nextProbe:0,hadEditor:kind==='mic-button'&&visibleComposerCount()>0})}
 function focus(e){if(!e.target?.matches?.('textarea#mobile-composer-prompt,[role="textbox"][contenteditable="true"],#prompt-textarea'))return;record.events.focus++;if(record.actions.length<120)record.actions.push({t:time(),kind:'composer-focus',route:route(w.location.pathname),nextFrameMs:null,micUiChangeMs:null,micBefore:null})}
 const scroll=()=>record.events.scroll++,resize=()=>{record.events.resize++;resizePending=true},visibility=()=>{record.events.visibility++;lastFrame=null;if(d.hidden)stop('page-left')},navigation=()=>noteRoute('route');
 function assetRouteAt(t){for(let i=record.routes.length-1;i>=0;i--)if(record.routes[i].t<=t)return record.routes[i].route;return'other'}
 function assetLoad(e,end){try{if(!createStaticAssetTrace.id(e?.name))return;assetTrace?.load(e,record.segments,localStart,segmentOffset,assetRouteAt(relative(e.startTime)),assetRouteAt(relative(end)))}catch{}}
 function assetCensus(){
  let resource=false,dom=false;const a=record.staticAssets;
  try{const all=PERF.getEntriesByType?.('resource');if(Array.isArray(all)){resource=true;const list=all.slice(-1000);a.dropped.census+=Math.max(0,all.length-list.length);for(const e of list){if(!Number.isFinite(e.startTime))continue;const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart)assetTrace.initial(e.name,record.segments,1);else if(relative(end)<=DURATION)assetLoad(e,end)}}}catch{}
  try{const all=d.querySelectorAll('script[src],link[rel="stylesheet"],link[rel="modulepreload"],link[rel="preload"][as="script"],link[rel="preload"][as="style"]');dom=true;a.dropped.census+=Math.max(0,all.length-500);for(let i=0;i<Math.min(all.length,500);i++){const e=all[i];assetTrace.initial(e.getAttribute(e.tagName==='SCRIPT'?'src':'href'),record.segments,2)}}catch{}
  if(a.census.length<20)a.census.push([record.segments,resource,dom]);
 }
 function observe(type,entries){for(const e of entries){if(!Number.isFinite(e.startTime))continue;if(type==='resource'){const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart||relative(end)>DURATION)continue;assetLoad(e,end);const q=record.network;q.count++;const b=bucket(relative(end));b.resourceEnds++;if(e.startTime>=localStart)bucket(relative(e.startTime)).resourceStarts++;else q.alreadyInFlight++;if(e.initiatorType==='script')b.scriptEnds++;if(e.initiatorType==='fetch'||e.initiatorType==='xmlhttprequest')b.fetchEnds++;if(typeof e.transferSize==='number'&&e.transferSize>0)b.knownTransferBytes+=e.transferSize;else b.unknownTransfer++;if(typeof e.transferSize==='number'&&e.transferSize>0)q.knownTransferBytes+=e.transferSize;else q.unknownTransfer++;if(typeof e.encodedBodySize==='number'&&e.encodedBodySize>0)q.knownEncodedBytes+=e.encodedBodySize;else q.unknownEncoded++;const k=['script','css','img','fetch','xmlhttprequest','link','font','video','audio'].includes(e.initiatorType)?e.initiatorType:'other';q.types[k]=(q.types[k]||0)+1}else if(e.startTime<localStart||relative(e.startTime)>DURATION)continue;else if(type==='longtask'){let n=number(e.duration);if(n!==null){record.longTasks.count++;record.longTasks.totalMs+=n;record.longTasks.maxMs=Math.max(n,record.longTasks.maxMs)}}else if(type==='event'&&['click','pointerdown','pointerup','touchstart','touchend','keydown'].includes(e.name)){record.eventTiming.count++;record.eventTiming.maxDurationMs=Math.max(number(e.duration)||0,record.eventTiming.maxDurationMs);const delta=number(e.processingStart-e.startTime);if(delta!==null)record.eventTiming.maxInputDelayMs=Math.max(delta,record.eventTiming.maxInputDelayMs);const b=bucket(relative(e.startTime));b.eventCount++;b.maxInputDelayMs=Math.max(delta||0,b.maxInputDelayMs);const work=number(e.processingEnd-e.processingStart),present=number(e.startTime+e.duration-e.processingEnd);if(work!==null){b.processingSamples++;b.maxProcessingMs=Math.max(work,b.maxProcessingMs)}if(present!==null){b.presentationSamples++;b.maxPresentationMs=Math.max(present,b.maxPresentationMs)}}else if(type==='layout-shift'&&typeof e.value==='number'&&Number.isFinite(e.value)){record.layoutShift.count++;record.layoutShift.total+=e.value;if(!e.hadRecentInput)record.layoutShift.noRecentInput+=e.value}}}
 function beginObservers(){const PO=w.PerformanceObserver;if(!PO)return;for(const type of Object.keys(record.support)){try{if(PO.supportedEntryTypes&&!PO.supportedEntryTypes.includes(type))continue;const o=new PO(list=>{if(active)observe(type,list.getEntries())});o.observe({type,...(type==='event'?{durationThreshold:16}:{})});observers.push({o,type});record.support[type]=true}catch{}}}
 function detach(){if(frame)w.cancelAnimationFrame(frame);if(timer)w.clearTimeout(timer);frame=timer=0;for(const {o,type} of observers){try{observe(type,o.takeRecords?.()||[]);o.disconnect()}catch{}}observers=[];for(const [target,key,fn,opt] of bindings)try{target?.removeEventListener(key,fn,opt)}catch{}bindings=[];active=false;pending=[];lastFrame=null;assetTrace=null}
 let bindings=[];function bind(target,key,fn,opt){if(!target?.addEventListener)return;target.addEventListener(key,fn,opt);bindings.push([target,key,fn,opt])}
 function pagehide(){if(active)stop('page-left')}
 function frameTick(ts){frame=0;if(!active)return;const costStart=PERF.now();if(clock()-record.start>=DURATION)return stop('completed');if(lastFrame!==null&&!d.hidden&&record.intervals.length<6000&&ts>=lastFrame){const gap=Math.min(45000,ts-lastFrame);record.intervals.push(gap);const b=bucket(time());b.frames++;if(gap>50)b.gapsOver50++;b.maxGapMs=Math.max(b.maxGapMs,number(gap)||0);if(gap>50){record.gaps.push({endMs:time(),durationMs:number(gap),route:route(w.location.pathname)});record.gaps.sort((a,b)=>b.durationMs-a.durationMs);record.gaps.splice(12)}}lastFrame=d.hidden?null:ts;noteRoute('route');
  if(pending.length){const now=PERF.now();for(const p of pending){if(p.a.nextFrameMs===null)p.a.nextFrameMs=number(now-p.at,0,45000);if(!p.mic||now-p.at>8000||p.path!==w.location.pathname||d.hidden||now<p.nextProbe)continue;p.nextProbe=now+250;let b=p.b?.isConnected?p.b:null;if(p.a.route==='dot'&&p.nativeDictation){const matches=d.querySelectorAll('main.thread-pane .conversation-footer button[data-dictation-button]');if(matches.length===1){if(matches[0]!==p.b)p.a.controlReplaced=true;b=matches[0]}else b=null}
  const state=micState(b),ms=number(now-p.at,0,8000);if(state!==p.a.micBefore&&state!=='unknown'&&p.a.micUiChangeMs===null){p.a.micUiChangeMs=ms;p.a.micAfter=state}const visible=visibleComposerCount();if(p.hadEditor&&visible===0&&p.a.editorLostMs===null)p.a.editorLostMs=ms;if(p.a.editorLostMs!==null&&visible>0&&p.a.editorReturnedMs===null)p.a.editorReturnedMs=ms}pending=pending.filter(p=>p.mic&&p.path===w.location.pathname&&!d.hidden&&now-p.at<8000)}
  if(awaitComposer&&PERF.now()-lastProbe>=250){lastProbe=PERF.now();if(visibleComposerCount()>0){let q=record.routes[record.routes.length-1];if(q)q.composerReadyMs=Math.max(0,time()-q.t);awaitComposer=false;snap('ready')}}
  if(resizePending&&PERF.now()-lastResizeProbe>=250){resizePending=false;lastResizeProbe=PERF.now();snap('resize')}const elapsed=Math.max(0,PERF.now()-costStart);record.ownCost.callbacks++;record.ownCost.totalMs+=elapsed;record.ownCost.maxMs=Math.max(record.ownCost.maxMs,elapsed);frame=w.requestAnimationFrame(frameTick)
 }
 function activate(){if(active||!record||record.done)return;active=true;record.segments++;lastPath=null;lastFrame=null;lastProbe=-250;lastResizeProbe=-250;resizePending=false;localStart=PERF.now();segmentOffset=clock()-record.start;noteRoute('start');assetTrace=createStaticAssetTrace(record.staticAssets);beginObservers();assetCensus();for(const [target,key,fn,opt] of [[d,'click',click,true],[d,'focusin',focus,true],[d,'scroll',scroll,{capture:true,passive:true}],[d,'visibilitychange',visibility],[w,'resize',resize],[w.visualViewport,'resize',resize],[w,'popstate',navigation],[w.navigation,'currententrychange',navigation],[w,'pagehide',pagehide]])bind(target,key,fn,opt);timer=w.setTimeout(()=>stop('completed'),Math.max(0,DURATION-(clock()-record.start)));frame=w.requestAnimationFrame(frameTick);save();notify('running')}
 function start(){if(active||d.hidden)return false;record=fresh();compact.start();activate();return true}
 function stop(reason='cancelled'){if(!record||record.done)return;if(active&&!d.hidden)snap('end');detach();record.end=time();record.reason=Reasons.includes(reason)?reason:'cancelled';record.done=true;save();compact.finish(record,record.reason==='page-left'?'page-left':record.reason==='completed'?'completed':'finished-early');notify('ready')}
 function resume(){if(active)return;record=read();if(!record)return;if(!record.done){record.done=true;record.end=time();record.reason='page-left';save()}notify('ready')}
 function report(){if(!record?.done)return null;const a=record.intervals.slice().sort((x,y)=>x-y),pct=p=>a.length?number(a[Math.min(a.length-1,Math.floor((a.length-1)*p))]):null;return{schema:record.schema,durationMs:record.end,stopReason:record.reason,segments:record.segments,routes:record.routes,actions:record.actions,snapshots:record.snapshots,events:record.events,timeline1s:record.bins.map((x,i)=>[i,...Object.values(x)]),timelineColumns:['second',...Object.keys(binTemplate())],worstFrameGaps:record.gaps,diagnosticCallbackCost:{callbacks:record.ownCost.callbacks,totalMs:number(record.ownCost.totalMs),maxMs:number(record.ownCost.maxMs)},frames:{samples:a.length,p50Ms:pct(.5),p95Ms:pct(.95),maxMs:pct(1),over33Ms:a.filter(x=>x>33).length,over50Ms:a.filter(x=>x>50).length,capReached:a.length>=6000},network:record.support.resource?record.network:null,staticAssets:{prefix:'https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',...record.staticAssets,initialColumns:['id','segment','sourceFlags:1=retainedTiming,2=DOM'],loadColumns:['id','segment','startMs','endMs','observedStartRoute','observedEndRoute','transferBytes','encodedBytes','initiator'],censusColumns:['segment','retainedTimingAvailable','DOMAvailable']},longTasks:record.support.longtask?record.longTasks:null,layoutShift:record.support['layout-shift']?record.layoutShift:null,eventTiming:record.support.event?record.eventTiming:null,apiSupport:record.support,sameTabStorage:record.storage,limits:['45-second bounded sampling; full-navigation gaps can be unobserved.','Next-frame timing is a paint opportunity, not completion; visible route-specific composer presence does not verify new chat content. Frame and network end bins attribute completion, not causality. Native permission prompts can interrupt rendering.','Mic UI state only; no audio, message text, conversation IDs, URLs, keystrokes or account data.','Zero or unavailable resource transfer sizes are counted as unknown; no physical CPU, GPU, power or RAM measurement.','Static asset trace: exact public hashed JS/CSS identifiers only; capped, retained buffer may be incomplete. Resource timing completion and observed route correlation do not identify JS execution or dependency causality.']}}
 return {start,stop,resume,state:()=>record?(record.done?'ready':'running'):'idle',report};
}


// Crystal Light tools mounted inside Unified's existing shadow root.
// All optional performance changes are off initially for a clean comparison.
// No extra host, permissions, background polling, or diagnostic data collection.
function mountCrystalLightPerformance({doc,w,root,canRender,closePanel,onChange=()=>{}}){
 const get=id=>root.getElementById(id);
 const panel=get('crystalPerformanceMenu'),stat=get('lightStatic'),paint=get('lightRender'),focus=get('lightFocus'),diag=get('lightDiag'),renderTest=get('lightRenderTest'),again=get('lightDiagAgain'),status=get('lightStatus'),reportStatus=get('lightDiagStatus'),output=get('lightDiagOutput');
 if(![panel,stat,paint,focus,diag,renderTest,again,status,reportStatus,output].every(Boolean))throw Error('Performance controls missing');
 const render=createRenderMode(doc,w),staticStatus=createDotStaticStatus(doc);
 let startSettings=null;
 const settings=()=>({dotStatic:staticStatus.enabled(),oldRendering:render.count()>0,oldBodies:render.oldBodies(),heavyBlocks:render.heavyBlocks()});
 const set=(el,name,on)=>{el.textContent=name+': '+(on?'On':'Off');el.setAttribute('aria-pressed',String(on))};
 function refresh(){const mode=diagnostic.state(),s=settings();set(stat,'Static Dot status',s.dotStatic);set(paint,'Defer old rendering',s.oldRendering);
  stat.disabled=paint.disabled=renderTest.disabled=mode==='running';diag.textContent=mode==='running'?'Finish diagnostic early':mode==='ready'?'Copy diagnostic report':'Start 45-second diagnostic';again.hidden=mode!=='ready';
  status.textContent=s.dotStatic||s.oldRendering?'Current: '+(s.dotStatic?'static Dot status; ':'')+(s.oldRendering?(s.oldBodies+s.heavyBlocks)+' static sections deferred.':''): 'All optimizations off. '+render.reason();
  reportStatus.textContent=mode==='running'?'Recording for up to 45 seconds. Close the menu and use the website.':mode==='ready'?'Diagnostic ready to copy.':'Start once with optimizations off, then repeat the same actions with your chosen settings. The first microphone press is excluded from the compact speed report; avoid the first browser Allow prompt.';
  try{onChange()}catch{}
 }
 const diagnostic=createLightDiagnostic(w,doc,refresh,Date.now,report=>{if(typeof GM_setValue==='function')GM_setValue(OPTIN_RESULT_KEY,report)});
 function resetOutput(){output.hidden=true;output.value=''}
 function start(){if(diagnostic.state()==='running')return;startSettings=settings();resetOutput();if(diagnostic.start()){refresh();closePanel()}}
 function copy(){const report=diagnostic.report();if(!report)return;const value=JSON.stringify({...report,comparison:{performanceSettingsAtStart:startSettings,performanceSettingsAtEnd:settings(),note:'Start settings unavailable after a full-document navigation. Rendering mode may restore itself automatically. Settings describe controls, not measured benefit.'}});
  const fallback=()=>{output.value=value;output.hidden=false;reportStatus.textContent='Select and copy the report below.'};
  try{const p=w.navigator?.clipboard?.writeText(value);if(!p){fallback();return}Promise.resolve(p).then(()=>{reportStatus.textContent='Report copied. Paste it into Dot.'},fallback)}catch{fallback()}
 }
 stat.addEventListener('click',e=>{if(!e.isTrusted||diagnostic.state()==='running')return;if(staticStatus.enabled())staticStatus.stop();else if(!staticStatus.start()){refresh();status.textContent='Static status style unavailable; unchanged.';return}refresh()});
 paint.addEventListener('click',e=>{if(!e.isTrusted||diagnostic.state()==='running')return;if(render.count())render.stop('Native view restored.');else if(!canRender()){refresh();status.textContent='Use Optimized mode; pause loops and recovery first.';return}else render.start();refresh();status.textContent=render.reason()});
 focus.addEventListener('click',e=>{if(!e.isTrusted)return;const one=(r,q)=>{const a=r?.querySelectorAll(q);return a?.length===1?a[0]:null};const path=w.location.pathname,isDot=/^\/dots(?:\/|$)/.test(path),supported=isDot||/^\/(?:$|(?:c|uc)\/[^/]+\/?$)/.test(path);
  const m=isDot?one(doc,'main.thread-pane'):null;const footer=isDot?(one(one(m,'.messaging-root.messaging-embedded'),'.message-list')?one(m,'.conversation-footer'):null):one(doc,'form[data-mobile-composer]');
  const x=supported?one(footer,isDot?'[role="textbox"][contenteditable="true"][data-composer-markdown]':'textarea#mobile-composer-prompt[data-mobile-composer-prompt],[role="textbox"][contenteditable="true"]'):null;if(!x){status.textContent='Native composer unavailable.';return}closePanel();x.focus({preventScroll:true})
 });
 diag.addEventListener('click',e=>{if(!e.isTrusted)return;if(diagnostic.state()==='running')diagnostic.stop('cancelled');else if(diagnostic.state()==='ready')copy();else start()});
 renderTest.addEventListener('click',e=>{if(!e.isTrusted||diagnostic.state()==='running')return;if(!canRender()){status.textContent='Use Optimized mode; pause loops and recovery first.';return}if(!render.count()&&!render.start()){refresh();status.textContent=render.reason();return}start()});
 again.addEventListener('click',e=>{if(e.isTrusted&&diagnostic.state()==='ready')start()});
 panel.addEventListener('toggle',()=>{if(panel.open)refresh()});
 function restoreRender(reason){if(render.count())render.stop(reason);refresh()}
 function reset(){render.stop('Native view restored.');staticStatus.stop();if(diagnostic.state()==='running')diagnostic.stop('cancelled');refresh()}
 // Resume only an explicitly initiated integrated diagnostic. No start on load.
 diagnostic.resume();refresh();
 return {refresh,rendering:()=>render.count()>0,staticEnabled:()=>staticStatus.enabled(),recording:()=>diagnostic.state()==='running',diagnosticState:()=>diagnostic.state(),restoreRender,reset};
}

/* Folio menu skin. No network, timers, observer, or core logic.
   Call once after the existing controls and module mounts have been built:
   applyFolioStyle(root, host);  (root is the Crystal shadow root)
*/
function applyFolioStyle(root, host) {
  if (!root || !host || root.getElementById("folioWidgetSkin")) return;
  const panel = root.getElementById("panel");
  if (!panel || !root.getElementById("toggle")) return;
  const find = id => root.getElementById(id);
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  // Reparent, never clone, the actual controls: listeners and IDs survive.
  const dock = make("div", "folio-dock");
  dock.id = "folioDock";
  const rail = make("div", "folio-rail");
  const move = [...root.children].find(node => node.getAttribute("aria-label") === "Move Crystal with pointer or arrow keys");
  const toggle = find("toggle");
  const continueButton = find("manualContinue");
  rail.append(toggle);
  if (continueButton) rail.append(continueButton);
  if (move) { move.classList.add("folio-move"); rail.append(move); }
  dock.append(rail);
  const rescue = make("div", "folio-rescue");
  for (const id of ["crystalMinimalReveal"]) {
    const node = find(id);
    if (node) rescue.append(node);
  }
  dock.append(rescue);
  const manualStatus = find("manualContinueStatus");
  if (manualStatus) { manualStatus.classList.add("folio-dock-status"); dock.append(manualStatus); }
  // Keep the dock beneath the panel. Closing a menu leaves a compact control rail.
  root.append(dock);

  const header = make("header", "folio-header");
  const mast = make("div", "folio-mast");
  const badge = make("span", "folio-mark", "◈");
  badge.setAttribute("aria-hidden", "true");
  const words = make("div", "folio-mast-words");
  words.append(make("p", "folio-kicker", "WORKSHOP  /  TEST EDITION"));
  const originalHeading = [...panel.children].find(node => node.tagName === "H2");
  if (originalHeading) {
    originalHeading.classList.add("folio-title");
    words.append(originalHeading);
  } else words.append(make("h2", "folio-title", "Crystal"));
  mast.append(badge, words);
  header.append(mast);
  panel.prepend(header);

  // Keep existing details and IDs as the navigation structure.
  for (const [id, number] of [["crystalLoopMenu", "01"], ["crystalPerformanceMenu", "02"], ["crystalToolsMenu", "03"]]) {
    const group = find(id);
    if (!group) continue;
    group.classList.add("folio-chapter");
    const summary = group.querySelector("summary");
    if (summary) summary.dataset.folioIndex = number;
  }
  // Any separately mounted tools keep their native controls and event handlers.
  for (const id of ["crystalRecoveryMount","crystalDiagnosticsMount","crystalMailboxMount"])
    find(id)?.classList.add("folio-tool-mount");
  const status = find("loopStatus");
  if (status) status.classList.add("folio-loop-status");
  const sheet = make("style");
  sheet.id = "folioWidgetSkin";
  sheet.textContent = CSS_FOLIO_WIDGET;
  root.append(sheet);
}

const CSS_FOLIO_WIDGET = `
  :host {
    --folio-ink:#111c20; --folio-paper:#f9f3e7; --folio-muted:#b7c3bb;
    --folio-panel:#152629; --folio-card:#21363a; --folio-line:#526b66;
    --folio-leaf:#d3e8aa; --folio-gold:#f0cb88; --folio-caution:#ffc2ae;
    color-scheme:dark; font:14px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
    max-width:calc(100vw - 16px); display:block; isolation:isolate;
  }
  *,*::before,*::after {box-sizing:border-box}
  [hidden]{display:none!important}
  button, input, textarea, select, summary, a {font:inherit}
  button, summary, a {touch-action:manipulation}
  button {color:var(--folio-paper);background:var(--folio-card);border:1px solid var(--folio-line);border-radius:9px;padding:10px 12px;min-height:44px;max-width:100%;overflow-wrap:anywhere;cursor:pointer;text-align:center}
  button:not(:disabled):not([aria-disabled="true"]):hover{border-color:var(--folio-gold)}
  button:disabled,[aria-disabled="true"]{opacity:.55;cursor:not-allowed}
  button[aria-pressed="true"]{color:#15201b;background:var(--folio-leaf);border-color:var(--folio-leaf);font-weight:700}
  button:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid var(--folio-gold);outline-offset:2px}
  input,textarea,select{color:var(--folio-paper);background:#0d1b1d;border:1px solid var(--folio-line);border-radius:8px;padding:10px;width:100%;box-sizing:border-box;min-width:0}
  input[type="checkbox"],input[type="radio"]{width:20px!important;height:20px;min-width:20px;accent-color:var(--folio-leaf);margin:0 8px 0 0;vertical-align:middle}
  textarea{resize:vertical;min-height:92px}
  a{color:var(--folio-leaf);text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}
  #panel {
    background:var(--folio-panel);color:var(--folio-paper);padding:16px;
    width:min(436px,calc(100vw - 20px));max-height:min(68vh,calc(100vh - 128px));
    overflow:auto;overscroll-behavior:contain;border:1px solid var(--folio-line);
    border-radius:16px;margin-bottom:8px;line-height:1.45;
    box-shadow:0 8px 26px #0811139c; scrollbar-color:var(--folio-line) var(--folio-panel)
  }
  @supports (height:100dvh){#panel{max-height:min(68dvh,calc(100dvh - 128px))}}
  #panel section{width:auto;max-height:none;overflow:visible;padding:12px;background:transparent;border:1px solid var(--folio-line);border-radius:10px;margin:8px 0}
  #panel > :last-child{margin-bottom:0}
  #crystalCardNav{position:sticky;top:0;z-index:2;background:var(--folio-panel);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:4px 0}
  #crystalCardNav button{min-width:0;min-height:64px;line-height:1.2;padding:8px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px}
  #crystalCardNav span{font-size:11px;color:var(--folio-gold)}
  #crystalCardNav button[aria-expanded="true"],#crystalSecondaryNav button[aria-expanded="true"]{background:var(--folio-leaf);color:#15201b;border-color:var(--folio-leaf);font-weight:700}
  #crystalCardNav button[aria-expanded="true"] span{color:#15201b}
  #crystalSecondaryNav{display:flex;justify-content:flex-end;gap:6px;margin:4px 0}
  #crystalSecondaryNav button{padding:5px 9px;font-size:12px;min-height:44px}
  #crystalInboxEvents{padding-inline-start:22px}
  #crystalInboxEvents li{margin:4px 0}

  #panel p{margin:6px 0}
  #panel h2,#panel h3,#panel h4{line-height:1.2}
  #panel h3,#panel h4{margin:12px 0 8px;color:var(--folio-gold);font-size:14px}
  .folio-header{margin-bottom:14px}
  .folio-mast{display:flex;align-items:center;gap:12px;padding:2px 0 14px;border-bottom:1px solid var(--folio-line)}
  .folio-mark{flex:none;height:44px;width:44px;display:grid;place-items:center;font-size:28px;line-height:1;background:#28443b;color:var(--folio-gold);border:1px solid #77917a;border-radius:12px}
  .folio-mast-words{min-width:0}
  #panel .folio-kicker,.folio-label{font:700 10px/1.25 system-ui,sans-serif;letter-spacing:.13em;text-transform:uppercase;color:var(--folio-gold);margin:0 0 4px}
  #panel .folio-title{font:600 clamp(18px,5vw,24px)/1.15 Georgia,"Times New Roman",serif;letter-spacing:.005em;color:var(--folio-paper);margin:0;overflow-wrap:anywhere}
  .folio-mode-frame{margin:12px 0 0;padding:11px;border-radius:12px;background:#102023;border:1px solid var(--folio-line)}
  .folio-mode-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .folio-mode-choice{font-weight:650;min-height:48px;padding:8px 5px}
  #panel .folio-note{color:var(--folio-muted);font-size:12px;line-height:1.35;margin:7px 0 0}
  #panel details {border:1px solid var(--folio-line);border-radius:11px;background:#192d30;padding:8px 10px;margin:8px 0}
  #panel details details{background:#112326;margin:8px 0;padding:7px 8px}
  #panel summary {display:flex;align-items:center;gap:9px;min-height:44px;cursor:pointer;font-weight:650;list-style:none;color:var(--folio-paper)}
  #panel summary::-webkit-details-marker{display:none}
  #panel summary::after{content:"+";margin-inline-start:auto;color:var(--folio-gold);font-size:20px;line-height:1;flex:none}
  #panel details[open] > summary::after{content:"−"}
  #panel summary[data-folio-index]::before {content:attr(data-folio-index);display:grid;place-items:center;flex:none;width:28px;height:28px;border:1px solid var(--folio-line);color:var(--folio-gold);border-radius:7px;font-size:12px}
  #panel .folio-chapter[open] > summary{border-bottom:1px solid var(--folio-line);margin:0 0 8px;padding-bottom:6px}
  #panel .folio-chapter button{margin:3px 3px 3px 0}
  #panel details button:last-child{margin-inline-end:0}
  #panel fieldset{border:1px solid var(--folio-line);padding:9px;border-radius:9px;min-width:0;margin:9px 0}
  #panel legend{font-size:12px;color:var(--folio-gold);padding:0 5px}
  #panel label{display:block;min-height:38px;padding:5px 0;color:var(--folio-paper)}
  #panel label:has(>input[type=checkbox]){display:flex;align-items:center}
  #panel pre{background:#0e1d1f;border:1px solid #425956;color:var(--folio-muted);border-radius:8px;font:12px/1.45 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto;padding:9px}
  #panel [role="status"],#panel [aria-live]{font-size:12px;color:var(--folio-muted);overflow-wrap:anywhere}
  #panel .folio-loop-status{font-size:13px;color:var(--folio-leaf);border-inline-start:3px solid var(--folio-leaf)}
  #panel #loopStart{background:var(--folio-leaf);color:#132019;font-weight:750;border-color:var(--folio-leaf)}
  #panel #loopReset{color:var(--folio-caution);background:#3a2928;border-color:#85645e}
  #panel #loopPause{color:var(--folio-gold)}
  #panel #budgetStatus{color:var(--folio-gold);font-weight:650}
  .folio-tool-mount{margin:8px 0}
  .folio-tool-mount:empty{display:none}
  #folioDock{width:max-content;max-width:calc(100vw - 20px);margin-inline-start:auto;border-radius:13px;background:var(--folio-panel);border:1px solid var(--folio-line);padding:5px}
  .folio-rail,.folio-rescue{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
  .folio-rescue:has(button:not([hidden])){padding-top:5px}
  #folioDock button{min-height:44px;min-width:44px;margin:0;padding:8px 11px}
  #folioDock #toggle{background:#29473d;border-color:#8ea78a;color:#f9f4e5;font-weight:750}
  #folioDock #toggle::before{content:"◈ ";color:var(--folio-gold)}
  #folioDock #manualContinue{background:var(--folio-card);color:var(--folio-leaf);font-weight:650}
  #folioDock .folio-move{color:var(--folio-muted);touch-action:none}
  #folioDock #crystalMinimalReveal{flex:1 1 120px;background:#352c21;border-color:#a28d65;color:var(--folio-gold)}
  #folioDock .folio-dock-status{word-break:break-word;color:var(--folio-muted)!important;background:transparent!important;max-width:240px;padding:4px 2px 1px;font-size:12px}
  #folioDock .folio-dock-status:empty{display:none!important}
  @media(max-width:350px){
    #panel{padding:10px;border-radius:12px}
    #panel details{padding:6px 8px}
    #panel .folio-mode-choice{font-size:13px}
    #folioDock button{padding:7px 8px}
  }
`;


// Unified coordination: modules own only their own view state. No automatic loop, capture, or outbound request.
let lastMode='optimized',lastOffscreen=false,lastRecovery=false;
function syncMode(){
 const mode=minimalView.isOn()?'loop':'optimized',off=offscreenView.isOn();
 const a=$('crystalModeOptimized'),b=$('crystalModeLoop'),st=$('crystalModeStatus');
 const set=(el,val)=>{if(el.getAttribute('aria-pressed')!==String(val))el.setAttribute('aria-pressed',String(val))};
 set(a,mode==='optimized');set(b,mode==='loop');
 const label=mode==='loop'?'Crystal Loop view active. Start the loop separately.':'Optimized view. Normal ChatGPT; optional features individually testable.';
 if(st.textContent!==label)st.textContent=label;
 if(lastMode!==mode){report('mode','activated');report('minimal',mode==='loop'?'enabled':'restored');lastMode=mode}
 if(lastOffscreen!==off){report('offscreen',off?'enabled':'disabled');lastOffscreen=off}
}
function cancelManual(){
 if(!manualPending)return;
 manualEpoch++;manualPending=false;$('manualContinue').disabled=false;$('manualContinueStatus').textContent='Pending Continue canceled; check any prepared draft.';
 report('manualContinue','paused');
}
const guardedRecoveryRoots=new WeakSet();
function guardRecoveryControls(){const sh=$('crystalRecoveryMount')?.querySelector('#crystal-conversation-recovery-structured')?.shadowRoot;if(!sh||guardedRecoveryRoots.has(sh))return;guardedRecoveryRoots.add(sh);sh.addEventListener('click',e=>{const t=e.target?.closest?.('#full,#source');if(!t)return;if(!e.isTrusted||!recoveryActive||$('crystalRecoveryMount').hidden||$('panel').hidden||sh.getElementById('panel')?.hidden||active||manualPending||radioExclusive()||minimalView.isOn()){e.preventDefault();e.stopImmediatePropagation();report('recovery','blocked')}},true)}
function recoveryBusy(){const sh=$('crystalRecoveryMount')?.querySelector('#crystal-conversation-recovery-structured')?.shadowRoot;return !!(sh?.getElementById('full')?.disabled||sh?.getElementById('source')?.disabled)}
function setRecoveryOpen(on){
 const mount=$('crystalRecoveryMount'),btn=$('crystalRecoveryToggle');
 if(on){
  if(minimalView.isOn()||active||manualPending||radioExclusive()){$('crystalRecoveryStatus').textContent='Pause the loop and choose Optimized before opening Recovery.';report('recovery','blocked');return}
  const result=mountCrystalRecovery(mount);
  recoveryActive=!!result.ok;mount.hidden=!recoveryActive;if(recoveryActive)guardRecoveryControls();$('crystalRecoveryStatus').textContent=result.status;
  report('recovery',result.ok?'enabled':'failed');
 }else{const busy=recoveryBusy();recoveryActive=false;mount.hidden=true;$('crystalRecoveryStatus').textContent=busy?'Recovery closed; requested export may finish under its original route guard. No new loop or Continue until it finishes.':'Recovery closed. No capture running.';report('recovery','disabled')}
 btn.textContent=recoveryActive?'Close Conversation Recovery':'Open Conversation Recovery';btn.setAttribute('aria-pressed',String(recoveryActive));
}
function changeMode(mode){
 if(radioExclusive()){$('crystalModeStatus').textContent=$('crystalMinimalStatus').textContent='Stop Directed Radio in Settings before changing view.';report('mode','blocked');return}
 if(mode==='loop'&&recoveryBusy()){$('crystalModeStatus').textContent=$('crystalMinimalStatus').textContent='Wait for requested recovery export before entering Minimal view.';report('mode','blocked');return}if(mode===lastMode&&mode===(minimalView.isOn()?'loop':'optimized'))return;
 if(active)halt('Mode changed. Resume manually.');
 cancelManual();
 if(mode==='loop'){
  if(recoveryActive)setRecoveryOpen(false);
  if(offscreenView.isOn())offscreenView.disable('Crystal Loop uses Minimal View instead.');
  minimalView.enable();
  if(!minimalView.isOn())report('mode','unsupported');
 }else if(minimalView.isOn())minimalView.disable('Original view restored.');
 syncMode();
}
$('crystalModeOptimized').addEventListener('click',e=>{if(e.isTrusted)changeMode('optimized')});
$('crystalModeLoop').addEventListener('click',e=>{if(e.isTrusted)changeMode('loop')});
$('crystalRecoveryToggle').addEventListener('click',e=>{if(e.isTrusted)setRecoveryOpen(!recoveryActive)});
$('crystalManualToggle').addEventListener('click',e=>{if(!e.isTrusted)return;const on=$('manualContinue').hidden; if(!on)cancelManual();$('manualContinue').hidden=!on;$('manualContinueStatus').hidden=!on;e.currentTarget.textContent='Continue shortcut: '+(on?'On':'Off');e.currentTarget.setAttribute('aria-pressed',String(on));report('manualContinue',on?'enabled':'disabled')});
// Portal-only mailbox. Local configuration, no private URL, inline token, polling or messages.
const mailboxKey='crystal.unified.mailbox.origin.v1',mailMount=$('crystalMailboxMount');
const mailboxToggle=document.createElement('button');mailboxToggle.type='button';mailboxToggle.textContent='Mailbox portal: Off';mailboxToggle.setAttribute('aria-pressed','false');
const mailboxArea=document.createElement('div');mailboxArea.hidden=true;
const mailboxInput=document.createElement('input');mailboxInput.type='url';mailboxInput.placeholder='https://your-mailbox.example';mailboxInput.setAttribute('aria-label','Private mailbox HTTPS origin');
const mailboxSave=document.createElement('button');mailboxSave.type='button';mailboxSave.textContent='Save portal address';
const mailboxLink=document.createElement('a');mailboxLink.textContent='Open secure portal';mailboxLink.target='_blank';mailboxLink.rel='noopener noreferrer';mailboxLink.referrerPolicy='no-referrer';mailboxLink.hidden=true;
const mailboxStatus=document.createElement('p');mailboxStatus.setAttribute('role','status');
const parsePortal=value=>{try{const u=new URL(value.trim());return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'?u.origin:''}catch{return ''}};
function refreshPortal(){let url='';try{url=parsePortal(GM_getValue(mailboxKey,''))}catch{} mailboxInput.value=url;mailboxLink.hidden=!url;if(url)mailboxLink.href=url;else mailboxLink.removeAttribute('href')}
function portalOpen(on){mailboxOpen=on;mailboxArea.hidden=!on;mailboxToggle.setAttribute('aria-pressed',String(on));mailboxToggle.textContent='Mailbox portal: '+(on?'On':'Off');if(on)refreshPortal();report('mailbox',on?'enabled':'disabled')}
mailboxToggle.addEventListener('click',e=>{if(e.isTrusted)portalOpen(!mailboxOpen)});
mailboxSave.addEventListener('click',e=>{if(!e.isTrusted)return;const url=parsePortal(mailboxInput.value);if(!url){mailboxStatus.textContent='Enter an HTTPS site origin only, without a path or credentials.';return}try{GM_setValue(mailboxKey,url);refreshPortal();mailboxStatus.textContent='Saved locally. Open the secure portal to sign in.'}catch{mailboxStatus.textContent='Could not save the portal.'}});
mailboxArea.append(mailboxInput,mailboxSave,mailboxLink,mailboxStatus);mailMount.append(mailboxToggle,mailboxArea);
function safeReset(){
 unifiedRadio?.stop();
 halt('Safe reset. Start again manually.');cancelManual();
 if(minimalView.isOn())minimalView.disable('Original view restored.');
 lightPerformance?.reset();setRecoveryOpen(false);portalOpen(false);
 $('manualContinue').hidden=false;$('manualContinueStatus').hidden=false;$('crystalManualToggle').textContent='Continue shortcut: On';$('crystalManualToggle').setAttribute('aria-pressed','true');
 $('loopWait20').checked=false;loopSettings();remaining=null;used=0;stage='ready';loopStatus('Stopped; choose a new finite budget.');resetPlacement();fitDock();syncMode();
 return !minimalView.isOn()&&!offscreenView.isOn()&&!lightPerformance?.staticEnabled()&&!active&&!manualPending&&!recoveryActive&&!mailboxOpen&&!$('loopWait20').checked;
}
diagnostics=createCrystalDiagnostics({version:'0.19.0-beta.12',readState:()=>({mode:minimalView.isOn()?'loop':'optimized',toggles:{quiet:true,offscreen:offscreenView.isOn(),compact:false,earlyPreview:false,minimal:minimalView.isOn(),keyboard:false,recovery:recoveryActive,resourceCensus:false,delay:$('loopWait20').checked,manualContinue:!$('manualContinue').hidden,mailbox:mailboxOpen,loop:active}}),onReset:safeReset});
diagnostics.bind({downloadButton:$('crystalDiagnosticDownload'),resetButton:$('crystalSafeReset'),status:$('crystalDiagnosticStatus')});
$('loopWait20').addEventListener('change',()=>report('delay',$('loopWait20').checked?'enabled':'disabled'));
modeSyncReady=true;syncMode();report('widget','initialized');report('quiet','enabled');
applyFolioStyle(root,host);
const shortViewportStyle=document.createElement('style');shortViewportStyle.textContent='@media(max-height:450px){#panel{max-height:max(80px,calc(100vh - 165px));max-height:max(80px,calc(100dvh - 165px))}#folioDock .folio-dock-status{max-height:48px;overflow:auto}}';root.append(shortViewportStyle);
function fitDock(){if(skimPos){skimPlace();return}host.style.left='';host.style.top='';host.style.right='12px';host.style.bottom=innerHeight<450?'12px':'80px'}
addEventListener('resize',fitDock);fitDock();
GM_registerMenuCommand('Crystal safe reset',()=>{try{const ok=safeReset();report('safeReset',ok?'reset':'failed');$('crystalDiagnosticStatus').textContent=ok?'Loop stopped and normal view restored.':'Reset incomplete; disable widget and reload.'}catch{report('safeReset','failed');$('crystalDiagnosticStatus').textContent='Reset incomplete; disable widget and reload.'}});

// Isolate optional Light initialization so failures cannot prevent the existing shell.
try{lightPerformance=mountCrystalLightPerformance({doc:document,w:window,root,canRender:()=>!minimalView.isOn()&&!competingCrystal()&&!active&&!manualPending&&!radioExclusive()&&!recoveryActive&&!recoveryBusy(),closePanel:()=>{if(!$('panel').hidden)toggle()},onChange:()=>{if(modeSyncReady)syncMode()}})}catch{const p=$('lightStatus');if(p)p.textContent='Light tools unavailable; other Crystal tools retained.';}

// Directed Radio integrated into the persistent Unified Loop menu. No top-level floating host.
function mountUnifiedRadio(mount, baseBlocked){
let directedPhase='idle',setupTask=null;
function createDirectedLoop({host,authority,ledger,now=()=>performance.now(),messages,neutralReplies=null,onState=()=>{}}){
 if(!Array.isArray(messages)||messages.length!==5||messages[0]===messages[1]||messages[2]!==messages[3]||messages[3]!==messages[4]||messages.some(x=>typeof x!=="string"||!x.trim()))throw Error("Invalid five-step plan");
 const plan=Object.freeze(messages.slice());const neutral=Array.isArray(neutralReplies)&&neutralReplies.length===5?Object.freeze(neutralReplies.slice()):null;let priorRecoveryAt=null,priorStableAt=null,priorSample=null;let completionSource='native',neutralLocal=null,neutralSince=0,nextProofAt=0,coordinatorAccepted=false;let phase="idle",lease=null,claim=null,seq=0,epoch=0,busy=false,completion=null,stableAt=0,cooldownUntil=0,preparedAt=0,submittedAt=0,reason="",lastNow=-Infinity,recheck=false,abort=null;const userIds=new Set(),assistantIds=new Set();
 function status(){return {phase,seq,remaining:5-seq,reason,cooldownUntil}}
 function show(){onState(status())}
 function halt(msg,kind="stopped"){abort?.abort();epoch++;phase=kind;reason=msg;show();return false}
 function clock(){const t=now();if(!Number.isFinite(t)||t<lastNow){halt("Clock uncertain");return null}lastNow=t;return t}
 function valid(t){return t!==null&&lease&&t<lease.expiresAt&&host.route()===lease.route&&host.visible()}
 function samePrior(){if(!seq)return true;const c=completionSource==='coordinator-neutral-v1'?host.trustedCompletion?.():host.completion(plan[seq-1]);return !!c&&JSON.stringify([c.id,c.assistantId,c.fingerprint??""])===completion}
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
 if(phase==="cooldown"){if(neutral&&completionSource==="native-turn-key"&&authority.completionProof&&host.priorNeutral&&host.acceptPriorNeutral&&(priorRecoveryAt!==null||!samePrior())){
 const [uid,aid,reply]=JSON.parse(completion);if(reply!==neutral[seq-1])return halt("Prior response changed; receipt needs review");
 if(priorRecoveryAt===null)priorRecoveryAt=t;if(t-priorRecoveryAt>60000)return halt("Prior response unavailable; receipt needs review");
 const sample=host.priorNeutral(plan[seq-1],reply,uid,aid);if(sample?.state==="changed")return halt("Prior response changed; receipt needs review");
 if(!sample||sample.state!=="match"){priorSample=null;priorStableAt=null;reason="await-prior-visible-idle";show();return}
 if(!priorSample||!host.sameLocal(sample.local,priorSample)){priorSample=sample.local;priorStableAt=t;reason="await-prior-stability";show();return}
 if(t-priorStableAt<3000||t<nextProofAt)return;nextProofAt=t+2000;
 const proof=await authority.completionProof(seq,claim,abort.signal);if(epoch!==id||phase!=="cooldown")return;if(!valid(clock()))return halt("Lease changed during prior proof");if(!proof)return;
 if(proof.userId!==uid||proof.assistantId===uid)return halt("Prior proof identity changed");
 if(!host.acceptPriorNeutral(sample.local,proof,plan[seq-1],reply,uid,aid))return halt("Prior proof does not match current local turn");
 completionSource="coordinator-neutral-v1";recheck=false;stableAt=0;priorRecoveryAt=null;priorSample=null;priorStableAt=null;cooldownUntil=clock()+20000;reason="prior-revalidated";show();return
 }if(host.generationResumed?.()){recheck=true;stableAt=0;cooldownUntil=t+20000;return}if(recheck){const c=completionSource==='coordinator-neutral-v1'?host.trustedCompletion?.():host.completion(plan[seq-1]);if(!c)return;if(!samePrior())return halt("Prior response changed; receipt needs review");if(!stableAt){stableAt=t;return}if(t-stableAt<3000)return;recheck=false;cooldownUntil=t+20000;return}if(!samePrior())return halt("Prior response changed; receipt needs review");if(t<cooldownUntil)return;if(!host.preflight()){reason='await-focus-or-idle';show();return}reason='';phase="ready"}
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
 seq++;phase="response";submittedAt=t;completion=null;stableAt=0;neutralLocal=null;neutralSince=0;nextProofAt=0;coordinatorAccepted=false;reason='await-native-completion';show();
 if(host.send(plan[seq-1])!==true)return halt("Native submission uncertain; no retry");return
 }
 if(phase==="response"){
 if(t-submittedAt>900000)return halt("Native response timeout");
 let c=host.completion(plan[seq-1]);
 if(!c&&neutral&&authority.completionProof&&host.localNeutral){
  if(coordinatorAccepted){c=host.trustedCompletion?.();if(!c)return halt('Coordinator-proved local turn changed')}
  else{
   const local=host.localNeutral(plan[seq-1],neutral[seq-1]);
   if(!local){neutralLocal=null;neutralSince=0;reason=host.reason?.(plan[seq-1])||'await-local-neutral';show();completion=null;stableAt=0;return}
   if(!host.sameLocal(local,neutralLocal)){neutralLocal=local;neutralSince=t;reason='neutral-local-stability';show();return}
   if(t-neutralSince<3000||t<nextProofAt)return;
   nextProofAt=t+2000;reason='await-coordinator-proof';show();
   const proof=await authority.completionProof(seq,claim,abort.signal);
   if(epoch!==id||phase!=='response')return;if(!valid(clock()))return halt('Lease changed during proof read');
   if(!proof)return;
   c=host.acceptNeutral(local,proof);if(!c)return halt('Coordinator proof does not match current local turn');
   coordinatorAccepted=true;
  }
 }
 if(!c||!c.id||!c.assistantId||userIds.has(c.id)||assistantIds.has(c.assistantId)){completion=null;stableAt=0;reason=host.reason?.(plan[seq-1])||'await-native-completion';show();return}
 const key=JSON.stringify([c.id,c.assistantId,c.fingerprint??""]);if(completion!==key){completion=key;stableAt=t;reason='await-stability';show();return}
 if(t-stableAt<3000)return;
 completionSource=c.source||'native';if(completionSource!=='coordinator-neutral-v1')host.clearTrusted?.();
 reason='verifying-receipt';show();
 const r=await authority.verify(seq,claim,{id:c.id,assistantId:c.assistantId,source:completionSource},abort.signal);
 if(epoch!==id||phase!=="response")return;
 const t2=clock();if(!valid(t2)||!r||r.verified!==true||r.jobId!==lease.jobId||r.seq!==seq||r.claimId!==claim.claimId)return halt("Receipt unverified; no continuation");
 const fresh=completionSource==='coordinator-neutral-v1'?host.trustedCompletion?.():host.completion(plan[seq-1]);if(!fresh||JSON.stringify([fresh.id,fresh.assistantId,fresh.fingerprint??""])!==key)return halt("Completion changed during receipt verification");
 const old=ledger.load();if(!old||old.claimId!==claim.claimId||old.seq!==seq)return halt("Receipt journal conflict");
 const committed={...old,verified:true};if(ledger.save(committed)!==true||JSON.stringify(ledger.load())!==JSON.stringify(committed))return halt("Receipt journal unverified");
 userIds.add(c.id);assistantIds.add(c.assistantId);reason='';if(seq===5){phase="complete";show();return}
 priorRecoveryAt=null;priorStableAt=null;priorSample=null;cooldownUntil=t2+20000;phase="cooldown";show();return
 }
 }catch{return halt("Uncertain execution; no retry")}finally{busy=false}
 }return {arm,start,pause,stop,tick,status}
}

function createDirectedHost(d,w,competing=()=>false){
 const native=createChatHost(d,w,competing);let prepared=null,baseU=null,baseA=null,baseLocal=null,trusted=null;
 const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
 const get=()=>native.probe(),route=()=>native.route()?w.location.href:null;
 const safeRead=c=>!!c.route&&c.visible&&c.exact&&c.composer&&!c.attachments&&!c.generating&&!c.blocked;
 const safeSend=c=>safeRead(c)&&d.hasFocus();
 const completed=c=>c.user?.id&&c.assistant?.id&&c.assistant.complete===true&&c.assistant.afterUser===c.user.id;
 const sameLocal=(a,b)=>!!a&&!!b&&a.userNode===b.userNode&&a.assistantNode===b.assistantNode&&a.prompt===b.prompt&&a.reply===b.reply&&a.layout===b.layout&&a.uid===b.uid;
 const uniquePriorKey=(uid,aid)=>Array.from(d.querySelectorAll('[data-turn-key]')).filter(e=>e.getAttribute('data-turn-key')===aid).length===1&&Array.from(d.querySelectorAll('[data-accepted-prompt-id]')).filter(e=>e.getAttribute('data-accepted-prompt-id')===uid).length===1;
 const trustedNow=(allowDraft=false)=>{if(!trusted||!sameLocal(trusted.local,native.neutralSnapshot(allowDraft)))return false;if(!trusted.priorRecovery)return true;const c=get();return (!c.user?.id||c.user.id===trusted.proof.userId)&&(!c.assistant?.id||c.assistant.id===trusted.acceptedAid)&&native.neutralSnapshot(allowDraft)?.userNode?.closest('[data-turn-key]')?.getAttribute('data-turn-key')===trusted.acceptedAid&&uniquePriorKey(trusted.proof.userId,trusted.acceptedAid)};
 function preflight(){const c=get();return !!(safeSend(c)&&c.empty&&(completed(c)||trustedNow()))}
 function prepare(p){const c=get();if(!preflight()||!c.composer)return false;baseU=c.user?.id;baseA=c.assistant?.id;baseLocal=native.neutralSnapshot();prepared=c.composer;return native.insert(prepared,p)}
 function preparedUnsafe(p){const c=get();return !safeSend(c)||c.composer!==prepared||c.user?.id!==baseU||c.assistant?.id!==baseA||(trusted&&!trustedNow(true))||(c.draft!==p&&c.draft!=="")}
 function preparedReady(p){const c=get();return safeSend(c)&&c.composer===prepared&&c.user?.id===baseU&&c.assistant?.id===baseA&&(!trusted||trustedNow(true))&&c.draft===p&&native.canSubmit(prepared,p)}
 function send(p){if(!preparedReady(p))return false;return native.submit(prepared,p)}
 function completion(p){const c=get();if(!safeRead(c)||!c.empty||!completed(c)||!UUID.test(c.user.id)||!UUID.test(c.assistant.id)||c.user.id===baseU||c.assistant.id===baseA||c.user.text!==p)return null;return {id:c.user.id,assistantId:c.assistant.id,fingerprint:c.assistant.text,source:c.assistant.identitySource||'native-identity'}}
 function localNeutral(p,expected){const x=native.neutralSnapshot();return x&&baseLocal&&!sameLocal(x,baseLocal)&&x.userNode!==baseLocal.userNode&&x.assistantNode!==baseLocal.assistantNode&&x.prompt===p&&x.reply===expected?x:null}
 function acceptNeutral(x,proof){if(!sameLocal(x,native.neutralSnapshot())||(x.uid&&x.uid!==proof.userId))return null;trusted={local:x,proof};return {id:proof.userId,assistantId:proof.assistantId,fingerprint:x.reply,source:'coordinator-neutral-v1'}}
 function priorNeutral(p,reply,uid,aid){const c=get();if(!safeRead(c)||!c.empty)return {state:'unavailable'};const x=native.neutralSnapshot();if(!x)return {state:'unavailable'};if(x.prompt!==p||x.reply!==reply||(x.uid&&x.uid!==uid)||(c.user?.id&&c.user.id!==uid)||(c.assistant?.id&&c.assistant.id!==aid))return {state:'changed'};if(x.layout!=='modern'||x.uid!==uid)return {state:'unavailable'};const nativeTurn=x.userNode.closest('[data-turn-key]'),assistantTurn=x.assistantNode.closest('[data-turn-key]');if(!nativeTurn||nativeTurn!==assistantTurn)return {state:'unavailable'};if(nativeTurn.getAttribute('data-turn-key')!==aid)return {state:'changed'};if(!uniquePriorKey(uid,aid))return {state:'unavailable'};return {state:'match',local:x}}
 function acceptPriorNeutral(x,proof,p,reply,uid,aid){if(proof.userId!==uid||proof.assistantId===uid)return false;const q=priorNeutral(p,reply,uid,aid);if(q.state!=='match'||!sameLocal(x,q.local))return false;trusted={local:x,proof,priorRecovery:true,acceptedAid:aid};return true}
 function trustedCompletion(){return trustedNow()?{id:trusted.proof.userId,assistantId:trusted.priorRecovery?trusted.acceptedAid:trusted.proof.assistantId,fingerprint:trusted.local.reply,source:'coordinator-neutral-v1'}:null}
 function reason(p){const c=get();if(!c.route)return'route';if(!c.visible)return'hidden';if(!c.exact)return'composer';if(c.attachments)return'attachment';if(c.blocked)return'host-block';if(c.generating)return'generating';if(!c.empty)return'draft';if(c.user?.text!==p)return'user-pair';if(!c.assistant?.id)return'assistant-identity';if(!c.assistant.complete)return'completion-marker';if(!UUID.test(c.assistant.id)||!UUID.test(c.user.id))return'nonuuid-identity';return'await-stability'}
 function generationResumed(){const c=get();return c.generating||!(completed(c)||trustedNow())}
 function clearTrusted(){trusted=null}
 return {route,visible:()=>!d.hidden,preflight,prepare,preparedUnsafe,preparedReady,send,completion,localNeutral,sameLocal,acceptNeutral,priorNeutral,acceptPriorNeutral,trustedCompletion,reason,generationResumed,clearTrusted};
}
function mountDirectedWidget({d=document,w=window,authority,ledger,messages,neutralReplies=null,now=()=>performance.now()}){
 const ID="crystal-directed-loop-experiment";if(w.location.origin!=="https://chatgpt.com"||!d.body||mount.querySelector('#'+ID))return null;
 const competing=()=>baseBlocked()||!!d.getElementById("crystal-integrated-scratch")||!!d.getElementById("crystal-committee-home-scratch")||!!d.getElementById("crystal-remote-loop")||!!d.getElementById("crystal-directed-loop-experiment");
 const host=d.createElement("div");host.id=ID;host.style.cssText="display:block;margin:8px 0";const root=host.attachShadow({mode:"open"});mount.append(host);
 root.innerHTML='<style>[hidden]{display:none!important}:host{font:14px system-ui;color:#eef4ef}button{font:inherit;border:1px solid #798c85;background:#233b35;color:#eef4ef;padding:9px;border-radius:6px;min-height:40px}button:disabled{opacity:.5}section{padding:12px;border:1px solid #798c85;border-radius:8px;background:#172b25;max-width:280px}p{margin:8px 0}</style><button id="chip" type="button" aria-expanded="false">Directed Loop</button><section id="panel" hidden><strong>Crystal directed test</strong><p>20s cooldown · one authorized experiment</p><p id="status" role="status">Not armed</p><p><button id="five" type="button" aria-pressed="true">5</button> <button id="ten" type="button" aria-pressed="false">10</button></p><p><button id="arm" type="button">Arm</button> <button id="start" type="button">Start</button> <button id="pause" type="button">Pause</button> <button id="stop" type="button">Stop</button></p></section>';
 const $=id=>root.getElementById(id);let budget=5,handle=null,ctrl,selected=false;
 function setBudget(b){budget=b;$("five").setAttribute("aria-pressed",String(b===5));$("ten").setAttribute("aria-pressed",String(b===10));render(ctrl.status())}
 function render(s){directedPhase=s.phase;const active=["ready","prepared","response","cooldown"].includes(s.phase),idle=s.phase==="idle";
 $("status").textContent=(!authority?"Transport not connected. No sends enabled.":competing()?"Another Crystal loop is present. Disable it before arming.":budget===10&&idle?"This experiment authorizes 5 only. Choose 5 to arm.":s.phase+" · "+s.seq+"/5"+(s.reason?" · "+s.reason:"")+(s.phase==="cooldown"?" · "+Math.max(0,Math.ceil((s.cooldownUntil-now())/1000))+"s":""));
 $("five").disabled=$("ten").disabled=!idle;$("arm").disabled=!idle||!authority||budget!==5||competing();$("start").disabled=s.phase!=="armed";$("pause").disabled=!active&&s.phase!=="arming";$("stop").disabled=idle||["stopped","complete","paused"].includes(s.phase);
 if(!active&&handle!==null){w.clearTimeout(handle);handle=null}
 }
 const nope={arm:async()=>null,claim:async()=>null,verify:async()=>null};
 ctrl=createDirectedLoop({host:createDirectedHost(d,w,competing),authority:authority||nope,ledger,messages,neutralReplies,now,onState:render});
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
const neutralPrompt=i=>i<2?'Crystal Radio connectivity test 0'+(i+1)+'. Reply exactly: RADIO-TEST-0'+(i+1)+'-RECEIVED. Do not use tools or modify anything.':'Crystal Radio connectivity continuation. Reply exactly: RADIO-TEST-CONTINUE-RECEIVED. Do not use tools or modify anything.';
const neutralReply=i=>i<2?'RADIO-TEST-0'+(i+1)+'-RECEIVED':'RADIO-TEST-CONTINUE-RECEIVED';
const neutralManifestOK=m=>!Object.hasOwn(m,'neutralProof')||(exact(m.neutralProof,['version','baselineUserId','baselineAssistantId','expectedReplies'])&&m.neutralProof.version===1&&RCHAT.test(m.neutralProof.baselineUserId||'')&&RCHAT.test(m.neutralProof.baselineAssistantId||'')&&m.neutralProof.baselineUserId!==m.neutralProof.baselineAssistantId&&Array.isArray(m.neutralProof.expectedReplies)&&m.neutralProof.expectedReplies.length===5&&m.neutralProof.expectedReplies.every((r,i)=>r===neutralReply(i)&&m.messages[i]===neutralPrompt(i)));
function validManifest(m,reg,wall=Date.now()){return exact(m,['stationId','leaseId','chatId','maxSteps','expiresAt','jobId','deskPath','messages','receiptPaths',...(Object.hasOwn(m||{},'neutralProof')?['neutralProof']:[])])&&Object.entries(reg).every(([k,v])=>m[k]===v)&&m.expiresAt>wall&&RUUID.test(m.jobId||'')&&pathOK(m.deskPath)&&Array.isArray(m.messages)&&m.messages.length===5&&m.messages.every(p=>typeof p==='string'&&p===p.trim()&&p.length>0&&p.length<=4000&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(p))&&m.messages[0]!==m.messages[1]&&m.messages[2]===m.messages[3]&&m.messages[3]===m.messages[4]&&Array.isArray(m.receiptPaths)&&m.receiptPaths.length===5&&new Set(m.receiptPaths).size===5&&m.receiptPaths.every((p,i)=>pathOK(p)&&p.endsWith('/'+String(i+1).padStart(2,'0')+'.md')&&p.slice(0,p.lastIndexOf('/'))===m.receiptPaths[0].slice(0,m.receiptPaths[0].lastIndexOf('/')))&&neutralManifestOK(m)}
function createRadioTransport({origin,secret,fetcher=fetch}){
 const target=parseRadioOrigin(origin);if(!target||!SECRET.test(secret||''))throw Error('Invalid radio configuration');
 const routes=new Set(['status','revoke','register','manifest','poll','claim','finish','witness','completion','stop','workshop-ready','workshop-get','workshop-status','workshop-report','workshop-revision','workshop-stop']),encoder=new TextEncoder();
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
  async completionProof(seq,claim,signal){
   if(!manifest.neutralProof||claim.jobId!==manifest.jobId||claim.seq!==seq)return null;
   const r=await call('completion',{...keys,seq,commandId:claim.commandId,claimId:claim.claimId},signal);if(r.state==='waiting')return null;
   const p=r.proof;if(r.state!=='completion'||!p||Object.entries(keys).some(([k,v])=>p[k]!==v)||p.seq!==seq||p.jobId!==manifest.jobId||p.commandId!==claim.commandId||p.claimId!==claim.claimId||p.source!=='saved-chat-neutral-v1'||p.latestPair!==true||!RCHAT.test(p.userId||'')||!RCHAT.test(p.assistantId||'')||p.userId===p.assistantId||typeof p.contentOmitted!=='boolean')throw Error('Coordinator proof scope');
   if(!Number.isSafeInteger(p.observedAt)||!Number.isSafeInteger(p.confirmedAt)||p.confirmedAt-p.observedAt<3000||wall()-p.confirmedAt>120000||p.confirmedAt>wall()+10000)throw Error('Stale coordinator proof');
   if(seq===1&&(p.previousUserId!==manifest.neutralProof.baselineUserId||p.previousAssistantId!==manifest.neutralProof.baselineAssistantId))throw Error('Baseline proof mismatch');
   if([p.previousUserId,p.previousAssistantId].includes(p.userId)||[p.previousUserId,p.previousAssistantId].includes(p.assistantId))throw Error('Stale message identity');
   const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,'0')).join('');
   if(p.promptDigest!==await hash(manifest.messages[seq-1])||p.replyDigest!==await hash(manifest.neutralProof.expectedReplies[seq-1]))throw Error('Coordinator proof content mismatch');
   return p
  },
  async verify(seq,claim,refs,signal){
   if(claim.jobId!==manifest.jobId||claim.seq!==seq||!RCHAT.test(refs.id||'')||!RCHAT.test(refs.assistantId||''))return null;
   const receiptId=uuid(),receipt={...keys,seq,commandId:claim.commandId,claimId:claim.claimId,receiptId,status:'completed',checkpointPath:manifest.receiptPaths[seq-1],summary:refs.source==='coordinator-neutral-v1'?'Coordinator saved-chat neutral v1 '+refs.id+' assistant '+refs.assistantId:'Verified native user '+refs.id+' assistant identity '+(refs.source==='native-turn-key'?'turn-key':refs.source==='legacy-message-id'?'legacy-message-id':'other')+' '+refs.assistantId};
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
// Private prototype. Assignment plane and progress plane are separate.
// No neutral-proof fallback: arbitrary research completion requires native evidence.
function createWorkshopController({scope,host,io,ledger,now=()=>Date.now(),onState=()=>{}}){
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[a-f0-9]{12}$/;
 const stopConditions=['owner-stop','route-change','hidden','expiry','unsafe-host','budget'];
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),text=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n&&x.trim()===x;
 const path=x=>typeof x==='string'&&x.length<=250&&/^(?:research\/|research-desks\/|mayor-desk\/)[a-zA-Z0-9._/-]+\.md$/.test(x)&&x.split('/').every(n=>n&&n!=='.'&&n!=='..');
 const exact=(a,ks)=>!!a&&Object.keys(a).sort().join('|')===ks.slice().sort().join('|');
 const validAssignment=a=>exact(a,['schema','assignmentId','stationId','leaseId','chatId','goal','deskPath','initialPrompt','continuationPrompt','maxIterations','cooldownMs','expiresAt','stopConditions','receiptScope'])&&a.schema==='crystal-workshop-assignment-v2'&&['stationId','leaseId','chatId'].every(k=>uuid.test(scope[k])&&a[k]===scope[k])&&uuid.test(a.assignmentId)&&text(a.goal,2000)&&path(a.deskPath)&&text(a.initialPrompt,2000)&&text(a.continuationPrompt,2000)&&Number.isSafeInteger(a.maxIterations)&&a.maxIterations>=1&&a.maxIterations<=5&&a.cooldownMs===20000&&Number.isSafeInteger(a.expiresAt)&&a.expiresAt>now()&&a.expiresAt<=now()+3600000&&eq(a.stopConditions,stopConditions)&&a.receiptScope==='native-turn-metadata-v1';
 const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v);
 let nextStatusAt=0,pauseReported=false,missingSince=null,reportState='none',reportBusy=false,reportAttempts=0,reportDue=0;let phase='idle',reason='',job=null,journal=null,baseline=null,observed=null,stableAt=0,due=0,preparedAt=0,submittedAt=0,lastClock=-Infinity,busy=false,epoch=0;
 const status=()=>({phase,reason,completed:journal?.receipts.length??0,budget:journal?.limit??job?.maxIterations??0,revision:journal?.revision??0,reportState,goal:job?.goal??null,deskPath:job?.deskPath??null,initialPrompt:job?.initialPrompt??null,continuationPrompt:journal?.continuation??job?.continuationPrompt??null});
 const show=()=>onState(status()),readNow=()=>{const t=now();if(!Number.isFinite(t)||t<lastClock)throw Error('clock');lastClock=t;return t};
 const live=t=>!!job&&t<job.expiresAt&&(!journal?.revisionExpiresAt||t<journal.revisionExpiresAt)&&host.route()===scope.chatId&&host.visible();
 const save=next=>{if(ledger.save(next)!==true||!eq(ledger.load(),next))throw Error('journal write unverified');journal=next};
 const batch=()=>({schema:'crystal-workshop-report-v2',assignmentId:job.assignmentId,...scope,deskPath:job.deskPath,receipts:journal.receipts,revision:journal.revision,boundaryDigest:journal.boundaryDigest??null,pendingSeq:journal.pending?.seq??null,phase:journal.phase,reason:journal.reason});
 async function publish(){if(!journal||!job)return;try{const r=await io.publish(batch());return r?.state==='recorded'||r?.state==='already-recorded'}catch{return false}}
 async function terminalReport(){if(!journal||!job)return;if(reportBusy||reportState==='recorded'||reportAttempts>=5)return;reportBusy=true;reportState='pending';show();try{reportAttempts++;if(await publish()){reportState='recorded'}else{reportState=reportAttempts>=5?'unverified':'pending';reportDue=now()+2000}}finally{reportBusy=false;show()}}
 function stop(msg='owner-stop'){if(phase==='complete'||phase==='stopped')return false;epoch++;phase='stopped';reason=msg;try{if(journal)save({...journal,phase,reason})}catch{}show();void terminalReport();return false}
 async function arm(){
  if(phase!=='idle'||ledger.load()||host.route()!==scope.chatId||!host.visible()||!host.focused())return false;
  phase='arming';show();const id=++epoch;
  try{const a=await io.getAssignment(scope);if(epoch!==id)return false;if(!validAssignment(a)||!host.observe())return stop('assignment refused');job=Object.freeze(JSON.parse(JSON.stringify(a)));if(!live(readNow())||ledger.load())return stop('scope refused');save({assignmentId:job.assignmentId,...scope,deskPath:job.deskPath,phase:'armed',reason:'',pending:null,receipts:[],revision:0,revisionExpiresAt:null,limit:job.maxIterations,continuation:job.continuationPrompt,override:null,boundaryDigest:null});phase='armed';show();return true}catch{return stop('arm unverified')}
 }
 function start(){try{if(phase!=='armed'||!live(readNow())||!host.focused())return false;baseline=host.observe();if(!baseline)return stop('unsafe baseline');phase='ready';save({...journal,phase});show();return true}catch{return stop('start journal unverified')}}
 function priorOK(t){const current=host.observe();if(current&&!eq(current,baseline))return stop('prior native response changed');if(!current){if(missingSince===null)missingSince=t;if(t-missingSince>60000)return stop('prior native response unavailable');return false}if(missingSince!==null){missingSince=null;if(phase==='cooldown'){due=t+job.cooldownMs;return false}}return true}
 const nextPrompt=()=>journal.receipts.length?(journal.override??journal.continuation):job.initialPrompt;
 async function getStatus(id){const r=await io.status(scope,job.assignmentId,journal.revision);if(epoch!==id)return null;if(!r||!exact(r,['state','revision'])||!['active','pause','resume','stop'].includes(r.state)||!Number.isSafeInteger(r.revision)||r.revision<0)return {state:'stop',revision:journal.revision};return r}
 async function pauseBoundary(){if(!journal.receipts.length)return stop('pause before first completed turn; no send');if(!eq(host.observe(),baseline))return stop('pause boundary changed');const digest=await io.digest(canon(journal.receipts.at(-1)));if(phase==='stopped')return;save({...journal,phase:'paused',reason:'supervisor pause',boundaryDigest:digest});phase='paused';reason='supervisor pause';pauseReported=false;nextStatusAt=readNow()+1000;show();pauseReported=await publish()}
 async function resumeBoundary(r,id){if(r.revision!==journal.revision+1||!pauseReported||!eq(host.observe(),baseline))return stop('resume boundary unverified');const v=await io.readRevision(scope,job.assignmentId,r.revision);if(epoch!==id)return;if(!exact(v,['schema','assignmentId','stationId','leaseId','chatId','revision','priorCounter','boundaryDigest','kind','prompt','remaining','expiresAt'])||v.schema!=='crystal-workshop-revision-v1'||v.assignmentId!==job.assignmentId||['stationId','leaseId','chatId'].some(k=>v[k]!==scope[k])||v.revision!==r.revision||v.priorCounter!==journal.receipts.length||v.boundaryDigest!==journal.boundaryDigest||!['once','continuation','remaining'].includes(v.kind)||(v.kind==='remaining'?(v.prompt!==null||!Number.isSafeInteger(v.remaining)||v.remaining<1||v.remaining>job.maxIterations-journal.receipts.length):(!text(v.prompt,2000)||v.remaining!==null))||!Number.isSafeInteger(v.expiresAt)||v.expiresAt<=readNow()||v.expiresAt>job.expiresAt||!live(readNow())||!eq(host.observe(),baseline)||!eq(ledger.load(),journal))return stop('invalid supervisor revision');save({...journal,revision:v.revision,revisionExpiresAt:v.expiresAt,limit:v.kind==='remaining'?journal.receipts.length+v.remaining:journal.limit,continuation:v.kind==='continuation'?v.prompt:journal.continuation,override:v.kind==='once'?v.prompt:null,phase:'cooldown',reason:'',boundaryDigest:null});phase='cooldown';reason='';due=readNow()+job.cooldownMs;nextStatusAt=readNow()+1000;show()}
 async function boundaryStatus(id){const r=await getStatus(id);if(!r)return false;if(r.state==='stop'||r.revision!==journal.revision)return stop('owner stop or revision/status unverified');if(r.state==='pause'){await pauseBoundary();return false}if(r.state!=='active')return stop('unexpected directive');return true}
 async function tick(){
  if(phase==='complete'||phase==='stopped'){if(reportState==='pending'&&now()>=reportDue)await terminalReport();return}if(busy||!['ready','prepared','response','cooldown','paused'].includes(phase))return;busy=true;const id=epoch;
  try{const t=readNow();if(!live(t))return stop('scope/expiry/visibility changed');
   if(phase==='paused'){if(!eq(ledger.load(),journal))return stop('paused journal changed');if(!priorOK(t))return;if(t<nextStatusAt)return;nextStatusAt=t+1000;if(!pauseReported)pauseReported=await publish();if(epoch!==id)return;const r=await getStatus(id);if(!r)return;if(r.state==='stop')return stop('owner stop');if(r.state==='resume')return await resumeBoundary(r,id);if(r.state!=='pause'||r.revision!==journal.revision)return stop('paused directive changed');return}
   if(phase==='cooldown'){if(!priorOK(t))return;if(t>=nextStatusAt){nextStatusAt=t+1000;if(!await boundaryStatus(id))return}if(t<due)return;phase='ready';show();return}
   if(phase==='ready'){if(!host.focused())return;if(!priorOK(t))return;if(!await boundaryStatus(id))return;if(epoch!==id||!live(readNow())||!host.focused()||!eq(host.observe(),baseline))return stop('ready fence changed');const p=nextPrompt();if(!host.prepare(p))return stop('unsafe composer');preparedAt=t;phase='prepared';show();return}
   if(phase==='prepared'){
    if(t-preparedAt>5000)return stop('prepared send timeout');if(!host.prepared(nextPrompt(),baseline))return stop('prepared native surface changed');
    const directive=await getStatus(id);if(epoch!==id)return;if(!directive||directive.state!=='active'||directive.revision!==journal.revision)return stop('directive raced prepared composer; no send');if(!live(readNow())||!host.focused()||!host.prepared(nextPrompt(),baseline))return stop('send fence changed');
    const seq=journal.receipts.length+1,prompt=nextPrompt();save({...journal,phase:'response',override:null,pending:{seq,prompt,revision:journal.revision,submittedAt:readNow()}});
    phase='response';submittedAt=readNow();observed=null;stableAt=0;show();if(!host.send(prompt,baseline))return stop('native submit uncertain; no retry');return
   }
   if(phase==='response'){
    if(t-submittedAt>900000)return stop('native completion timeout');const c=host.observe();if(!c){observed=null;stableAt=0;return}
    if(c.userId===baseline.userId||c.turnKey===baseline.turnKey)return;
    if(c.prompt!==journal.pending.prompt||!host.newer(baseline,c))return stop('unexpected native pair');
    if(!eq(c,observed)){observed=c;stableAt=t;return}
    if(t-stableAt<3000)return;
    const seq=journal.pending.seq,receipt={seq,revision:journal.pending.revision,userId:c.userId,nativeTurnKey:c.turnKey,source:'native-turn-key-v1',promptSha256:await io.digest(c.prompt),replySha256:await io.digest(c.reply),submittedAt:journal.pending.submittedAt,completedAt:readNow()};
    if(epoch!==id)return;if(!live(readNow())||!eq(host.observe(),c))return stop('native response changed before receipt');
    const complete=seq===journal.limit;save({...journal,phase:complete?'complete':'cooldown',pending:null,receipts:[...journal.receipts,receipt]});baseline=c;phase=journal.phase;due=readNow()+job.cooldownMs;show();if(complete)await terminalReport();else{nextStatusAt=readNow()+1000;await boundaryStatus(id)}return
   }
  }catch{return stop('uncertain assignment execution; no retry')}finally{busy=false}
 }
 return {arm,start,tick,stop,status};
}

// Exact current native pair evidence; no neutral coordinator fallback.
function nativeAssignmentHost(d,w,competing){
 const n=createChatHost(d,w,competing);
 let editor=null;const safe=c=>!!(c.route&&c.visible&&c.exact&&c.composer&&!c.generating&&!c.blocked&&!c.attachments&&c.user?.id&&c.assistant?.id&&c.assistant.identitySource==='native-turn-key'&&c.assistant.complete&&!!c.assistant.text&&c.assistant.afterUser===c.user.id);
 const pair=c=>safe(c)?{userId:c.user.id,turnKey:c.assistant.id,prompt:c.user.text,reply:c.assistant.text}:null;
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const observe=()=>{const c=n.probe();return c.empty?pair(c):null};
 const focused=()=>d.hasFocus();
 function newer(a,b){const ids=[...d.querySelectorAll('[data-turn-key]')].map(x=>x.getAttribute('data-turn-key'));const i=ids.indexOf(a.turnKey),j=ids.indexOf(b.turnKey);return i>=0&&j===i+1&&j===ids.length-1&&ids.lastIndexOf(a.turnKey)===i&&ids.lastIndexOf(b.turnKey)===j}
 function prepare(p){const c=n.probe();if(!focused()||!c.empty||!safe(c))return false;editor=c.composer;return n.insert(editor,p)}
 function prepared(p,base){const c=n.probe();return focused()&&safe(c)&&c.composer===editor&&c.draft===p&&eq(pair(c),base)&&n.canSubmit(editor,p)}
 function send(p,base){return prepared(p,base)&&n.submit(editor,p)}
 return {route:n.route,visible:()=>!d.hidden,focused,observe,newer,prepare,prepared,send}
}

function mountRadioSetup(){
 if(mount.querySelector('#crystal-radio-setup')||!document.body)return null;
 const configKey='private.crystal.radio.v2.device',leaseKey='private.crystal.radio.v2.station',journalKey='private.crystal.radio.v2.journal';
 const host=document.createElement('div');host.id='crystal-radio-setup';host.style.cssText='display:block;margin:8px 0';const root=host.attachShadow({mode:'open'});mount.append(host);
 root.innerHTML='<style>[hidden]{display:none!important}:host{color:#eee;font:14px system-ui}button,a{font:inherit;color:#eee;background:#233b35;border:1px solid #798c85;padding:8px;border-radius:6px}section{max-width:284px;padding:12px;border:1px solid #798c85;background:#172b25;border-radius:8px;overflow-wrap:anywhere}p{margin:8px 0}</style><button id=chip type=button>Radio setup</button><section id=panel hidden><p id=status role=status>Private workshop Radio. No automatic setup.</p><button id=connect type=button>Connect / prepare</button><button id=enable type=button hidden>Enable workshop</button><p id=fingerprint></p><a id=pair hidden target=_blank rel="noopener noreferrer">Approve device securely</a><p><button id=cancel type=button>Stop</button> <button id=newStation type=button>New station</button> <button id=revoke type=button>Revoke radio</button></p></section>';
 const $=id=>root.getElementById(id),say=s=>$('status').textContent=s,load=()=>GM_getValue(configKey,null),save=r=>{GM_setValue(configKey,r);if(JSON.stringify(GM_getValue(configKey,null))!==JSON.stringify(r))throw Error('Device storage unverified')};
 let task=null,ctrl=null,authority=null,workshopTimer=null,workshopId=null,workshopStop=null;
 function scheduleWorkshop(){if(workshopTimer!==null||!ctrl)return;const s=ctrl.status();if(!['ready','prepared','response','cooldown','paused'].includes(s.phase)&&s.reportState!=='pending')return;workshopTimer=setTimeout(async()=>{workshopTimer=null;if(ctrl)await ctrl.tick();scheduleWorkshop()},250)}
 function renderWorkshop(s){directedPhase=s.phase;$('enable').disabled=s.phase!=='idle';say('Workshop '+s.phase+' · '+s.completed+'/'+s.budget+(s.reportState==='pending'?' · report pending':s.reportState==='unverified'?' · report unverified':s.reportState==='recorded'?' · report recorded':s.reason?' · '+s.reason:''));scheduleWorkshop()}
 function stopWorkshop(){ctrl?.stop();scheduleWorkshop();if(workshopId&&workshopStop)void workshopStop(workshopId).catch(()=>{});}
 const route=()=>savedRoute(location.href),readyRecord=r=>r&&parseRadioOrigin(r.origin)===r.origin&&SECRET.test(r.secret||'');
 const pairLink=async r=>{const fp=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(r.secret))),x=>x.toString(16).padStart(2,'0')).join('');$('fingerprint').textContent=fp;$('pair').href=r.origin+'/radio/v2/pair#pair='+fp;$('pair').hidden=false};
 async function exclusive(fn){if(!navigator.locks?.request)throw Error('Browser cannot safely coordinate radio setup');return navigator.locks.request('private-crystal-radio-v2-setup',{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock)throw Error('Another radio setup is active');return fn()})}
 async function prepare(signal){
  const current=route();if(!current){say('Open a saved chat first. Nothing sent.');return}if(baseBlocked()||document.hidden||!document.hasFocus()){say('Pause the local loop or other active tools and use Optimized view before Radio.');return}
  let r=load();
  if(!r){const raw=window.prompt('Enter your own trusted private Radio Worker HTTPS address (not a password).',parseRadioOrigin(GM_getValue('crystal.unified.mailbox.origin.v1',''))||'');if(raw===null)return;const origin=parseRadioOrigin(raw);if(!origin)throw Error('Invalid Radio address');if(!window.confirm('Use this trusted private Radio endpoint? '+origin))return;
   r={origin,secret:'d1.'+Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')};save(r);await pairLink(r);say('Approve this fingerprint at your private portal. Return and press Connect / prepare once.');return
  }
  if(!readyRecord(r))throw Error('Stored configuration invalid');
  const transport=createRadioTransport(r);let status;try{status=await transport('status',{},signal)}catch{await pairLink(r);say('Pairing not verified or endpoint unavailable. Use the secure approval link, then retry once.');return}
  if(status.state!=='ready')throw Error('Pairing not verified');$('pair').hidden=true;$('fingerprint').textContent='';
  let reg=GM_getValue(leaseKey,null);
  if(reg&&!validRegistration(reg,current)){say('Prior station is different or expired. Revoke/reset before a new job.');return}
  if(!reg){if(!window.confirm('Authorize one private workshop in this saved chat, up to five local iterations? Nothing sends until you Enable workshop.'))return;reg={stationId:crypto.randomUUID(),leaseId:crypto.randomUUID(),chatId:current.chatId,maxSteps:5,expiresAt:Date.now()+1800000};GM_setValue(leaseKey,reg);if(JSON.stringify(GM_getValue(leaseKey,null))!==JSON.stringify(reg))throw Error('Station storage unverified')}
  const registered=await transport('register',reg,signal);if(!['registered','already-registered'].includes(registered.state))throw Error('Station unverified');
  const keys={stationId:reg.stationId,leaseId:reg.leaseId,chatId:reg.chatId};say('Station '+reg.stationId.slice(0,8)+' registered. Waiting for your private workshop assignment.');
  const end=performance.now()+60000;
  while(!signal.aborted&&!document.hidden&&!baseBlocked()&&location.href===current.href&&performance.now()<end){
   const result=await transport('workshop-ready',keys,signal);
   if(result.state==='waiting'){await radioWait(2000,signal);continue}
   if(result.state!=='available'||GM_getValue(journalKey,null)){say('Prior assignment unavailable or consumed. No replay.');return}
   const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
   const io={getAssignment:async()=>{const r=await transport('workshop-get',keys);if(r.state!=='assignment')return null;workshopId=r.assignment?.assignmentId;return r.assignment},status:async(_s,id,revision)=>{const r=await transport('workshop-status',{...keys,assignmentId:id,revision});return {state:r.state,revision:r.revision}},readRevision:async(_s,id,revision)=>{const r=await transport('workshop-revision',{...keys,assignmentId:id,revision});return r.state==='revision'?r.revisionRecord:null},publish:batch=>transport('workshop-report',batch),digest:hash};
   workshopStop=id=>transport('workshop-stop',{...keys,assignmentId:id});
   const ledger={load:()=>GM_getValue(journalKey,null),save:v=>{GM_setValue(journalKey,v);return JSON.stringify(GM_getValue(journalKey,null))===JSON.stringify(v)}};
   ctrl=createWorkshopController({scope:keys,host:nativeAssignmentHost(document,window,baseBlocked),io,ledger,onState:renderWorkshop});
   $('enable').hidden=false;$('enable').disabled=false;say('Private workshop ready. Enable once to run locally.');return
  }say('Workshop not received within the bounded window. No sends. Press Connect / prepare to check again when your coordinator is ready.')
 }
 $('chip').onclick=e=>{if(e.isTrusted)$('panel').hidden=!$('panel').hidden};
 $('connect').onclick=e=>{if(!e.isTrusted||task||ctrl)return;task=new AbortController();setupTask=task;$('connect').disabled=true;void exclusive(()=>prepare(task.signal)).catch(()=>say('Radio setup unverified. No sends enabled.')).finally(()=>{task=null;setupTask=null;$('connect').disabled=!!ctrl})};
 $('enable').onclick=async e=>{if(!e.isTrusted||!ctrl||ctrl.status().phase!=='idle')return;$('enable').disabled=true;if(await ctrl.arm()){ctrl.start();scheduleWorkshop()}else renderWorkshop(ctrl.status())};
 $('cancel').onclick=e=>{if(e.isTrusted){task?.abort();stopWorkshop();say('Stopped locally. No further automatic sends.')}};
 $('newStation').onclick=async e=>{
  if(!e.isTrusted||task||!window.confirm('Retire the prior station after confirmed server stop, preserve its journal, and keep this radio pairing? This never resends the prior claim.'))return;
  const r=load(),old=GM_getValue(leaseKey,null);if(!readyRecord(r)||!old||!RUUID.test(old.stationId||'')||!RUUID.test(old.leaseId||'')||!RCHAT.test(old.chatId||'')){say('No valid prior paired station to retire.');return}
  task=new AbortController();setupTask=task;$('newStation').disabled=true;
  try{stopWorkshop();const t=createRadioTransport(r),keys={stationId:old.stationId,leaseId:old.leaseId,chatId:old.chatId},ack=await t('stop',keys,task.signal);if(ack.state!=='stopped')throw Error();
   const archiveKey='private.crystal.radio.v2.retired.v1',archive=GM_getValue(archiveKey,[]);if(!Array.isArray(archive)||archive.length>=20)throw Error('Archive full');
   const saved={registration:old,journal:GM_getValue(journalKey,null),retiredAt:Date.now()},updated=[...archive,saved];GM_setValue(archiveKey,updated);if(JSON.stringify(GM_getValue(archiveKey,null))!==JSON.stringify(updated))throw Error();
   GM_setValue(journalKey,null);GM_setValue(leaseKey,null);if(GM_getValue(leaseKey,null)!==null||GM_getValue(journalKey,null)!==null)throw Error();
   const previous=mount.querySelector('#crystal-directed-loop-experiment');previous?.remove();if(workshopTimer!==null)clearTimeout(workshopTimer);workshopTimer=null;ctrl=null;authority=null;workshopId=null;workshopStop=null;$('enable').hidden=true;directedPhase='idle';say('Prior station retired; pairing retained. Connect / prepare only when you authorize a new job.');
  }catch{say('Retirement incomplete; no resend. Keep the prior stopped station and its archive for review.')}finally{task=null;setupTask=null;$('newStation').disabled=false;$('connect').disabled=!!ctrl}
 };
 $('revoke').onclick=async e=>{if(!e.isTrusted||!window.confirm('Revoke this Radio-only device?'))return;task?.abort();stopWorkshop();const r=load();if(!readyRecord(r))return;try{const x=await createRadioTransport(r)('revoke',{});if(x.state!=='revoked')throw Error();GM_setValue(configKey,null);GM_setValue(leaseKey,null);say('Revoked. Prior journal retained to prevent replay. Reload to pair again.')}catch{say('Stopped locally; server revocation unverified. Approve a revoke from your trusted portal.')}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){task?.abort();if(ctrl&&['arming','armed','ready','prepared','response','cooldown','paused'].includes(ctrl.status().phase))stopWorkshop()}});window.addEventListener('pagehide',()=>{task?.abort();if(ctrl&&['arming','armed','ready','prepared','response','cooldown','paused'].includes(ctrl.status().phase))stopWorkshop()});
 if(!route())say('Open a saved chat before connecting Radio. No auto sends.');
 return Object.freeze({busy:()=>!!setupTask||['arming','armed','ready','prepared','response','cooldown','paused'].includes(directedPhase),stop:()=>{task?.abort();stopWorkshop();say('Radio stopped locally. No future sends.')}});
}
return mountRadioSetup();
}

try{
 const radioMount=document.createElement('div');radioMount.id='crystalRadioMount';radioMount.className='folio-tool-mount';$('crystalSettingsMenu').append(radioMount);
 unifiedRadio=mountUnifiedRadio(radioMount,()=>active||manualPending||recoveryActive||recoveryBusy()||minimalView.isOn()||offscreenView.isOn()||!!lightPerformance?.recording()||competingCrystal()||externalRadio());
 root.addEventListener('click',e=>{const id=e.target?.id;if(radioExclusive()&&['lightDiag','lightRenderTest','lightDiagAgain','lightStatic','lightRender'].includes(id)){e.preventDefault();e.stopImmediatePropagation();$('lightStatus').textContent='Stop Directed Radio before using performance testing tools.'}},true);
}catch{const radioMount=$('crystalRadioMount');if(radioMount)radioMount.textContent='Radio setup unavailable; existing Crystal controls retained.'}
// UI-only routing: existing controller state is never reset by switching cards.
function mountCrystalCardNavigation({root,onLeave=()=>{},refreshInbox=()=>{},fit=()=>{}}){
 const pairs=[['crystalCardLoop','crystalLoopMenu'],['crystalCardPerformance','crystalPerformanceMenu'],['crystalCardTools','crystalToolsMenu'],['crystalCardInbox','crystalInboxMenu'],['crystalCardSettings','crystalSettingsMenu']].map(([button,body])=>({button:root.getElementById(button),body:root.getElementById(body),id:body}));
 if(!pairs.every(p=>p.button&&p.body))throw Error('Crystal menu controls missing');
 let selected=null;
 function choose(id){
  const next=selected===id?null:id;
  if(selected&&selected!==next)onLeave(selected);
  for(const p of pairs){p.body.hidden=true;p.body.open=false;p.button.setAttribute('aria-expanded','false')}
  selected=next;
  if(selected){const p=pairs.find(x=>x.id===selected);if(!p){selected=null;return}p.body.hidden=false;p.body.open=true;p.button.setAttribute('aria-expanded','true');if(selected==='crystalInboxMenu')refreshInbox()}
  fit();
 }
 for(const p of pairs)p.button.addEventListener('click',e=>{if(e.isTrusted)choose(p.id)});
 return Object.freeze({selected:()=>selected,refresh:()=>{if(selected==='crystalInboxMenu')refreshInbox()}});
}
function refreshCrystalInbox(){
 $('crystalInboxVersion').textContent='Running here: 0.19.0-beta.12';
 const d=lightPerformance?.diagnosticState?.()||'idle';
 $('crystalInboxTest').textContent=d==='running'?'Timed diagnostic: recording locally.':d==='ready'?'Timed diagnostic: local report available. Open Performance to copy.':'Timed diagnostic: no local report in this session.';
 const list=$('crystalInboxEvents');list.replaceChildren();
 const rows=diagnostics?.recent?.()||[];
 if(!rows.length){const item=document.createElement('li');item.textContent='No recorded local events yet.';list.append(item)}
 for(const row of rows){const item=document.createElement('li');item.textContent=row.sequence+' · '+row.feature+' · '+row.code;list.append(item)}
}
const crystalCardNav=mountCrystalCardNavigation({root,onLeave:id=>{if(id==='crystalToolsMenu'&&recoveryActive)setRecoveryOpen(false)},refreshInbox:refreshCrystalInbox,fit:fitDock});

})();
