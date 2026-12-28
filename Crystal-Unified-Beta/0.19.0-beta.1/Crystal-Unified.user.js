// ==UserScript==
// @name Crystal Unified Testing Beta
// @namespace crystal.unified.testing.v1
// @version 0.19.0-beta.1
// @description Unified Crystal feature-testing menu; optional views, finite research loops, recovery and private diagnostics. Device testing pending.
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @grant GM_setClipboard
// @grant GM_registerMenuCommand
// @inject-into content
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{'use strict';
const betaHostId='crystal-two-door-beta';
const competingCrystal=()=>Array.from(document.body.children).some(node=>{
  if(node.id===betaHostId)return false;
  if(node.id==='crystal-integrated-scratch'||node.id==='crystal-committee-home-scratch')return true;
  const panel=node.shadowRoot;
  return Boolean(panel?.getElementById('loopStart')&&panel.getElementById('loopReset')&&panel.getElementById('loopPrompt'));
});
if(location.origin!=='https://chatgpt.com'||!document.body||document.getElementById(betaHostId)||competingCrystal())return;
const host=document.createElement('div');host.id=betaHostId;host.style.cssText='position:fixed;right:12px;bottom:80px;z-index:2147483647';
const root=host.attachShadow({mode:'open'});document.body.append(host);
root.innerHTML="<style>[hidden]{display:none!important}button,textarea,input{font:inherit;color:#eee;background:#202938;border:1px solid #64748b;border-radius:6px;padding:8px}textarea,input:not([type=checkbox]){width:100%;box-sizing:border-box}section{background:#10151d;color:#eee;padding:12px;width:min(460px,88vw);max-height:70vh;overflow:auto;font:14px system-ui}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>\n<button id=\"toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"panel\">Crystal</button>\n<button type=\"button\" id=\"crystalMinimalReveal\" hidden title=\"Reveal original ChatGPT page\">Reveal chat</button>\n<button type=\"button\" id=\"crystalOffscreenReveal\" hidden title=\"Turn off offscreen rendering\">Restore normal view</button>\n<button type=\"button\" id=\"manualContinue\" title=\"Send Continue once\">Continue</button><span id=\"manualContinueStatus\" role=\"status\"></span>\n<section id=\"panel\" hidden aria-label=\"Crystal test widget\">\n<h2>Crystal · Testing beta.1</h2>\n<div aria-label=\"Work mode\"><button type=\"button\" id=\"crystalModeOptimized\" aria-pressed=\"true\">Optimized</button><button type=\"button\" id=\"crystalModeLoop\" aria-pressed=\"false\">Crystal Loop</button></div>\n<p id=\"crystalModeStatus\" role=\"status\">Ordinary ChatGPT; optional tools off.</p>\n<details id=\"crystalLoopMenu\" open><summary>Loop controls</summary><p>Nothing runs until you press Start. Choose a finite budget before running.</p><button type=\"button\" id=\"crystalManualToggle\" aria-pressed=\"true\">Continue shortcut: On</button>\n<label>Continuation instruction<textarea id=\"loopPrompt\" rows=\"5\"></textarea></label><button type=\"button\" id=\"loopPaste\">Paste prompt</button><button type=\"button\" id=\"loopDelete\">Delete prompt</button><button type=\"button\" id=\"loopClearDraft\">Clear chat draft</button>\n<fieldset><legend>Iteration budget</legend><button type=\"button\" id=\"budget1\">1</button><button type=\"button\" id=\"budget5\">5</button><button type=\"button\" id=\"budget25\">+25</button><p id=\"budgetStatus\" aria-live=\"polite\"></p></fieldset>\n<label for=\"loopWait20\"><input type=\"checkbox\" id=\"loopWait20\"> Wait 20 seconds after each reply</label><button type=\"button\" id=\"loopStart\">Start / Resume</button><button type=\"button\" id=\"loopPause\">Pause</button><button type=\"button\" id=\"loopReset\">Stop / Reset</button><pre id=\"loopStatus\" role=\"status\"></pre></details>\n<details id=\"crystalPerformanceMenu\"><summary>Performance &amp; keyboard</summary><p>Quiet Crystal checks are optimized automatically. No claim of device-wide speed or avoided resource loading.</p>\n<button type=\"button\" id=\"crystalMinimalToggle\" aria-pressed=\"false\">Minimal view: Off</button><p id=\"crystalMinimalStatus\" role=\"status\"></p>\n<button type=\"button\" id=\"crystalOffscreenToggle\" aria-pressed=\"false\">Offscreen rendering: Off</button><p id=\"crystalOffscreenStatus\" role=\"status\"></p><div id=\"crystalOptimizationMount\"></div></details>\n<details id=\"crystalToolsMenu\"><summary>Recovery &amp; testing tools</summary>\n<button type=\"button\" id=\"crystalRecoveryToggle\" aria-pressed=\"false\">Open Conversation Recovery</button><p id=\"crystalRecoveryStatus\" role=\"status\">0.3.0-beta.1 · source-only / chat ZIP, local export.</p><div id=\"crystalRecoveryMount\" hidden></div>\n<div id=\"crystalMailboxMount\"></div><div id=\"crystalDiagnosticsMount\"><button type=\"button\" id=\"crystalDiagnosticDownload\">Download diagnostic ZIP</button><button type=\"button\" id=\"crystalSafeReset\">Safe reset</button><p id=\"crystalDiagnosticStatus\" role=\"status\">No prompts, replies, URLs or credentials in diagnostics.</p></div></details></section>";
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
let diagnostics=null,optimization=null,modeSyncReady=false,manualEpoch=0,keyboardClose=()=>{},recoveryActive=false,mailboxOpen=false;
const report=(feature,code)=>{try{diagnostics?.record(feature,code)}catch{}};
const toggle=()=>{$('panel').hidden=!$('panel').hidden;$('toggle').setAttribute('aria-expanded',String(!$('panel').hidden));fitDock()};
$('toggle').onclick=toggle;GM_registerMenuCommand('Toggle Crystal',toggle);
const findEditor=()=>{const selectors=['form[data-mobile-composer] textarea#mobile-composer-prompt[data-mobile-composer-prompt]','#prompt-textarea[contenteditable="true"]','textarea#prompt-textarea','form [contenteditable="true"][role="textbox"]','[data-testid="composer"] [contenteditable="true"]','[data-type="unified-composer"] [contenteditable="true"]'];const visibleEditors=[...new Set(selectors.flatMap(sel=>[...document.querySelectorAll(sel)]))].filter(e=>e.getClientRects().length&&!e.closest('[aria-hidden="true"]')&&!e.disabled&&!e.readOnly);if(visibleEditors.length!==1)return null;return visibleEditors[0]};
const loopKey='crystal.unified.loop.v1';
let lc={prompt:"Execute the next most valuable operation under Crystal's adaptive research protocol. Continue productive research, verify findings, preserve results in authorized repositories and transition to other worthwhile investigations. Identify necessary human intervention. Keep chat concise.",...GM_getValue(loopKey,{})};
let remaining=null,finiteAttemptPrompt=null;
let active=false,used=0,stage='ready',due=0,expiry=0,baseA=0,baseU=0,quiet=0,conversation='',prepared='',preparedEditor=null;
let beforeResponse='',lastSnapshot='',lastChange=0,seenResponse=false;
const nativeSurface=()=>{const rs=document.querySelectorAll('ol[data-conversation-transcript][role="list"]'),fs=document.querySelectorAll('form[data-mobile-composer]');if(rs.length!==1||fs.length!==1)return null;const r=rs[0],f=fs[0];return r.contains(f)||f.contains(r)||f.querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length!==1||f.querySelectorAll('button[data-composer-submit]').length!==1?null:{r,f}};
function nativeInteractionRecognized(){const path=location.pathname;if(!/^\/(?:$|(?:c|uc)\/[a-z0-9-]{8,}\/?$|g\/[^/]+\/c\/[a-z0-9-]{8,}\/?$)/i.test(path)||!findEditor())return false;const rs=document.querySelectorAll('ol[data-conversation-transcript][role="list"]'),fs=document.querySelectorAll('form[data-mobile-composer]');if(rs.length||fs.length){const s=nativeSurface();if(s)return minimalView.isOn()||!s.r.querySelector(':scope > :not(li[data-message-role="user"],li[data-message-role="assistant"])');return path==='/'&&rs.length===0&&fs.length===1&&fs[0].querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length===1&&fs[0].querySelectorAll('button[data-composer-submit]').length===1}return true}
const legacyAssist=()=>[...document.querySelectorAll('[data-message-author-role="assistant"]')];
const legacyUser=()=>[...document.querySelectorAll('[data-message-author-role="user"]')];
const nativeTurns=(s,role)=>s.r.querySelectorAll(':scope > li[data-message-role="'+role+'"]');
const latestNative=s=>[...nativeTurns(s,'assistant')].at(-1);
const responseSnapshot=()=>{if(minimalView.isOn())return minimalView.snapshot();const s=nativeSurface();if(s){const last=latestNative(s);return nativeTurns(s,'assistant').length+':'+nativeTurns(s,'user').length+':'+(last?.hasAttribute('data-message-complete')?'complete':'pending')}const a=legacyAssist(),last=a.at(-1);return a.length+':'+legacyUser().length+':'+(last?.textContent?.length||0)};
const countA=()=>{if(minimalView.isOn())return minimalView.countA();const s=nativeSurface();return s?nativeTurns(s,'assistant').length:legacyAssist().length};
const countU=()=>{if(minimalView.isOn())return minimalView.countU();const s=nativeSurface();return s?nativeTurns(s,'user').length:legacyUser().length};
const generating=()=>{if(minimalView.incomplete())return true;const s=nativeSurface(),last=s&&latestNative(s);if(last&&!last.hasAttribute('data-message-complete'))return true;return [...document.querySelectorAll('button,[role="button"]')].some(b=>b.getClientRects().length&&(/^(stop-button|stop generating|stop streaming|stop response|stop generating response)$/i.test(b.getAttribute('data-testid')||'')||/^(stop generating|stop streaming|stop response|stop generating response|stop)$/i.test(b.getAttribute('aria-label')||b.getAttribute('title')||'')))};
const responseActions=()=>document.querySelectorAll('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[data-testid="bad-response-turn-action-button"],button[aria-label="Copy response"],[data-assistant-message-actions][data-message-actions]').length;let baseActions=0;
const completionEvidence=()=>{if(minimalView.isOn())return minimalView.completeAfter(baseA);const s=nativeSurface();if(s)return countA()>baseA&&!!latestNative(s)?.hasAttribute('data-message-complete');const a=legacyAssist(),last=a.at(-1),turn=last?.closest('[data-testid^="conversation-turn-"],article')||last;return a.length>baseA&&responseActions()>baseActions&&!!turn?.querySelector('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[aria-label="Copy response"]')};
const sendButton=()=>{
const e=findEditor();if(!e)return null;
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
 if(!e)return true;const scopes=[e.closest('form'),e.closest('[data-testid="composer"]'),e.closest('[data-type="unified-composer"]')].filter(Boolean);
 return scopes.some(scope=>Boolean(scope.querySelector('[data-testid*="attachment"],[data-testid*="file-preview"],button[aria-label*="remove file" i],button[aria-label*="remove attachment" i],button[aria-label*="remove image" i],button[aria-label*="cancel upload" i]')));
};
const manualHostBlocked=()=>[...document.querySelectorAll('[role="alert"],[data-testid="rate-limit-message"]')].some(x=>x.getClientRects().length&&/rate[- ]limit|usage limit|message limit|limit reached|too many requests|request denied|unable to send|sending failed|not allowed/i.test(x.textContent||''));
manualContinue.addEventListener('click',event=>{
 if(!event.isTrusted||manualPending)return;
 const ownEpoch=++manualEpoch;const finish=(message,hold=0)=>{manualContinueStatus.textContent=message;manualContinue.title=message||'Send Continue once';report('manualContinue',message?'blocked':'activated');if(hold)setTimeout(()=>{if(ownEpoch===manualEpoch){manualPending=false;manualContinue.disabled=false}},hold);else{manualPending=false;manualContinue.disabled=false}};
 manualPending=true;manualContinue.disabled=true;manualContinueStatus.textContent='';
 if(recoveryActive||recoveryBusy())return finish('Close Conversation Recovery and wait for any requested export before sending.');
  if(active||competingCrystal()||(!$('crystalKeyboardPanel').hidden&&!$('panel').hidden))return finish('Pause other research loops and close the local keyboard first.');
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
  if(ownEpoch!==manualEpoch)return;if(!nativeInteractionRecognized()||location.href!==href||findEditor()!==e||active||competingCrystal()||generating()||manualHostBlocked()||manualComposerHasAttachment(e)||!matchesPrompt(e,'Continue'))return finish('Chat changed; check the draft. Nothing sent.');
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
$('loopClearDraft').onclick=()=>{if(active||generating())return loopStatus('Pause and wait for generation to finish');const e=findEditor();if(!e)return loopStatus('Chat editor unavailable');if(manualComposerHasAttachment(e))return loopStatus('Attachment preserved.');if(!readEditor(e))return loopStatus('Chat draft already empty');if(!confirm('Delete the current ChatGPT draft?'))return;e.focus();if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'');e.dispatchEvent(new Event('input',{bubbles:true}))}else{const range=document.createRange();range.selectNodeContents(e);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);document.execCommand('delete',false,null)}loopStatus(readEditor(e)?'Draft could not be cleared; inspect chat':'Draft cleared. Press Start / Resume.')};
$('loopStart').onclick=event=>{if(!event.isTrusted||active||manualPending)return;if(recoveryActive||recoveryBusy())return halt('Close Conversation Recovery and wait for any requested export before starting.');if(!$('crystalKeyboardPanel').hidden&&!$('panel').hidden)return halt('Close the local keyboard before starting a loop.');if(competingCrystal())return halt('Disable other Crystal scripts and reload before starting this beta.');loopSettings();if(!lc.prompt)return halt('Enter continuation instruction');if(remaining===0)return halt('Iteration budget exhausted. Choose 1, 5, or +25, then Start / Resume.');if(remaining===null)return halt('Choose a finite iteration budget before starting.');if(manualHostBlocked())return halt('Host blocked the request. Inspect chat; no retry.');if(!nativeInteractionRecognized())return halt('Unknown or ambiguous chat composer. Inspect chat manually.');optimization?.disablePreview();conversation=location.pathname;active=true;report('loop','started');stage='ready';quiet=0;due=0;waitUntil=null;loopStatus('Waiting for chat editor');scheduleWatchdog()};
$('loopPause').onclick=()=>halt('Paused. Current response may finish.');
$('loopReset').onclick=()=>{halt('Stopped');report('loop','stopped');used=0;remaining=null;stage='ready';loopStatus('Stopped and reset')};
function loopTick(){
if(!active)return;
if(location.pathname!==conversation)return halt('Conversation changed. Resume manually.');if(!nativeInteractionRecognized())return halt('Unknown or ambiguous chat composer. Inspect chat manually.');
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

stage='ready';quiet=0;due=now;finiteAttemptPrompt=null;if(remaining===0)return halt('Iteration budget exhausted. Last response observed.');waitUntil=lc.waitAfterReply===true?performance.now()+optInWaitMs:null;loopStatus(waitUntil===null?'Response complete':'Next prompt in 20s');return}
if(remaining===0)return halt('Iteration budget exhausted.');
if(stage==='verifyInsertion'){if(manualHostBlocked()||manualComposerHasAttachment(preparedEditor)||generating()||findEditor()!==preparedEditor)return halt('Editor changed during insertion');if(matchesPrompt(preparedEditor,prepared)){stage='prepared';expiry=Date.now()+20000;return}if(Date.now()>expiry)return halt('Insertion mismatch: expected '+normalizePrompt(prepared).length+' characters, found '+readEditor(preparedEditor).length+'. Inspect draft.');return}
if(stage==='prepared'){if(manualHostBlocked()||manualComposerHasAttachment(preparedEditor)||generating()||findEditor()!==preparedEditor||!matchesPrompt(preparedEditor,prepared))return halt('Chat draft changed. Inspect chat.');const b=sendButton();if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'){if(Date.now()>expiry)halt('Send control unavailable. Inspect draft.');return}baseActions=responseActions();baseA=countA();baseU=countU();beforeResponse=responseSnapshot();if(remaining!==null){remaining--;finiteAttemptPrompt=normalizePrompt(prepared)}used++;stage='await';expiry=Date.now()+20000;b.click();loopStatus('Submitted continuation');return}

if(generating()){quiet=0;due=0;if(waitUntil!==null)waitUntil=performance.now()+optInWaitMs;loopStatus('Waiting for current response');return}
if(waitUntil!==null){
const left=waitUntil-performance.now();
if(left>0){loopStatus('Next prompt in '+Math.ceil(left/1000)+'s');return}
waitUntil=null;
}
const e=findEditor();if(!e){quiet=0;due=0;loopStatus('Waiting for chat editor (retrying)');return}
if(manualComposerHasAttachment(e))return halt('Attachment preserved; pause and inspect chat.');if(readEditor(e)){if(matchesPrompt(e,lc.prompt)){if(remaining!==null&&finiteAttemptPrompt===readEditor(e))return halt('Previous send is uncertain. Inspect the draft; no automatic retry.');prepared=lc.prompt;preparedEditor=e;stage='prepared';expiry=Date.now()+20000;loopStatus('Resuming matching continuation draft');return}return halt('Existing draft preserved. Use Clear chat draft, then resume.');}

if(!lc.prompt)return halt('Continuation instruction empty');if(!nativeSurface()&&!document.querySelector('[data-message-author-role="assistant"], [data-message-author-role="user"]'))return halt('Unknown conversation layout; inspect chat manually.');
prepared=lc.prompt;preparedEditor=e;
if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,prepared);e.dispatchEvent(new Event('input',{bubbles:true}))}else{if(!document.hasFocus())return halt('Return to this window to use contenteditable composer.');e.focus();document.execCommand('insertText',false,prepared);}
if(!matchesPrompt(e,prepared)){stage='verifyInsertion';expiry=Date.now()+5000;loopStatus('Waiting for editor update');return}
stage='prepared';expiry=Date.now()+20000;loopStatus('Preparing continuation');
}
let watchdogTimer=null;
function scheduleWatchdog(){
 if(watchdogTimer!==null){clearTimeout(watchdogTimer);watchdogTimer=null}
 if(active||minimalView.isOn()||offscreenView.isOn())watchdogTimer=setTimeout(watchdogTick,active?750:1500);
}
function watchdogTick(){
 watchdogTimer=null;
 try{if(minimalView.isOn())minimalView.check(true);if(offscreenView.isOn())offscreenView.check();if(active&&competingCrystal())return halt('Another Crystal build is mounted. Disable it and reload.');if(active)loopTick()}catch(e){halt('Error: '+e.message)}finally{scheduleWatchdog()}
}
loopStatus('Stopped');

