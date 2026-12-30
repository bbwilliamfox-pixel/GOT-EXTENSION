// ==UserScript==
// @name Crystal Companion Light
// @namespace crystal.local.companion-light
// @version 0.1.0-beta.2
// @match https://chatgpt.com/*
// @grant none
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{
'use strict';
const d=document,kind=()=>/^\/dots(?:\/|$)/.test(location.pathname)?1:/^\/(?:$|(?:c|uc)\/[^/]+\/?$)/.test(location.pathname)?2:0;
if(!kind()||d.getElementById('crystal-light'))return;
const h=d.createElement('div');h.id='crystal-light';
h.style.cssText='position:fixed;top:40vh;top:clamp(8px,40dvh,calc(100dvh - 52px));right:max(8px,env(safe-area-inset-right));z-index:2147483646';
const baseTop=h.style.top,s=h.attachShadow({mode:'open'});s.innerHTML=`<style>*{box-sizing:border-box}button,a{font:14px system-ui;color:#e5eceb;background:#22343a;border:1px solid #6b8b8f;border-radius:9px;padding:8px;min-height:44px;cursor:pointer;touch-action:manipulation}button:focus-visible,a:focus-visible{outline:2px solid #c7efeb}#toggle{width:44px;font-size:19px}nav{position:absolute;right:0;bottom:49px;width:min(202px,90vw);overflow:auto;padding:6px;background:#17252b;border:1px solid #6b8b8f;border-radius:11px;color:#e5eceb}nav>*{display:block;width:100%;margin:3px 0;text-align:left;text-decoration:none}p{font:12px system-ui}</style><button id="toggle" aria-label="Crystal Companion Light" aria-expanded="false">◆</button>`;
const t=s.getElementById('toggle'),one=(r,q)=>{const a=r?.querySelectorAll(q);return a?.length===1?a[0]:null};
function footer(){if(kind()===1){const m=one(d,'main.thread-pane');return one(one(m,'.messaging-root.messaging-embedded'),'.message-list')?one(m,'.conversation-footer'):null}return kind()===2?one(d,'form[data-mobile-composer]'):null}
let m;
function close(){if(!m)return;m.remove();m=null;t.setAttribute('aria-expanded','false');t.setAttribute('aria-controls','');h.style.top=baseTop;d.removeEventListener('pointerdown',outside,true);d.removeEventListener('keydown',key);window.removeEventListener('resize',close);window.visualViewport?.removeEventListener('resize',close)}
function key(e){if(e.key==='Escape'){close();t.focus()}}
function outside(e){if(!e.composedPath().includes(h))close()}
t.addEventListener('click',e=>{if(!e.isTrusted)return;if(m){close();return}if(!kind())return;
 const f=footer(),top=t.getBoundingClientRect().top,limit=f?.getBoundingClientRect().top??innerHeight,safe=Math.min(top,limit-52);
 if(safe<64)return;if(safe<top)h.style.top=safe+'px';
 m=d.createElement('nav');m.id='menu';m.setAttribute?.('aria-label','Crystal Light');m.style.maxHeight=(safe-8)+'px';m.innerHTML='<a href="https://chatgpt.com/dots">Open Dot</a><button id="focus">Focus composer</button><p role="status"></p>';
 m.addEventListener('click',ev=>{if(!ev.isTrusted){ev.preventDefault();return}if(ev.target.id!=='focus')return;const x=one(footer(),kind()===1?'[role="textbox"][contenteditable="true"][data-composer-markdown]':'textarea#mobile-composer-prompt[data-mobile-composer-prompt],[role="textbox"][contenteditable="true"]');if(!x){m.querySelector('p').textContent='Native composer unavailable.';return}close();x.focus({preventScroll:true})});
 s.append(m);t.setAttribute('aria-expanded','true');t.setAttribute('aria-controls','menu');d.addEventListener('pointerdown',outside,true);d.addEventListener('keydown',key);window.addEventListener('resize',close);window.visualViewport?.addEventListener('resize',close);
});
d.documentElement.append(h);
})();

