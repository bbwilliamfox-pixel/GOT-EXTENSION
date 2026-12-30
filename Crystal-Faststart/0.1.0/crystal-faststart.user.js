// ==UserScript==
// @name         Crystal Faststart
// @namespace    crystal.faststart
// @version      0.1.0
// @description  Lightweight launcher and optional, reversible native offscreen rendering for long ChatGPT conversations.
// @match        https://chatgpt.com/*
// @run-at       document-start
// @noframes
// @grant        none
// ==/UserScript==
(function(){'use strict';
/* Narrow adaptation of Crystal private research anchor-visible.js, blob 5255e5d7faa5544b599e18ac4f68349cb3f38cdf; verified host contract ANDROID-PASS-04-LIVE-HOST-CONTRACT.md. No network, send, or transcript storage. */
function createEngine({document,window}){
const location=window.location,CSS=window.CSS,getComputedStyle=window.getComputedStyle.bind(window),getSelection=window.getSelection.bind(window),MutationObserver=window.MutationObserver;
const MARK='data-crystal-faststart',BODY='section[aria-label="DIL content"]',ROOT='ol[data-conversation-transcript][role="list"]',ASSIST='li[data-message-role="assistant"][data-message-complete]';
const UNSAFE='button,a,input,textarea,select,form,iframe,object,embed,video,audio,canvas,svg,math,details,dialog,[contenteditable],[tabindex],[role="alert"],[role="status"],[role="dialog"],[role="alertdialog"],[aria-live],[data-message-intervention],[data-is-streaming="true"],[aria-busy="true"]';
let sheet=null,marked=[],enabled=false,root=null,route='',observer=null,supervisor=null;
function captureReading(rootNode){
 if(!rootNode?.isConnected)return null;
 let scroller=document.scrollingElement;
 for(let p=rootNode.parentElement;p&&p!==document.body;p=p.parentElement){if(/auto|scroll|overlay/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+2){scroller=p;break}}
 if(!scroller)return null;
 const top=scroller.scrollTop,gap=scroller.scrollHeight-scroller.clientHeight-top,locationPath=location.pathname;
 if(top<=2)return {scroller,mode:'top',value:top,locationPath};
 if(gap<=2)return {scroller,mode:'bottom',value:gap,locationPath};
 const r=scroller===document.scrollingElement?{left:0,top:0,right:window.innerWidth,bottom:window.innerHeight}:scroller.getBoundingClientRect();
 const x=Math.max(1,Math.min(window.innerWidth-1,r.left+Math.min(28,(r.right-r.left)/2))),y=Math.max(1,Math.min(window.innerHeight-1,(Math.max(0,r.top)+Math.min(window.innerHeight,r.bottom))/2));
 const hit=document.elementFromPoint(x,y);let anchor=hit&&rootNode.contains(hit)?hit.closest('p,pre,h1,h2,h3,h4,h5,h6,li'):null;
 if(!anchor||!rootNode.contains(anchor))anchor=[...rootNode.children].find(t=>{const b=t.getBoundingClientRect();return b.top<=y&&b.bottom>=y});
 if(!anchor)return null;
 return {scroller,mode:'element',anchor,value:anchor.getBoundingClientRect().top,locationPath};
}
function cancelAnchor(){}
function preserveReading(snapshot){
 if(!snapshot||location.pathname!==snapshot.locationPath||!snapshot.scroller.isConnected)return;
 const s=snapshot.scroller;let target;
 if(snapshot.mode==='top')target=snapshot.value;
 else if(snapshot.mode==='bottom')target=s.scrollHeight-s.clientHeight-snapshot.value;
 else{if(!snapshot.anchor?.isConnected)return;target=s.scrollTop+snapshot.anchor.getBoundingClientRect().top-snapshot.value}
 // Synchronous correction only: never write scroll position in a later frame.
 if(Math.abs(s.scrollTop-target)>0.5)s.scrollTop=target;
}
const selected=b=>{const s=getSelection();if(!s||s.isCollapsed)return false;if(b.contains(s.anchorNode)||b.contains(s.focusNode))return true;for(let i=0;i<(s.rangeCount||0);i++){try{if(s.getRangeAt(i).intersectsNode(b))return true}catch{return true}}return false};
const safe=b=>b.matches(BODY)&&!b.matches(UNSAFE)&&!b.querySelector(UNSAFE)&&!b.contains(document.activeElement)&&!selected(b)&&getComputedStyle(b).display==='block';
function verifySelected(){if(enabled&&marked.some(b=>selected(b)||b.contains(document.activeElement)))disable()}
function disable(){const snapshot=enabled&&location.pathname===route?captureReading(root):null;cancelAnchor();observer?.disconnect();observer=null;supervisor?.disconnect();supervisor=null;document.removeEventListener('selectionchange',verifySelected);document.removeEventListener('focusin',verifySelected);window.navigation?.removeEventListener('currententrychange',disable);window.removeEventListener('pageshow',disable);document.removeEventListener('visibilitychange',disable);for(const b of marked)b.removeAttribute(MARK);marked=[];sheet?.remove();sheet=null;enabled=false;root=null;route='';window.removeEventListener('popstate',disable);window.removeEventListener('hashchange',disable);preserveReading(snapshot)}
function surface(){const rs=document.querySelectorAll(ROOT),fs=document.querySelectorAll('form[data-mobile-composer]');if(rs.length!==1||fs.length!==1||rs[0].contains(fs[0])||fs[0].querySelectorAll('textarea#mobile-composer-prompt[data-mobile-composer-prompt]').length!==1||fs[0].querySelectorAll('button[data-composer-submit]').length!==1)return null;const r=rs[0];if([...r.children].some(n=>!n.matches('li[data-message-role="user"],li[data-message-role="assistant"]')))return null;return r}
function enable(){
 if(enabled){if(!root?.isConnected||location.pathname!==route||surface()!==root){disable();return false}return true}if(!CSS?.supports('selector(:has(*))')||!CSS.supports('content-visibility','auto')||!CSS.supports('contain-intrinsic-block-size','auto 100px')||location.origin!=='https://chatgpt.com'||!/^\/(c|uc)\/[a-z0-9-]+$/i.test(location.pathname)||document.querySelector('[data-crystal-minimal-root]')||document.querySelector('['+MARK+']'))return false;
 root=surface();if(!root||root.children.length<24)return false;
 const reading=captureReading(root);if(!reading)return false;
 const eligible=[];
 for(const t of [...root.children].slice(0,-16)){
  if(!t.matches(ASSIST)||t.matches('[aria-busy="true"],[data-is-streaming="true"]')||!t.querySelector(':scope > [data-message-attribution]')||!t.querySelector(':scope > [data-assistant-message-actions][data-message-actions]'))continue;
  const b=t.querySelectorAll(BODY);if(b.length!==1||!safe(b[0]))continue;
  const el=b[0],cs=getComputedStyle(el),rect=el.getBoundingClientRect();const pad=['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((sum,k)=>sum+(parseFloat(cs[k])||0),0);
  const v=reading.scroller===document.scrollingElement?{top:0,bottom:window.innerHeight}:reading.scroller.getBoundingClientRect();
  if(rect.bottom>Math.max(0,v.top)&&rect.top<Math.min(window.innerHeight,v.bottom))continue; // leave currently visible content untouched
  const h=Math.max(1,Math.round(rect.height-pad));if(!Number.isFinite(h)||h<1||cs.writingMode!=='horizontal-tb')continue;eligible.push([el,h]);
 }
 if(!eligible.length)return false;
 route=location.pathname;sheet=document.createElement('style');sheet.id='crystal-faststart-css';
 sheet.textContent=eligible.map(([b,h],i)=>ASSIST+':not([aria-busy="true"]):not([data-is-streaming="true"]) ['+MARK+'="'+i+'"]:not(:focus-within):not(:is('+UNSAFE+')):not(:has('+UNSAFE+')){content-visibility:auto;contain-intrinsic-block-size:auto '+h+'px;}').join('\n');
 document.head.append(sheet);if(!sheet.sheet){sheet.remove();sheet=null;return false}
 eligible.forEach(([el],i)=>{el.setAttribute(MARK,String(i));marked.push(el)});
 enabled=true;
 observer=new MutationObserver(records=>{
   if(!root?.isConnected||location.pathname!==route||!sheet?.isConnected||surface()!==root||records.some(r=>r.target===root)){disable();return}
   // Marked content gaining unsupported controls is immediately excluded by CSS and then unmarked.
   for(const r of records){const target=r.target.nodeType===1?r.target:r.target.parentElement;const b=target?.closest('['+MARK+']');if(b&&(!safe(b)||!b.closest(ASSIST))){disable();return}if(target&&marked.some(m=>target.contains?.(m)&&(!m.closest(ASSIST)||m.closest(ASSIST).matches('[aria-busy="true"],[data-is-streaming="true"]')))){disable();return}}
 });
 observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','aria-busy','role','aria-live','data-message-complete','data-is-streaming','contenteditable','tabindex']});
 supervisor=new MutationObserver(()=>{if(!root?.isConnected||surface()!==root||location.pathname!==route)disable()});const parents=new Set();const form=document.querySelectorAll('form[data-mobile-composer]')[0];for(const node of [root,form])for(let p=node?.parentElement,n=0;p&&n++<12;p=p.parentElement)parents.add(p);for(const p of parents)supervisor.observe(p,{childList:true});
 window.addEventListener('popstate',disable);window.addEventListener('hashchange',disable);window.navigation?.addEventListener('currententrychange',disable);window.addEventListener('pageshow',disable);document.addEventListener('visibilitychange',disable);document.addEventListener('selectionchange',verifySelected);document.addEventListener('focusin',verifySelected);preserveReading(reading);return true;
}
function stats(){let skip=null;if(typeof window.Element?.prototype?.checkVisibility==='function'){skip=0;for(const n of marked){const child=n.firstElementChild;if(child&&!child.checkVisibility({contentVisibilityAuto:true}))skip++}}return{enabled,marked:marked.length,skipping:skip,support:!!CSS?.supports('content-visibility','auto')}}
return {enable,disable,stats};
}
function collectMetrics(d,w){const nav=w.performance?.getEntriesByType?.('navigation')?.[0],n=x=>Number.isFinite(x)&&x>=0?Math.round(x):null;return {navigationMs:n(nav?.duration),domReadyMs:n(nav?.domContentLoadedEventEnd),responseStartMs:n(nav?.responseStart),domElements:n(d.getElementsByTagName('*').length)}}
function mountFaststart(w,d){
 if(w.top!==w.self||w.location.origin!=='https://chatgpt.com')return;
 const KEY='crystal.faststart.auto.v1', engine=createEngine({document:d,window:w});
 let auto=false;try{auto=w.localStorage.getItem(KEY)==='yes'}catch{}
 let host=null,panel=null,autoJob=null,cancelAuto=()=>{};
 function mount(){if(host?.isConnected||!d.body)return;host=d.createElement('div');host.id='crystal-faststart-launcher';host.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147482100;pointer-events:none';const shadow=host.attachShadow({mode:'open'}),button=d.createElement('button');button.textContent='Faststart';button.setAttribute('aria-label','Crystal Faststart settings');button.setAttribute('aria-expanded','false');button.style.cssText='pointer-events:auto;min-height:44px;border-radius:10px;padding:7px 12px;border:1px solid #789487;background:#202822;color:#e7f4e9;font:600 13px system-ui,sans-serif;touch-action:manipulation';shadow.append(button);d.body.append(host);
  function openOrClose(){if(panel){panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)paint();return}panel=d.createElement('section');panel.setAttribute('aria-label','Faststart performance tools');panel.style.cssText='pointer-events:auto;position:absolute;right:0;bottom:50px;width:min(320px,calc(100vw - 24px));max-height:70dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:12px;border:1px solid #789487;border-radius:12px;background:#1c2922;color:#edf8f1;font:14px system-ui,sans-serif';const h=d.createElement('h3');h.textContent='Crystal Faststart';const explanation=d.createElement('p');explanation.textContent='Faststart itself loads a small launcher. Optional rendering optimization affects only verified older, completed plain replies in long chats. It does not speed ChatGPT’s servers.';const state=d.createElement('p');state.setAttribute('role','status');const make=(label,fn)=>{const b=d.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;width:100%;min-height:48px;margin:7px 0;border:1px solid #729382;border-radius:8px;color:#edf8f1;background:#2a4034;font:600 14px system-ui,sans-serif;touch-action:manipulation';b.addEventListener('click',fn);return b};paint=()=>{const s=engine.stats();state.textContent=s.enabled?s.marked+' older reply bodies optimized. Native content retained.':'Offscreen rendering off (or supported long chat not recognized).';autoBtn.textContent=auto?'Automatic after load: ON (tap to turn off)':'Automatic after load: OFF (tap to turn on)'};const apply=make('Optimize older replies now',()=>{engine.enable();paint()});const autoBtn=make('',()=>{auto=!auto;try{w.localStorage.setItem(KEY,auto?'yes':'no')}catch{}if(!auto){cancelAuto();engine.disable()}else scheduleAuto();paint()});const reset=make('Disable and restore native view',()=>{auto=false;cancelAuto();try{w.localStorage.setItem(KEY,'no')}catch{}engine.disable();paint()});const metrics=d.createElement('output');metrics.style.cssText='display:block;white-space:pre-wrap;font-size:12px';const measure=make('Measure this page',()=>{const m=collectMetrics(d,w);metrics.textContent='Navigation: '+(m.navigationMs??'unavailable')+' ms\nDOM ready: '+(m.domReadyMs??'unavailable')+' ms\nResponse start: '+(m.responseStartMs??'unavailable')+' ms\nDOM elements: '+m.domElements+'\nPage metrics; not a before/after speed claim.';paint()});panel.append(h,explanation,apply,autoBtn,reset,state,measure,metrics);shadow.append(panel);button.setAttribute('aria-expanded','true');paint()}
  let paint=()=>{};button.addEventListener('click',openOrClose)
 }
 function scheduleAuto(){cancelAuto();if(!auto)return;const go=()=>{autoJob=null;if(auto&&d.visibilityState==='visible')engine.enable()};if(d.readyState!=='complete'){const onload=()=>{w.removeEventListener('load',onload);scheduleAuto()};w.addEventListener('load',onload,{once:true});cancelAuto=()=>w.removeEventListener('load',onload);return}if(typeof w.requestIdleCallback==='function'){autoJob=w.requestIdleCallback(go,{timeout:2500});cancelAuto=()=>{if(autoJob!==null)w.cancelIdleCallback(autoJob);autoJob=null}}else{autoJob=w.setTimeout(go,800);cancelAuto=()=>{if(autoJob!==null)w.clearTimeout(autoJob);autoJob=null}}}
 if(d.body)mount();else d.addEventListener('DOMContentLoaded',mount,{once:true});if(auto)scheduleAuto();
}
if(typeof module==='object'&&module.exports)module.exports={createEngine,collectMetrics};else if(typeof window!=='undefined')mountFaststart(window,document);
})();