// BEGIN CRYSTAL MINIMAL NATIVE VIEW (beta.10)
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

// BEGIN CRYSTAL OPTIONAL OFFSCREEN VIEW (beta.13)
const offscreenView=(()=>{
const MARK='data-crystal-offscreen-body',STYLE='crystal-offscreen-view-style-v01',BODY='section[aria-label="DIL content"]',TRANSCRIPT='ol[data-conversation-transcript][role="list"]',ASSIST='li[data-message-role="assistant"][data-message-complete]',FORM='form[data-mobile-composer]';
const UNSAFE='button,a,input,textarea,select,form,iframe,object,embed,video,audio,canvas,svg,math,details,dialog,[contenteditable],[tabindex],[role="alert"],[role="status"],[role="dialog"],[role="alertdialog"],[aria-live],[data-message-intervention],[data-is-streaming="true"],[aria-busy="true"]';
const t=$('crystalOffscreenToggle'),reveal=$('crystalOffscreenReveal'),status=$('crystalOffscreenStatus');
let enabled=false,transcript=null,composer=null,sheet=null,route='',rootObs=null,outerObs=null;
const marked=new Map(),markedTurns=new Map();
const conflicts=()=>competingCrystal()||!!document.querySelector('[data-crystal-minimal-root],#crystal-early-preview-style-v02,#crystal-compact-reply-style-v01');
function reflect(msg){t.textContent=enabled?'Offscreen rendering: On':'Offscreen rendering: Off';t.setAttribute('aria-pressed',String(enabled));reveal.hidden=!enabled;if(msg!==undefined)status.textContent=msg;if(modeSyncReady)syncMode()}
function captureReading(rootNode){
 if(!rootNode?.isConnected)return null;
 let scroller=document.scrollingElement;
 for(let p=rootNode.parentElement;p&&p!==document.body;p=p.parentElement){if(/auto|scroll|overlay/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+2){scroller=p;break}}
 if(!scroller)return null;
 const top=scroller.scrollTop,gap=scroller.scrollHeight-scroller.clientHeight-top,locationPath=location.pathname;
 if(top<=2)return {scroller,mode:'top',value:top,locationPath};
 if(gap<=2)return {scroller,mode:'bottom',value:gap,locationPath};
 const r=scroller===document.scrollingElement?{left:0,top:0,right:innerWidth,bottom:innerHeight}:scroller.getBoundingClientRect();
 const x=Math.max(1,Math.min(innerWidth-1,r.left+Math.min(28,(r.right-r.left)/2))),y=Math.max(1,Math.min(innerHeight-1,(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2));
 const hit=document.elementFromPoint(x,y);let anchor=hit&&rootNode.contains(hit)?hit.closest('p,pre,h1,h2,h3,h4,h5,h6,li'):null;
 if(!anchor||!rootNode.contains(anchor))anchor=[...rootNode.children].find(t=>{const b=t.getBoundingClientRect();return b.top<=y&&b.bottom>=y});
 if(!anchor)return null;
 return {scroller,mode:'element',anchor,value:anchor.getBoundingClientRect().top,locationPath};
}
function preserveReading(snapshot){
 if(!snapshot||location.pathname!==snapshot.locationPath||!snapshot.scroller.isConnected)return;
 const s=snapshot.scroller;let target;
 if(snapshot.mode==='top')target=snapshot.value;
 else if(snapshot.mode==='bottom')target=s.scrollHeight-s.clientHeight-snapshot.value;
 else{if(!snapshot.anchor?.isConnected)return;target=s.scrollTop+snapshot.anchor.getBoundingClientRect().top-snapshot.value}
 // Synchronous correction only: never write scroll position in a later frame.
 if(Math.abs(s.scrollTop-target)>0.5)s.scrollTop=target;
}

const selected=b=>{const s=getSelection();return !!s&&!s.isCollapsed&&!!(b.contains(s.anchorNode)||b.contains(s.focusNode))};
const safe=b=>b.matches(BODY)&&!b.matches(UNSAFE)&&!b.querySelector(UNSAFE)&&!b.contains(document.activeElement)&&!selected(b)&&getComputedStyle(b).display==='block';
function clearMarks(){
 for(const b of marked.keys())b.removeAttribute(MARK);
 // Native rerendering may clone a marked body; clear this mode's unique attribute on the replacement too.
 for(const b of document.querySelectorAll('['+MARK+']'))b.removeAttribute(MARK);
 marked.clear();markedTurns.clear();
}
function disable(reason='Original view restored.'){
 if(!enabled&&!sheet)return;
 const snapshot=enabled&&location.pathname===route?captureReading(transcript):null;
 enabled=false;rootObs?.disconnect();outerObs?.disconnect();rootObs=outerObs=null;
 // Remove owned stylesheet before clearing its marker attributes.
 sheet?.remove();sheet=null;clearMarks();transcript=composer=null;route='';
 window.removeEventListener('popstate',routeChanged);window.removeEventListener('hashchange',routeChanged);
 preserveReading(snapshot);reflect(reason);scheduleWatchdog();
}
function routeChanged(){disable('Page changed; enable again if you want.')}
function surface(full=false){
 if(location.origin!=='https://chatgpt.com'||!/^\/(c|uc)\/[a-z0-9-]{8,}\/?$/i.test(location.pathname)||conflicts()||!window.CSS?.supports('content-visibility','auto')||!CSS.supports('contain-intrinsic-block-size','auto 100px')||!CSS.supports('selector(:has(*))'))return null;
 const rs=document.querySelectorAll(TRANSCRIPT),fs=document.querySelectorAll(FORM);
 if(rs.length!==1||fs.length!==1||rs[0].contains(fs[0])||fs[0].contains(rs[0])||fs[0].querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length!==1||fs[0].querySelectorAll('button[data-composer-submit]').length!==1)return null;
 const r=rs[0];if(full&&[...r.children].some(n=>!n.matches('li[data-message-role="user"],li[data-message-role="assistant"]')))return null;
 return {r,f:fs[0]};
}
function check(){
 if(!enabled)return false;
 if(!transcript?.isConnected||!composer?.isConnected||!host.isConnected||!sheet?.isConnected||sheet.sheet?.disabled||document.getElementById(STYLE)!==sheet||location.pathname!==route||conflicts()){disable('Page changed; normal view restored.');return false}
 const s=surface();if(!s||s.r!==transcript||s.f!==composer){disable('Native layout changed; normal view restored.');return false}
 return true;
}
function unmark(b){const item=marked.get(b);if(!item)return;b.removeAttribute(MARK);marked.delete(b);markedTurns.delete(item.turn)}
function localChanges(records){
 if(!enabled)return;
 if(!transcript?.isConnected||records.some(r=>r.target===transcript)){disable('Conversation changed; normal view restored.');return}
 // Ignore ordinary streaming work in recent, unmarked turns. Only inspect turns already optimized.
 const dirty=new Set();
 for(const r of records){const target=r.target.nodeType===1?r.target:r.target.parentElement;
  const turn=target?.closest('li[data-message-role]');if(turn&&markedTurns.has(turn))dirty.add(markedTurns.get(turn));
  else if(target&&markedTurns.has(target))dirty.add(markedTurns.get(target));
 }
 for(const b of dirty){const item=marked.get(b);if(!item)continue;
  if(!b.isConnected||!item.turn.contains(b)||item.turn.parentElement!==transcript||!item.turn.matches(ASSIST)||item.turn.matches('[aria-busy="true"],[data-is-streaming="true"]')||!item.turn.querySelector(':scope > [data-message-attribution]')||!item.turn.querySelector(':scope > [data-assistant-message-actions][data-message-actions]')||item.turn.querySelectorAll(BODY).length!==1||!safe(b))unmark(b);
 }
 if(!marked.size)disable('No eligible offscreen content remains.');
}
function externalChanges(records){
 if(!enabled)return;
 if(!transcript?.isConnected||!composer?.isConnected||!sheet?.isConnected||!host.isConnected){disable('Page changed; normal view restored.');return}
 for(const rec of records){if(transcript.contains(rec.target))continue;
  if(composer.contains(rec.target)){check();return}
  if([...rec.addedNodes,...rec.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(TRANSCRIPT+','+FORM+',#'+STYLE+',#crystal-early-preview-style-v02,#crystal-compact-reply-style-v01')||n.querySelector?.(TRANSCRIPT+','+FORM)))){check();return}
 }
}
function enable(){
 if(enabled)return;
 if(minimalView.isOn()){reflect('Turn off Minimal View first.');return}
 if(active||manualPending){reflect('Pause the loop or pending send before enabling.');return}
 const s=surface(true);if(!s||s.r.children.length<24||document.getElementById(STYLE)||document.querySelector('['+MARK+']')){reflect('Long supported chat required; normal view unchanged.');return}
 const reading=captureReading(s.r);if(!reading){reflect('Reading position unavailable; normal view unchanged.');return}
 const eligible=[],v=reading.scroller===document.scrollingElement?{top:0,bottom:innerHeight}:reading.scroller.getBoundingClientRect();
 for(const turn of [...s.r.children].slice(0,-16)){
  if(!turn.matches(ASSIST)||turn.matches('[aria-busy="true"],[data-is-streaming="true"]')||!turn.querySelector(':scope > [data-message-attribution]')||!turn.querySelector(':scope > [data-assistant-message-actions][data-message-actions]'))continue;
  const b=turn.querySelectorAll(BODY);if(b.length!==1||!safe(b[0]))continue;
  const el=b[0],cs=getComputedStyle(el),rect=el.getBoundingClientRect();const pad=['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((sum,k)=>sum+(parseFloat(cs[k])||0),0);
  if(rect.bottom>Math.max(0,v.top)&&rect.top<Math.min(innerHeight,v.bottom))continue;
  const h=Math.max(1,Math.round(rect.height-pad));if(!Number.isFinite(h)||cs.writingMode!=='horizontal-tb')continue;eligible.push({el,h,turn});
 }
 if(!eligible.length){reflect('No eligible older offscreen content.');return}
 transcript=s.r;composer=s.f;route=location.pathname;sheet=document.createElement('style');sheet.id=STYLE;
 sheet.textContent=eligible.map(({h},i)=>TRANSCRIPT+' > '+ASSIST+':not([aria-busy="true"]):not([data-is-streaming="true"]):has(> [data-message-attribution]):has(> [data-assistant-message-actions][data-message-actions]) '+BODY+'['+MARK+'="'+i+'"]:not(:focus-within):not(:is('+UNSAFE+')):not(:has('+UNSAFE+')){content-visibility:auto;contain-intrinsic-block-size:auto '+h+'px;}').join('\n');
 (document.head||document.documentElement).append(sheet);
 if(!sheet.sheet){sheet.remove();sheet=null;transcript=composer=null;route='';reflect('Styles unavailable; normal view unchanged.');return}
 eligible.forEach(({el,turn},i)=>{el.setAttribute(MARK,String(i));marked.set(el,{turn});markedTurns.set(turn,el)});
 enabled=true;
 if(getComputedStyle(eligible[0].el).contentVisibility!=='auto'){disable('Styles unavailable; normal view restored.');return}
 rootObs=new MutationObserver(localChanges);rootObs.observe(transcript,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','aria-busy','role','aria-live','data-message-complete','data-message-role','data-is-streaming','contenteditable','tabindex','data-message-attribution','data-assistant-message-actions','data-message-actions','data-message-intervention']});
 outerObs=new MutationObserver(externalChanges);outerObs.observe(document.documentElement,{childList:true,subtree:true});
 window.addEventListener('popstate',routeChanged);window.addEventListener('hashchange',routeChanged);
 preserveReading(reading);reflect('Older plain replies optimized. New turns restore normal view.');scheduleWatchdog();
}
t.addEventListener('click',e=>{if(e.isTrusted){if(enabled){if(active)halt('Performance view changed. Resume manually.');disable()}else{if(active||manualPending){reflect('Pause the loop or pending send first.');return}optimization?.disablePreview();enable()}}});reveal.addEventListener('click',e=>{if(e.isTrusted){if(active)halt('Performance view changed. Resume manually.');disable()}});
reflect('Optional for long normal-view chats; no content removed.');
return {isOn:()=>enabled,enable,disable,check};
})();
// END CRYSTAL OPTIONAL OFFSCREEN VIEW

// Integrated local keyboard: no network, no automatic send, no native editor focus.
(() => {
'use strict';
const formSelector='form[data-mobile-composer]',editorSelector='textarea#mobile-composer-prompt[data-mobile-composer-prompt]';
let targetRoute='';
let draft='',shift=false,prepared=false,busy=false;
const panel=document.createElement('div');panel.id='crystalKeyboardPanel';panel.hidden=true;panel.setAttribute('aria-label','Independent local keyboard');
const control=document.createElement('button');control.type='button';control.id='crystalKeyboardToggle';control.textContent='Keyboard: Off';control.setAttribute('aria-pressed','false');$('crystalMinimalStatus').after(control,panel);
const output=document.createElement('output');output.id='crystalKeyboardDraft';output.setAttribute('aria-label','Unsent local draft');
output.style.cssText='display:block;white-space:pre-wrap;min-height:2em;border:1px solid #888;margin:6px';
const status=document.createElement('p');status.id='crystalKeyboardStatus';status.setAttribute('role','status');
const keys=document.createElement('div');keys.id='crystalKeyboardKeys';keys.style.cssText='display:flex;flex-wrap:wrap;gap:3px';panel.append(output,status,keys);
function say(s){status.textContent=s}
function render(){output.textContent=draft||'(empty)';panel.dataset.prepared=String(prepared);panel.dataset.shift=String(shift)}
function key(label,work){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-width:38px;min-height:44px;touch-action:manipulation';b.addEventListener('click',event=>{if(!event.isTrusted||panel.hidden||$('panel').hidden||!document.hasFocus()||document.visibilityState!=='visible'){say('Return to this window.');return}work();render()});keys.append(b);return b}
function append(s){if(draft.length+s.length>10000){say('Draft size limit.');return}draft+=s;prepared=false}
for(const char of 'qwertyuiopasdfghjklzxcvbnm0123456789.,?!-')key(char,()=>{append(shift?char.toUpperCase():char);shift=false});
key('Shift',()=>{shift=!shift});key('Space',()=>append(' '));key('Newline',()=>append('\n'));key('Backspace',()=>{const seg=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(draft)].map(x=>x.segment):Array.from(draft);seg.pop();draft=seg.join('');prepared=false});
key('Clear local draft',()=>{draft='';prepared=false;targetRoute=location.pathname;say('Local draft cleared; native input unchanged.')});
function blocked(doc){return [...doc.querySelectorAll('[role="alert"],[data-testid*="rate-limit"]')].some(e=>e.getClientRects().length&&/rate[- ]limit|usage limit|message limit|limit reached|too many requests|request denied|unable to send|sending failed|not allowed/i.test(e.textContent||''))}
function locate(){
 if(location.pathname!==targetRoute||!document.hasFocus()||document.visibilityState!=='visible'||active||manualPending||competingCrystal()||generating())return null;
 const f=document.querySelectorAll(formSelector);
 if(f.length!==1)return null;
 const form=f[0],editors=form.querySelectorAll(editorSelector),submits=form.querySelectorAll('button[data-composer-submit]');
 if(editors.length!==1||submits.length!==1||!form.getClientRects().length)return null;
 const editor=editors[0],send=submits[0];
 if(editor.disabled||editor.readOnly||!editor.getClientRects().length||!send.getClientRects().length||/stop/i.test(send.getAttribute('aria-label')||'')||blocked(document)||form.querySelector('[data-testid*="attachment"],[data-testid*="file-preview"],button[aria-label*="remove file" i],button[aria-label*="remove attachment" i],button[aria-label*="remove image" i],button[aria-label*="cancel upload" i]'))return null;
 return {form,editor,send}
}
function usable(send){return send.isConnected&&!send.disabled&&send.getAttribute('aria-disabled')!=='true'&&(!send.hasAttribute('data-visually-disabled')||send.getAttribute('data-visually-disabled')==='false')}
key('Prepare in native chat',async()=>{
 if(busy||prepared){say('Already prepared or waiting; edit or clear the local draft.');return}
 if(!draft.trim()){say('Local draft is empty.');return}
 const candidate=locate();if(!candidate){say('Native chat unavailable, changed, generating, or blocked. Draft retained.');return}
 const {editor,send}=candidate;if(editor.value!==''){say('Native draft preserved. Local draft retained.');return}
 const value=draft;busy=true;
 try{
  // The widget does not focus the editor, change its inputmode, synthesize trusted events, or click Send.
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(editor,value);
  editor.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true,inputType:'insertText',data:value}));
  await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
  const now=locate();
  if(!now||now.editor!==editor||now.send!==send||editor.value!==value||!usable(send)){say('Not confirmed by the host. Local draft retained. Inspect native chat; no send or retry.');prepared=editor.isConnected&&editor.value===value;render();return}
  prepared=true;say('Native draft prepared. Review it and press the original Send button yourself. Local draft retained.');$('panel').hidden=true;
 }catch{say('Transfer not confirmed. Local draft retained. No send.') }finally{busy=false;render()}
});
control.addEventListener('click',e=>{if(!e.isTrusted||!document.hasFocus()||document.visibilityState!=='visible')return;if(panel.hidden){if(!targetRoute)targetRoute=location.pathname;if(active)halt('Keyboard opened; resume manually after closing it.');panel.hidden=false;control.textContent='Keyboard: On';control.setAttribute('aria-pressed','true');}else{panel.hidden=true;control.textContent='Keyboard: Off';control.setAttribute('aria-pressed','false');}});
keyboardClose=()=>{panel.hidden=true;control.textContent='Keyboard: Off';control.setAttribute('aria-pressed','false');report('keyboard','disabled')};control.addEventListener('click',()=>report('keyboard',panel.hidden?'disabled':'enabled'));
say('Local draft only. Press Prepare in native chat to transfer; no automatic sending.');render();
})();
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
  return Object.freeze({record,download,reset,bind});
}


