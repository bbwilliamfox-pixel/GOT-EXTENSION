// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.2.0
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
 let size=Math.max(44,Math.min(120,Number(GM_getValue('size',92))||92));
 let suppress=GM_getValue('suppressKeyboard',false);
 const id='quest-floating-mic';
 const css=document.createElement('style');
 css.textContent='#'+id+'{position:fixed;z-index:1000;border:1px solid #888;border-radius:50%;background:Canvas;color:CanvasText;display:grid;place-items:center;padding:0;cursor:pointer;touch-action:manipulation;box-shadow:0 2px 8px #0003}';
 document.head.append(css);
 const floating=document.createElement('button');
 floating.id=id;floating.type='button';floating.setAttribute('aria-label','Start dictation (Quest)');
 floating.innerHTML='<svg width="44%" height="44%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>';
 floating.hidden=true;floating.style.display='none';document.body.append(floating);
 let native=null, composer=null, guardUntil=0;
 const editor=()=>document.querySelector('#prompt-textarea, [contenteditable="true"][role="textbox"]');
 const isEditor=e=>e instanceof HTMLElement && (e.matches('textarea,input,[contenteditable="true"],[role="textbox"]')||e.closest('[contenteditable="true"]'));
 const blur=()=>{if(isEditor(document.activeElement))document.activeElement.blur();};
 document.addEventListener('focusin',e=>{if(suppress&&performance.now()<guardUntil&&isEditor(e.target))e.target.blur();},true);
 function locate(){
   const input=editor();
   composer=input?.closest('form')||input?.closest('[data-type="unified-composer"]')||null;
   const scope=composer||document;
   native=Array.from(scope.querySelectorAll('button,[role="button"]')).find(b=>{
     if(b===floating||!b.getClientRects().length)return false;
     const label=[b.getAttribute('aria-label'),b.title,b.getAttribute('data-testid')].join(' ');
     return /dictat|voice input|speech.to.text|microphone/i.test(label)&&!/voice mode|start voice|stop voice|read aloud/i.test(label);
   })||null;
   const anchor=composer||native;
   if(!native||!anchor){floating.style.display='none';return;}
   const r=anchor.getBoundingClientRect();
   const w=window.innerWidth,h=window.innerHeight;
   const right=r.right+10;
   const x=right+size<=w-8?right:Math.max(8,Math.min(w-size-8,r.right-size));
   const y=right+size<=w-8?r.bottom-size: r.top-size-10;
   Object.assign(floating.style,{display:'grid',width:size+'px',height:size+'px',left:x+'px',top:Math.max(8,Math.min(h-size-8,y))+'px'});
   floating.disabled=!!native.disabled;
 }
 floating.addEventListener('pointerdown',e=>{if(suppress){e.preventDefault();guardUntil=performance.now()+1200;blur();}});
 floating.addEventListener('click',()=>{
   if(!native?.isConnected)locate();
   if(!native)return;
   if(suppress){guardUntil=performance.now()+1200;blur();}
   native.click();
   if(suppress){for(const delay of [0,100,350])setTimeout(blur,delay);}
 });
 document.addEventListener('pointerdown',e=>{if(isEditor(e.target))guardUntil=0;},true);
 window.addEventListener('resize',locate,{passive:true});
 window.addEventListener('scroll',locate,{passive:true});
 // Low-frequency polling avoids observing every streamed message mutation.
 setInterval(()=>{if(!document.hidden)locate();},1200);
 locate();
 GM_registerMenuCommand('Change floating microphone size',()=>{const v=prompt('Diameter (44–120 px)',String(size));if(v===null)return;const n=Number(v);if(n>=44&&n<=120){size=Math.round(n);GM_setValue('size',size);locate();}});
 GM_registerMenuCommand('Toggle experimental keyboard suppression',()=>{suppress=!suppress;GM_setValue('suppressKeyboard',suppress);alert('Keyboard suppression '+(suppress?'ON':'OFF'));});
})();
