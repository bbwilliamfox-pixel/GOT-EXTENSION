// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.6.4
// @description  Larger ChatGPT dictation control and optional experimental keyboard-focus prevention for Quest Firefox.
// @author       GOT-EXTENSION
// @match        https://chatgpt.com/*
// @inject-into content
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.meta.js
// @downloadURL  https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// ==/UserScript==
(() => {
'use strict';
if(window.top!==window.self)return;
const version='0.6.4';
const bootstrap='1.1.0';
const base='https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/';
const safe=GM_getValue('qeSafeMode',false)||GM_getValue('loader:safe',false);
const boot=document.createElement('button');boot.textContent='QE '+version+' · recovery';boot.type='button';boot.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483647;background:Canvas;color:CanvasText;border:1px solid #888;border-radius:8px;padding:6px;font:12px system-ui';document.body.append(boot);
const recovery=()=>{if(confirm(safe?'Enable enhancer and reload?':'Disable enhancements and reload?')){GM_setValue('qeSafeMode',!safe);GM_setValue('loader:safe',false);location.reload();}};
boot.onclick=recovery;
GM_registerMenuCommand('QE recovery / safe mode',recovery);
if(safe){boot.textContent='QE safe mode · '+version;return;}
try {
let size=Math.max(44,Math.min(120,Number(GM_getValue('size',92))||92));
let suppress=GM_getValue('speechOnly041',true), native=null, guard=0, status='Waiting for detection';
const id='quest-enhancer-mic';
const style=document.createElement('style');
style.textContent='#'+id+'{position:fixed;left:16px;bottom:110px;z-index:9999;border:1px solid #888;border-radius:50%;background:Canvas;color:CanvasText;display:grid;place-items:center;cursor:pointer;touch-action:manipulation} .quest-native-mic-hidden{opacity:0!important;pointer-events:none!important}';
document.head.append(style);
const b=document.createElement('button');b.id=id;b.type='button';b.setAttribute('aria-label','Quest dictation');
b.innerHTML='<svg width="44%" height="44%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>';
const resize=()=>{b.style.width=size+'px';b.style.height=size+'px';};resize();document.body.append(b);
function find(){
return Array.from(document.querySelectorAll('button,[role="button"]')).find(el=>{
if(el===b||el===boot||el.id.startsWith('quest-enhancer')||!el.getClientRects().length)return false;
const label=[el.getAttribute('aria-label'),el.title,el.getAttribute('data-testid'),el.getAttribute('data-state'),el.textContent?.slice(0,80)].filter(Boolean).join(' ');
return /dictat(e|ion)|voice input|speech.to.text|start dictation|microphone/i.test(label)&&!/voice mode|start voice|end voice|stop voice|audio playback|read aloud/i.test(label);
})||null;
}
function restore(){native?.classList.remove('quest-native-mic-hidden');}
function detect(){restore();native=find();status=native?'Native microphone detected':'Native microphone not detected';return native;}
function editor(e){return e instanceof HTMLElement&&(e.matches('textarea,input,[contenteditable="true"],[role="textbox"]')||e.closest('[contenteditable="true"]'));}
function blur(){if(editor(document.activeElement))document.activeElement.blur();}
document.addEventListener('focusin',e=>{if(suppress&&editor(e.target)&&e.target.matches('#prompt-textarea, #prompt-textarea *'))e.target.blur();},true);
document.addEventListener('pointerdown',e=>{if(editor(e.target))guard=0;},true);
b.addEventListener('pointerdown',e=>{if(suppress){e.preventDefault();guard=performance.now()+1200;blur();}});
b.addEventListener('click',()=>{
const target=detect();if(!target){alert('Quest Enhancer '+version+': microphone not detected.');return;}
if(suppress){guard=performance.now()+1200;blur();}
try{target.click();status='Native click dispatched (dictation not verified)';if(!GM_getValue('showNative',false))target.classList.add('quest-native-mic-hidden');}catch(e){restore();status='Activation error: '+e.message;alert(status);}
if(suppress){for(const t of [0,100,350])setTimeout(blur,t);}
});
const initial=detect();if(initial&&!GM_getValue('showNative',false))initial.classList.add('quest-native-mic-hidden');
function report(){return ['Quest Enhancer '+version,'Floating button: '+(b.isConnected?'present':'missing'),'Detection: '+status,'Native connected: '+Boolean(native?.isConnected),'Keyboard suppression: '+(suppress?'ON':'OFF'),'Size: '+size+' px'].join('\n');}
function diagnostics(){prompt('Copy this diagnostic report to ChatGPT',report());}
GM_registerMenuCommand('Quest Enhancer v'+version+' — diagnostics',diagnostics);

const diag=document.createElement('button');diag.type='button';diag.textContent='⚙ QE';diag.style.cssText='position:fixed;right:12px;top:48px;z-index:2147483647;font-size:12px;padding:6px 10px;border:1px solid #888;border-radius:8px;background:Canvas;color:CanvasText';document.body.append(diag);
const panel=document.createElement('section');panel.hidden=true;panel.style.cssText='position:fixed;right:12px;top:88px;width:min(340px,90vw);max-height:65vh;overflow:auto;z-index:2147483647;padding:18px;border:1px solid #888;border-radius:16px;background:Canvas;color:CanvasText;box-shadow:0 8px 30px #0004;font:14px system-ui';document.body.append(panel);
const url='https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js';
let latest=GM_getValue('qeLatest','Not checked'),side=GM_getValue('side','left'),show=GM_getValue('showNative',false);
function apply(){b.style.left=side==='left'?'16px':'auto';b.style.right=side==='right'?'16px':'auto';if(show)restore();else if(native)native.classList.add('quest-native-mic-hidden');}
apply();
function fullReport(){return report()+'\nRemote config: '+configRevision+' ('+configStatus+')\nLayout: '+layoutStatus+'\nBootstrap 1.1.0: running; native userscript execution\nPublished version: '+latest+'\nPosition: '+side+'\nOriginal visible: '+show;}
function render(){panel.replaceChildren();const heading=document.createElement('h2');heading.textContent='Settings';panel.append(heading);
const pre=document.createElement('pre');pre.style.cssText='white-space:pre-wrap;font:12px system-ui;line-height:1.6';pre.textContent=fullReport();const technical=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Advanced / diagnostics';technical.append(summary,pre);
let destination=panel;function action(label,fn){const x=document.createElement('button');x.type='button';x.textContent=label;x.style.cssText='display:block;width:100%;padding:9px;margin:6px 0;border:1px solid #888;border-radius:8px;text-align:left';x.onclick=fn;destination.append(x);}
function toggle(label,value,fn){action(label+': '+(value?'ON':'OFF'),()=>{fn();render();});}
const range=document.createElement('input');range.type='range';range.min=44;range.max=120;range.value=size;range.setAttribute('aria-label','Microphone size');range.oninput=()=>{size=Number(range.value);resize();GM_setValue('size',size);pre.textContent=fullReport();};panel.append(range);
action('Position: '+side,()=>{side=side==='left'?'right':'left';GM_setValue('side',side);apply();render();});
toggle('Hide keyboard (experimental)',suppress,()=>{suppress=!suppress;GM_setValue('speechOnly041',suppress);});
toggle('Show original microphone',show,()=>{show=!show;GM_setValue('showNative',show);apply();});
panel.append(technical);destination=technical;
action('Refresh diagnostics',()=>{detect();apply();render();});
function checkVersion(refresh=false){latest='Checking…';if(refresh)render();GM_xmlhttpRequest({method:'GET',url:url+'?check='+Date.now(),timeout:10000,onload:r=>{const m=r.responseText.match(/^\/\/\s*@version\s+(\d+\.\d+\.\d+)\s*$/m);latest=r.status===200&&m?m[1]:'Version check failed';GM_setValue('qeLatest',latest);GM_setValue('qeLastCheck',Date.now());if(!panel.hidden)render();},onerror:()=>{latest='Network error';if(!panel.hidden)render();},ontimeout:()=>{latest='Timed out';if(!panel.hidden)render();}});}
action('Check published version',()=>checkVersion(true));
action('Check remote configuration',fetchConfig);
action('Remote size and keyboard: '+(GM_getValue('qeRemoteEnabled',true)?'ON':'OFF'),()=>{GM_setValue('qeRemoteEnabled',!GM_getValue('qeRemoteEnabled',true));location.reload();});
action('Safe mode / recovery',recovery);
action('Previous release (0.4.2)',()=>window.open(base+'d41742e576becf8c74486e9ba862aa4fb094d5af/quest-chatgpt-enhancer.user.js','_blank'));
action('Install published update',()=>{window.open(url+'?install='+Date.now(),'_blank');});
action('Copy diagnostic report',async()=>{try{await navigator.clipboard.writeText(fullReport());pre.textContent=fullReport()+'\nCopied';}catch{prompt('Copy report',fullReport());}});
action('Report to ChatGPT',()=>{const e=document.querySelector('#prompt-textarea');if(!e){prompt('Copy report',fullReport());return;}if(e.textContent.trim()||e.value){prompt('Composer already contains text. Copy report',fullReport());return;}e.focus();if(!document.execCommand('insertText',false,fullReport())){prompt('Copy report',fullReport());}panel.hidden=true;});
destination=panel;action('Close',()=>{panel.hidden=true;});}
diag.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden){detect();apply();render();}};
GM_registerMenuCommand('Restore original microphone',()=>{restore();b.remove();status='Restored by user';});
GM_registerMenuCommand('Change microphone size',()=>{const v=prompt('Diameter (44–120 px)',String(size));if(v===null)return;const n=Number(v);if(n>=44&&n<=120){size=Math.round(n);GM_setValue('size',size);resize();}});
GM_registerMenuCommand('Toggle experimental keyboard suppression',()=>{suppress=!suppress;GM_setValue('speechOnly041',suppress);alert('Keyboard suppression '+(suppress?'ON':'OFF'));});

const send=document.createElement('button');send.type='button';send.setAttribute('aria-label','Quest send message');send.innerHTML='<svg width="44%" height="44%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21V3M4 11l8-8 8 8"/></svg>';send.style.cssText='position:fixed;z-index:9999;border:1px solid #888;border-radius:50%;background:Canvas;color:CanvasText;display:grid;place-items:center;touch-action:manipulation';document.body.append(send);
function sendNative(){const direct=document.querySelector('#composer-submit-button,button[data-testid="send-button"],button[data-testid="composer-send-button"]');if(direct&&direct.getClientRects().length&&!/stop|voice|dictat/i.test(direct.getAttribute('aria-label')||''))return direct;const ed=document.querySelector('#prompt-textarea');const f=ed?.closest('form')||ed?.closest('[data-type="unified-composer"]');const candidates=Array.from(document.querySelectorAll('button')).filter(t=>t!==send&&t!==b&&t.getClientRects().length);return candidates.find(t=>/^(send-button|composer-send-button)$/.test(t.getAttribute('data-testid')||''))||candidates.find(t=>/^send(?: prompt| message)?$/i.test((t.getAttribute('aria-label')||t.title||'').trim()))||candidates.find(t=>f?.contains(t)&&t.type==='submit'&&!/stop|voice|dictat/i.test(t.getAttribute('aria-label')||''))||null;}
send.addEventListener('pointerdown',e=>e.preventDefault());
send.addEventListener('click',()=>{const t=sendNative();if(t&&!t.disabled&&t.getAttribute('aria-disabled')!=='true'){t.click();sendStatus='Native send clicked';}else{sendStatus='Native send unavailable';send.title='Use original send button';}});
document.addEventListener('pointerdown',e=>{if(suppress&&e.target instanceof Element&&e.target.closest('#prompt-textarea')){e.preventDefault();blur();}},true);
let previousForm=null,layoutStatus='Waiting',sendStatus='Waiting';
let configStatus='Checking', configRevision=0, composerMax=560, buttonGap=8;
function validConfig(v){return v&&Number.isSafeInteger(v.revision)&&v.revision>0&&Number.isInteger(v.micSize)&&v.micSize>=44&&v.micSize<=120&&Number.isInteger(v.composerMax)&&v.composerMax>=180&&v.composerMax<=1000&&Number.isInteger(v.gap)&&v.gap>=4&&v.gap<=24&&typeof v.keyboardSuppression==='boolean';}
function useConfig(v){if(!validConfig(v))return false;configRevision=v.revision;composerMax=v.composerMax;buttonGap=v.gap;if(GM_getValue('qeRemoteEnabled',true)){size=v.micSize;suppress=v.keyboardSuppression;resize();}return true;}
const cached=GM_getValue('qeRemoteConfig',null);if(useConfig(cached))configStatus='Cached';
function fetchConfig(){GM_xmlhttpRequest({method:'GET',url:base+'main/enhancer-config.json?check='+Date.now(),timeout:5000,onload:r=>{try{if(r.status!==200)throw Error('HTTP '+r.status);const v=JSON.parse(r.responseText);if(!validConfig(v)||v.revision<configRevision)throw Error('Invalid or older config');useConfig(v);GM_setValue('qeRemoteConfig',v);configStatus='Live';layout();}catch(e){configStatus='Cached/default: '+e.message;}if(!panel.hidden)render();},onerror:()=>{configStatus='Offline; cached/default';if(!panel.hidden)render();},ontimeout:()=>{configStatus='Timeout; cached/default';if(!panel.hidden)render();}});}
GM_registerMenuCommand('Check remote configuration',fetchConfig);

function layout(){const ed=document.querySelector('#prompt-textarea')||document.querySelector('main [contenteditable="true"],main textarea');if(!ed){layoutStatus='Editor missing';return;}if(suppress){ed.setAttribute('inputmode','none');ed.setAttribute('virtualkeyboardpolicy','manual');}else{ed.removeAttribute('inputmode');ed.removeAttribute('virtualkeyboardpolicy');}const f=ed.closest('[data-type="unified-composer"]')||ed.closest('form')||ed.closest('[data-testid="composer"]')||ed.parentElement?.parentElement;if(!f){layoutStatus='Container missing';return;}layoutStatus='Editor '+ed.tagName+'; container '+f.tagName+'; width '+Math.round(f.getBoundingClientRect().width)+'; inputmode '+ed.getAttribute('inputmode');
if(previousForm!==f){if(previousForm){previousForm.style.removeProperty('max-width');previousForm.style.removeProperty('width');}previousForm=f;}
const parent=f.parentElement?.getBoundingClientRect();const available=parent?.width||innerWidth;const d=Math.min(size,Math.max(44,(available-180)/2-12));f.style.setProperty('max-width',Math.max(180,Math.min(composerMax,available-2*(d+12)))+'px','important');f.style.setProperty('width',Math.max(180,Math.min(composerMax,available-2*(d+12)))+'px','important');f.style.marginInline='auto';
const r=f.getBoundingClientRect();const y=Math.max(0,Math.min(innerHeight-d,r.top+(r.height-d)/2));for(const [el,x] of [[b,r.left-d-buttonGap],[send,r.right+buttonGap]]){el.style.width=d+'px';el.style.height=d+'px';el.style.left=Math.max(0,Math.min(innerWidth-d,x))+'px';el.style.right='auto';el.style.top=y+'px';el.style.bottom='auto';}
const t=sendNative();send.disabled=false;send.style.opacity=(!t||t.disabled||t.getAttribute('aria-disabled')==='true')?'.4':'1';}
layout();window.addEventListener('resize',layout);setInterval(()=>{try{layout();}catch(e){layoutStatus='Layout error: '+e.message;}},1500);
boot.hidden=true;
fetchConfig();

} catch(e){boot.hidden=false;boot.textContent='QE startup failed · recovery';boot.title=String(e);GM_setValue('qeLastError',String(e));}
})();