// Integrated derived adaptation of Crystal Early Preview 0.2.0-beta.2 and
// Resource Census 0.1.0-beta.1. No standalone host, network, or background census.
// Original pinned sources and differences in PERFORMANCE-INTEGRATION.md.
function createCrystalOptimization({root,mount,onStateChange=()=>{},canActivate=()=>true}){
if(!root||!mount||!root.contains(mount))throw Error("Optimization mount unavailable");
const ROOT="data-cr-early-root", EXEMPT="data-cr-early-exempt", TRACK="data-cr-early-tracked", OPEN="data-cr-early-open";
const SUMMARY="data-cr-early-summary", PREVIEW="data-cr-early-preview", PANEL="data-cr-early-panel", STYLE="crystal-early-preview-style-v02";
const CONFLICT="crystal-compact-reply-style-v01", TRANSCRIPT='ol[data-conversation-transcript][role="list"]', BODY='section[aria-label="DIL content"]';
const USER='li[data-message-role="user"]', ASSIST='li[data-message-role="assistant"]', COMPLETE="data-message-complete";
const UNSAFE='iframe,video,audio,object,embed,form,input,textarea,select,[contenteditable="true"],[role="dialog"],[role="alert"],[role="alertdialog"],[role="status"],[aria-live],[data-message-intervention],[data-testid*="rate-limit"],button:not([aria-label="Copy code"])';
const scoped=`[${ROOT}="on"] > ${USER} + ${ASSIST}:not([${EXEMPT}]):not([${OPEN}]):is(:not([${COMPLETE}]),[${TRACK}]):has(> [data-message-attribution]):has(> [data-assistant-message-actions][data-message-actions]) ${BODY}:not(:is(${UNSAFE})):not(:has(${UNSAFE})):not(:focus-within)`;
const css=`${scoped}{display:none!important}
[${SUMMARY}]{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;min-width:0;padding:5px 0;color:inherit}
[${SUMMARY}] .cr-early-phase{grid-column:1;font-size:.82em;color:inherit;opacity:.8}
[${SUMMARY}] [${PREVIEW}]{grid-column:1;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;overflow-wrap:anywhere;white-space:normal}
[${SUMMARY}] button{grid-column:2;grid-row:1/3}
[${SUMMARY}] button,[${PANEL}] button{font:inherit;color:CanvasText;background:Canvas;border:1px solid currentColor;border-radius:6px;padding:5px 9px;min-height:44px;cursor:pointer}
[${SUMMARY}] button:focus-visible,[${PANEL}] button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
[${PANEL}]{position:fixed;top:72px;right:12px;z-index:1001;display:flex;gap:5px;align-items:center;max-width:calc(100vw - 24px);background:Canvas;color:CanvasText;border:1px solid currentColor;border-radius:8px;padding:4px;font:12px system-ui}
[${PANEL}] span{max-width:15ch;overflow-wrap:anywhere}`;
function routeAllowed(path){return path==="/"||/^\/(?:c|uc)\/[a-z0-9-]{8,}\/?$/i.test(path)}
function createEarly({document:doc,getPath,onChange,allowed}){
 const w=doc.defaultView;
 const owned=new Map(),exempted=new Set(),dirty=new Set();
 let enabled=false,root=null,route=null,style=null,rootObserver=null,docObserver=null,timer=0,destroyed=false;
 let reason="Off";
 const set=(e,k,v)=>{if(e.getAttribute(k)!==v)e.setAttribute(k,v)};
 const remove=(e,k)=>{if(e.hasAttribute(k))e.removeAttribute(k)};
 function setText(e,value){if(e&&e.textContent!==value)e.textContent=value}
 function installStyle(){
  if(style?.isConnected)return;
  if(doc.getElementById(STYLE))return;
  style=doc.createElement("style");style.id=STYLE;style.textContent=css;(doc.head||doc.documentElement).append(style);
 }
 function getRoot(){const x=doc.querySelectorAll(TRANSCRIPT);return x.length===1?x[0]:null}
 function reflect(){
  onChange({enabled,tracked:owned.size,reason:enabled?(owned.size?`${owned.size} preview${owned.size===1?"":"s"}`:"Ready"):reason});
 }
 function exempt(turn){
  if(!turn||turn.parentElement!==root)return;
  set(turn,EXEMPT,"1");exempted.add(turn);
 }
 function eligible(turn){
  if(!root||turn.parentElement!==root||!turn.matches(ASSIST)||!turn.previousElementSibling?.matches(USER))return null;
  const bodies=turn.querySelectorAll(BODY);
  if(bodies.length!==1)return null;
  const body=bodies[0],direct=[...turn.children];
  const actions=direct.filter(e=>e.hasAttribute("data-assistant-message-actions")&&e.hasAttribute("data-message-actions"));
  if(actions.length!==1||direct.filter(e=>e.hasAttribute("data-message-attribution")).length!==1||body.contains(actions[0])||actions[0].contains(body)||body.matches(UNSAFE)||body.querySelector(UNSAFE))return null;
  return body;
 }
 function previewText(body){
  const walker=doc.createTreeWalker(body,w.NodeFilter.SHOW_TEXT);
  let text="",node,n=0;
  while(text.length<220&&n++<64&&(node=walker.nextNode())){
   const el=node.parentElement;if(!el||el.closest('script,style,button,svg,canvas,[aria-hidden="true"]'))continue;
   text+=(text?" ":"")+node.data.slice(0,Math.max(0,220-text.length));
  }
  return text.replace(/\s+/g," ").trim().slice(0,220)||"Receiving reply…";
 }
 function ownedFocus(body){
  const sel=w.getSelection?.();return body.contains(doc.activeElement)||!!(sel&&!sel.isCollapsed&&(body.contains(sel.anchorNode)||body.contains(sel.focusNode)));
 }
 function update(item){
  if(!item.summary.isConnected||!item.body.isConnected)return;
  setText(item.preview,previewText(item.body));
  setText(item.phase,item.turn.hasAttribute(COMPLETE)?"Reply received":"Receiving reply");
 }
 function markDirty(item){
  dirty.add(item);if(timer)return;
  timer=w.setTimeout(()=>{timer=0;if(enabled){for(const x of dirty)if(owned.get(x.turn)===x)update(x)}dirty.clear()},125);
 }
 function release(item,markExempt=true){
  if(markExempt)exempt(item.turn);
  remove(item.turn,TRACK);remove(item.turn,OPEN);
  item.summary.remove();dirty.delete(item);owned.delete(item.turn);
 }
 function track(turn,body){
  if(ownedFocus(body)){exempt(turn);return}
  const summary=doc.createElement("div");set(summary,SUMMARY,"");
  const phase=doc.createElement("span");phase.className="cr-early-phase";phase.setAttribute("role","status");
  const preview=doc.createElement("span");set(preview,PREVIEW,"");
  const button=doc.createElement("button");button.type="button";button.textContent="Expand";set(button,"aria-expanded","false");
  summary.append(phase,preview,button);body.before(summary);set(turn,TRACK,"1");
  const item={turn,body,summary,phase,preview,button};owned.set(turn,item);update(item);
  button.addEventListener("click",()=>{
   if(!enabled||owned.get(turn)!==item||eligible(turn)!==body||!summary.isConnected||!style?.isConnected){release(item);reflect();return}
   const open=turn.hasAttribute(OPEN);
   if(open){if(ownedFocus(body))return;remove(turn,OPEN)}else set(turn,OPEN,"1");
   setText(button,open?"Expand":"Collapse");set(button,"aria-expanded",String(!open));
   if(open&&w.getComputedStyle(body).display!=="none")release(item);
   reflect();
  });
  // If CSS is unavailable or blocked, reveal everything and remove disclosure.
  if(w.getComputedStyle(body).display!=="none")release(item);
 }
 function inspect(turn,structural=true){
  if(!turn||turn.parentElement!==root||!turn.matches(ASSIST))return;
  const item=owned.get(turn);
  if(item){
   if(!item.summary.isConnected||item.summary.parentElement!==item.body.parentElement||!item.body.isConnected||(structural&&eligible(turn)!==item.body)||(!turn.hasAttribute(OPEN)&&ownedFocus(item.body))){release(item);return}
   if(turn.hasAttribute(COMPLETE))setText(item.phase,"Reply received");
   markDirty(item);return;
  }
  if(turn.hasAttribute(EXEMPT)||turn.hasAttribute(COMPLETE))return;
  if(!turn.previousElementSibling?.matches(USER)){exempt(turn);return;}
  const body=eligible(turn);
  if(!body){if(turn.querySelector(BODY))exempt(turn);return;}
  track(turn,body);
 }
 function prune(){
  for(const item of owned.values())if(item.turn.parentElement!==root)release(item,false);
  for(const turn of exempted)if(turn.parentElement!==root){remove(turn,EXEMPT);exempted.delete(turn)}
 }
 function contextOkay(checkRoot=false){
  if(!enabled)return false;
  if(!allowed()){disable("Incompatible view: original restored");return false;}
  if(doc.getElementById(CONFLICT)){disable("Disable beta.1");return false;}
  if(!style?.isConnected){disable("Style unavailable");return false;}
  const nextPath=getPath();
  if(nextPath!==route){
   // Normal creation from the empty home may change URL while preserving the transcript.
   if(route==="/"&&routeAllowed(nextPath)&&nextPath!=="/"&&root?.isConnected&&getRoot()===root)route=nextPath;
   else{disable("New page: enable again");return false;}
  }
  if(!root?.isConnected||(checkRoot&&getRoot()!==root)){disable("View changed: enable again");return false;}
  return true;
 }
 function reconcile(){
  if(!contextOkay(true))return;
  prune();for(const t of root.children)inspect(t,true);reflect();
 }
 function owner(node){
  const element=node.nodeType===1?node:node.parentElement;
  if(!element||element.closest("["+SUMMARY+"]"))return null;
  let e=element.closest(ASSIST);return e?.parentElement===root?e:null;
 }
 function rootChanges(records){
  if(!contextOkay())return;
  const touched=new Map();let direct=false,needsReflection=false;
  for(const r of records){
   if(r.target===root){direct=true;continue}
   const turn=owner(r.target);
   if(turn){touched.set(turn,(touched.get(turn)||false)||r.type!=="characterData");if(r.type!=="characterData")needsReflection=true}
  }
  if(direct){prune();for(const turn of root.children)inspect(turn,true);needsReflection=true}
  else for(const [turn,structure] of touched)inspect(turn,structure);
  if(needsReflection)reflect();
 }
 function docChanges(records){
  if(!contextOkay())return;
  // Only look for changes outside the active transcript. Avoid global scans on token updates.
  for(const r of records){
   if(root.contains(r.target))continue;
   if(r.target.contains?.(root)){reconcile();return;}
   if([...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(TRANSCRIPT)||n.querySelector?.(TRANSCRIPT)))){reconcile();return}
  }
 }
 const onNav=()=>reconcile();
 function enable(){
  if(destroyed||enabled)return;
  if(!allowed()){reason="Use Optimized mode with offscreen rendering off";reflect();return}
  if(!routeAllowed(getPath())){reason="Unsupported route";reflect();return}
  if(doc.getElementById(CONFLICT)){reason="Disable beta.1";reflect();return}
  if(!w.CSS?.supports("selector(:has(*))")){reason="CSS unsupported";reflect();return}
  root=getRoot();if(!root){reason="Unsupported transcript";reflect();return}
  installStyle();if(!style?.isConnected){reason="Style unavailable";reflect();return}
  route=getPath();enabled=true;reason="Ready";
  // Preserve all existing turns, including any response already streaming.
  for(const child of root.children)if(child.matches(ASSIST))exempt(child);
  set(root,ROOT,"on");
  rootObserver=new w.MutationObserver(rootChanges);
  rootObserver.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:[COMPLETE,"data-message-role","aria-label","data-assistant-message-actions","data-message-actions","data-message-attribution","role","aria-live","data-message-intervention","data-testid","contenteditable"]});
  docObserver=new w.MutationObserver(docChanges);docObserver.observe(doc.documentElement,{childList:true,subtree:true});
  w.addEventListener("popstate",onNav);w.addEventListener("hashchange",onNav);
  reflect();
 }
 function disable(message="Off"){
  enabled=false;reason=message;rootObserver?.disconnect();docObserver?.disconnect();rootObserver=docObserver=null;
  w.removeEventListener("popstate",onNav);w.removeEventListener("hashchange",onNav);
  if(timer)w.clearTimeout(timer);timer=0;dirty.clear();
  if(root)remove(root,ROOT);
  for(const item of owned.values())release(item,false);
  for(const turn of exempted)remove(turn,EXEMPT);exempted.clear();
  root=null;route=null;
  style?.remove();style=null;
  reflect();
 }
 function destroy(){disable();destroyed=true;}
 return {enable,disable,destroy,reconcile,stats:()=>({enabled,tracked:owned.size,reason})};
}

