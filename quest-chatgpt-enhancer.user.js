// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.3.1
// @description  Larger ChatGPT dictation control and optional experimental keyboard-focus prevention for Quest Firefox.
// @author       GOT-EXTENSION
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @updateURL    https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// ==/UserScript==

(() => {
'use strict';
if(window.top!==window.self)return;
const version='0.3.1';
let size=Math.max(44,Math.min(120,Number(GM_getValue('size',92))||92));
let suppress=GM_getValue('suppressKeyboard',false), native=null, guard=0, status='Waiting for detection';
const id='quest-enhancer-mic';
const style=document.createElement('style');
style.textContent='#'+id+'{position:fixed;left:16px;bottom:110px;z-index:9999;border:1px solid #888;border-radius:50%;background:Canvas;color:CanvasText;display:grid;place-items:center;cursor:pointer;touch-action:manipulation} .quest-native-mic-hidden{opacity:0!important;pointer-events:none!important}';
document.head.append(style);
const b=document.createElement('button');b.id=id;b.type='button';b.setAttribute('aria-label','Quest dictation');
b.innerHTML='<svg width="44%" height="44%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>';
const resize=()=>{b.style.width=size+'px';b.style.height=size+'px';};resize();document.body.append(b);
function find(){
return Array.from(document.querySelectorAll('button,[role="button"]')).find(el=>{
if(el===b||!el.getClientRects().length)return false;
const label=[el.getAttribute('aria-label'),el.title,el.getAttribute('data-testid'),el.getAttribute('data-state'),el.textContent?.slice(0,80)].filter(Boolean).join(' ');
return /dictat(e|ion)|voice input|speech.to.text|start dictation|microphone/i.test(label)&&!/voice mode|start voice|end voice|stop voice|audio playback|read aloud/i.test(label);
})||null;
}
function restore(){native?.classList.remove('quest-native-mic-hidden');}
function detect(){restore();native=find();status=native?'Native microphone detected':'Native microphone not detected';return native;}
function editor(e){return e instanceof HTMLElement&&(e.matches('textarea,input,[contenteditable="true"],[role="textbox"]')||e.closest('[contenteditable="true"]'));}
function blur(){if(editor(document.activeElement))document.activeElement.blur();}
document.addEventListener('focusin',e=>{if(suppress&&performance.now()<guard&&editor(e.target))e.target.blur();},true);
document.addEventListener('pointerdown',e=>{if(editor(e.target))guard=0;},true);
b.addEventListener('pointerdown',e=>{if(suppress){e.preventDefault();guard=performance.now()+1200;blur();}});
b.addEventListener('click',()=>{
const target=detect();if(!target){alert('Quest Enhancer '+version+': microphone not detected.');return;}
if(suppress){guard=performance.now()+1200;blur();}
try{target.click();status='Native click dispatched (dictation not verified)';target.classList.add('quest-native-mic-hidden');}catch(e){restore();status='Activation error: '+e.message;alert(status);}
if(suppress){for(const t of [0,100,350])setTimeout(blur,t);}
});
const initial=detect();if(initial)initial.classList.add('quest-native-mic-hidden');
function report(){return ['Quest Enhancer '+version,'Floating button: '+(b.isConnected?'present':'missing'),'Detection: '+status,'Native connected: '+Boolean(native?.isConnected),'Keyboard suppression: '+(suppress?'ON':'OFF'),'Size: '+size+' px'].join('\n');}
function diagnostics(){prompt('Copy this diagnostic report to ChatGPT',report());}
GM_registerMenuCommand('Quest Enhancer v'+version+' — diagnostics',diagnostics);
const diag=document.createElement('button');diag.type='button';diag.textContent='QE '+version;diag.setAttribute('aria-label','Quest Enhancer diagnostics');diag.style.cssText='position:fixed;left:16px;bottom:76px;z-index:9999;font-size:11px;padding:4px 8px;border:1px solid #888;border-radius:8px;background:Canvas;color:CanvasText';diag.addEventListener('click',diagnostics);document.body.append(diag);
GM_registerMenuCommand('Restore original microphone',()=>{restore();b.remove();status='Restored by user';});
GM_registerMenuCommand('Change microphone size',()=>{const v=prompt('Diameter (44–120 px)',String(size));if(v===null)return;const n=Number(v);if(n>=44&&n<=120){size=Math.round(n);GM_setValue('size',size);resize();}});
GM_registerMenuCommand('Toggle experimental keyboard suppression',()=>{suppress=!suppress;GM_setValue('suppressKeyboard',suppress);alert('Keyboard suppression '+(suppress?'ON':'OFF'));});
})();