const CAP=1000;
const groups=Object.freeze(['Scripts','Images','Fetch / XHR','CSS / link initiated','Audio / video','Frames','Other']);
const byType=Object.freeze({script:0,img:1,image:1,fetch:2,xmlhttprequest:2,css:3,link:3,audio:4,video:4,iframe:5,frame:5});
const metric=()=>({entries:0,positiveTransfer:0,zeroTransferReportedWithBody:0,unknownTransfer:0,reportedTransferBytes:0,reportedEncodedBytes:0,reportedDecodedBytes:0,positiveBodyEntries:0,unreportedOrEmptyBodyEntries:0,overflow:false});
const valid=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
function add(row,key,n){if(!valid(n)||n===0)return;const next=row[key]+n;if(!Number.isSafeInteger(next)){row[key]=Number.MAX_SAFE_INTEGER;row.overflow=true}else row[key]=next}
function accrue(row,e){
 const t=e?.transferSize,b=e?.encodedBodySize,d=e?.decodedBodySize,body=(valid(b)&&b>0)||(valid(d)&&d>0);
 row.entries++;
 if(valid(t)&&t>0)row.positiveTransfer++;
 else if(t===0&&body)row.zeroTransferReportedWithBody++;
 else row.unknownTransfer++;
 if(body)row.positiveBodyEntries++;else row.unreportedOrEmptyBodyEntries++;
 add(row,'reportedTransferBytes',t);add(row,'reportedEncodedBytes',b);add(row,'reportedDecodedBytes',d);
}
function summarize(entries){
 if(!Array.isArray(entries))return {available:false,reason:'Resource timing entries unavailable.'};
 const recent=entries.slice(-CAP),rows=groups.map(category=>({category,...metric()})),totals=metric();
 for(const e of recent){const type=e?.initiatorType;const i=typeof type==='string'&&Object.hasOwn(byType,type)?byType[type]:6;accrue(rows[i],e);accrue(totals,e)}
 return {available:true,source:'Retained browser Resource Timing entries only',availableEntries:entries.length,sampleLimit:CAP,omittedBySampleLimit:Math.max(0,entries.length-CAP),coverage:'Earlier entries may be absent; missing or opaque sizes are not zero cost. Not a CPU, RAM or complete network measure.',transferNote:'Reported transfer includes browser header estimates; zero with body may be cache or other zero-transfer reporting.',rows,totals};
}
function take(perf=performance){try{return summarize(perf.getEntriesByType('resource'))}catch{return {available:false,reason:'Resource timing unavailable in this browser.'}}}


const doc=mount.ownerDocument;
function node(tag,text,parent){const el=doc.createElement(tag);if(text)el.textContent=text;if(parent)parent.append(el);return el}
function button(text,parent){const b=node("button",text,parent);b.type="button";return b}
let lastReport=null,censusActive=false,earlyEnabled=false;
const earlyControl=button("Compact / Early preview: Off",mount);
earlyControl.setAttribute("aria-pressed","false");
const earlyStatus=node("p","New replies only. Visual compaction, not network prevention.",mount);
earlyStatus.setAttribute("role","status");
const censusControl=button("Resource Census: Off",mount);censusControl.setAttribute("aria-pressed","false");
const censusPanel=node("div","",mount);censusPanel.hidden=true;
const state=()=>({earlyPreview:earlyEnabled,resourceCensus:censusActive});
const notify=()=>{try{onStateChange(state())}catch(_){}};
const permitted=()=>{try{return canActivate()===true}catch(_){return false}};
const earlyView=createEarly({document:doc,getPath:()=>location.pathname,allowed:permitted,onChange:s=>{
 const next=!!s.enabled,changed=earlyEnabled!==next;earlyEnabled=next;const label="Compact / Early preview: "+(next?"On":"Off");if(earlyControl.textContent!==label)earlyControl.textContent=label;if(earlyControl.getAttribute("aria-pressed")!==String(next))earlyControl.setAttribute("aria-pressed",String(next));if(earlyStatus.textContent!==s.reason)earlyStatus.textContent=s.reason;if(changed)notify()
}});
earlyControl.addEventListener("click",e=>{if(e.isTrusted)earlyEnabled?earlyView.disable():earlyView.enable()});
function closeCensus(){
 censusPanel.replaceChildren();censusPanel.hidden=true;
 censusControl.textContent="Resource Census: Off";censusControl.setAttribute("aria-pressed","false");
 censusActive=false;lastReport=null;notify()
}
function openCensus(){
 if(censusActive)return;censusActive=true;
 censusControl.textContent="Resource Census: On";censusControl.setAttribute("aria-pressed","true");censusPanel.hidden=false;
 node("p","Capture reads retained resource entries once. Missing sizes are unknown; no requests are sent or blocked. Totals do not measure RAM or overall speed.",censusPanel);
 const capture=button("Capture",censusPanel),clear=button("Clear",censusPanel),close=button("Close",censusPanel),summary=node("p","",censusPanel),output=node("pre","",censusPanel);
 summary.setAttribute("aria-live","polite");output.setAttribute("aria-label","Resource timing aggregate");
 output.style.cssText="max-height:30vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere";
 capture.addEventListener("click",e=>{if(!e.isTrusted||!censusActive)return;lastReport=take();output.textContent=JSON.stringify(lastReport,null,2);summary.textContent=lastReport.available?lastReport.totals.entries+" retained entries · "+lastReport.totals.reportedTransferBytes.toLocaleString()+" reported transfer bytes · "+lastReport.totals.unknownTransfer+" unknown transfer sizes.":lastReport.reason;notify()});
 clear.addEventListener("click",e=>{if(!e.isTrusted)return;lastReport=null;output.textContent="";summary.textContent="";notify()});
 close.addEventListener("click",e=>{if(e.isTrusted)closeCensus()});notify()
}
censusControl.addEventListener("click",e=>{if(e.isTrusted)censusActive?closeCensus():openCensus()});
return {
 disablePreview(){earlyView.disable()},
 disableAll(){earlyView.disable();closeCensus()},
 state,
 resourceSummary:()=>lastReport===null?null:JSON.parse(JSON.stringify(lastReport))
};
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
  for (const id of ["crystalMinimalReveal", "crystalOffscreenReveal"]) {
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
  const modes = make("div", "folio-mode-frame");
  const modeLabel = make("p", "folio-label", "Working mode");
  const modeRow = make("div", "folio-mode-row");
  const opt = find("crystalModeOptimized");
  const lp = find("crystalModeLoop");
  if (opt) { opt.classList.add("folio-mode-choice"); modeRow.append(opt); }
  if (lp) { lp.classList.add("folio-mode-choice"); modeRow.append(lp); }
  if (modeRow.childElementCount) {
    modes.append(modeLabel, modeRow, make("p", "folio-note", "Choose a working view. Start a loop separately."));
    header.append(modes);
  }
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
  for (const id of ["crystalRecoveryMount","crystalDiagnosticsMount","crystalOptimizationMount","crystalMailboxMount"])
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
  #folioDock #crystalMinimalReveal,#folioDock #crystalOffscreenReveal{flex:1 1 120px;background:#352c21;border-color:#a28d65;color:var(--folio-gold)}
  #folioDock .folio-dock-status{word-break:break-word;color:var(--folio-muted)!important;background:transparent!important;max-width:240px;padding:4px 2px 1px;font-size:12px}
  #folioDock .folio-dock-status:empty{display:none!important}
  #panel #crystalKeyboardPanel{padding:6px;margin:7px 0;border:1px solid var(--folio-line);border-radius:10px;min-width:0}
  #panel #crystalKeyboardPanel button{min-width:32px;margin:2px;padding:5px 7px;touch-action:manipulation}
  @media(max-width:350px){
    #panel{padding:10px;border-radius:12px}
    #panel details{padding:6px 8px}
    #panel .folio-mode-choice{font-size:13px}
    #folioDock button{padding:7px 8px}
  }
`;


// Unified coordination: modules own only their own view state. No automatic loop, capture, or outbound request.
let lastMode='optimized',lastOffscreen=false,lastRecovery=false,lastOpt={earlyPreview:false,resourceCensus:false};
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
function guardRecoveryControls(){const sh=$('crystalRecoveryMount')?.querySelector('#crystal-conversation-recovery-structured')?.shadowRoot;if(!sh||guardedRecoveryRoots.has(sh))return;guardedRecoveryRoots.add(sh);sh.addEventListener('click',e=>{const t=e.target?.closest?.('#full,#source');if(!t)return;if(!e.isTrusted||!recoveryActive||$('crystalRecoveryMount').hidden||$('panel').hidden||sh.getElementById('panel')?.hidden||active||manualPending||minimalView.isOn()){e.preventDefault();e.stopImmediatePropagation();report('recovery','blocked')}},true)}
function recoveryBusy(){const sh=$('crystalRecoveryMount')?.querySelector('#crystal-conversation-recovery-structured')?.shadowRoot;return !!(sh?.getElementById('full')?.disabled||sh?.getElementById('source')?.disabled)}
function setRecoveryOpen(on){
 const mount=$('crystalRecoveryMount'),btn=$('crystalRecoveryToggle');
 if(on){
  if(minimalView.isOn()||active||manualPending){$('crystalRecoveryStatus').textContent='Pause the loop and choose Optimized before opening Recovery.';report('recovery','blocked');return}
  const result=mountCrystalRecovery(mount);
  recoveryActive=!!result.ok;mount.hidden=!recoveryActive;if(recoveryActive)guardRecoveryControls();$('crystalRecoveryStatus').textContent=result.status;
  report('recovery',result.ok?'enabled':'failed');
 }else{const busy=recoveryBusy();recoveryActive=false;mount.hidden=true;$('crystalRecoveryStatus').textContent=busy?'Recovery closed; requested export may finish under its original route guard. No new loop or Continue until it finishes.':'Recovery closed. No capture running.';report('recovery','disabled')}
 btn.textContent=recoveryActive?'Close Conversation Recovery':'Open Conversation Recovery';btn.setAttribute('aria-pressed',String(recoveryActive));
}
function changeMode(mode){
 if(mode==='loop'&&recoveryBusy()){$('crystalModeStatus').textContent='Wait for requested recovery export before entering Crystal Loop.';report('mode','blocked');return}if(mode===lastMode&&mode===(minimalView.isOn()?'loop':'optimized'))return;
 if(active)halt('Mode changed. Resume manually.');
 cancelManual();
 if(mode==='loop'){
  if(recoveryActive)setRecoveryOpen(false);
  optimization?.disablePreview();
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
optimization=createCrystalOptimization({root,mount:$('crystalOptimizationMount'),canActivate:()=>!minimalView.isOn()&&!offscreenView.isOn()&&!competingCrystal()&&!active&&!manualPending,onStateChange:s=>{for(const key of ['earlyPreview','resourceCensus'])if(lastOpt[key]!==s[key])report(key,s[key]?'enabled':'disabled');lastOpt=s}});
function safeReset(){
 halt('Safe reset. Start again manually.');cancelManual();
 if(minimalView.isOn())minimalView.disable('Original view restored.');
 if(offscreenView.isOn())offscreenView.disable('Original view restored.');
 optimization.disableAll();keyboardClose();setRecoveryOpen(false);portalOpen(false);
 $('manualContinue').hidden=false;$('manualContinueStatus').hidden=false;$('crystalManualToggle').textContent='Continue shortcut: On';$('crystalManualToggle').setAttribute('aria-pressed','true');
 $('loopWait20').checked=false;loopSettings();remaining=null;used=0;stage='ready';loopStatus('Stopped; choose a new finite budget.');resetPlacement();fitDock();syncMode();
 return !minimalView.isOn()&&!offscreenView.isOn()&&!optimization.state().earlyPreview&&!optimization.state().resourceCensus&&!active&&!manualPending&&$('crystalKeyboardPanel').hidden&&!recoveryActive&&!mailboxOpen&&!$('loopWait20').checked;
}
diagnostics=createCrystalDiagnostics({version:'0.19.0-beta.1',readState:()=>({mode:minimalView.isOn()?'loop':'optimized',toggles:{quiet:true,offscreen:offscreenView.isOn(),compact:optimization.state().earlyPreview,earlyPreview:optimization.state().earlyPreview,minimal:minimalView.isOn(),keyboard:!$('crystalKeyboardPanel').hidden,recovery:recoveryActive,resourceCensus:optimization.state().resourceCensus,delay:$('loopWait20').checked,manualContinue:!$('manualContinue').hidden,mailbox:mailboxOpen,loop:active}}),onReset:safeReset});
diagnostics.bind({downloadButton:$('crystalDiagnosticDownload'),resetButton:$('crystalSafeReset'),status:$('crystalDiagnosticStatus')});
$('loopWait20').addEventListener('change',()=>report('delay',$('loopWait20').checked?'enabled':'disabled'));
modeSyncReady=true;syncMode();report('widget','initialized');report('quiet','enabled');
applyFolioStyle(root,host);
const shortViewportStyle=document.createElement('style');shortViewportStyle.textContent='@media(max-height:450px){#panel{max-height:max(80px,calc(100vh - 165px));max-height:max(80px,calc(100dvh - 165px))}#folioDock .folio-dock-status{max-height:48px;overflow:auto}}';root.append(shortViewportStyle);
function fitDock(){if(skimPos){skimPlace();return}host.style.left='';host.style.top='';host.style.right='12px';host.style.bottom=innerHeight<450?'12px':'80px'}
addEventListener('resize',fitDock);fitDock();
GM_registerMenuCommand('Crystal safe reset',()=>{try{const ok=safeReset();report('safeReset',ok?'reset':'failed');$('crystalDiagnosticStatus').textContent=ok?'Loop stopped and normal view restored.':'Reset incomplete; disable widget and reload.'}catch{report('safeReset','failed');$('crystalDiagnosticStatus').textContent='Reset incomplete; disable widget and reload.'}});

})();
