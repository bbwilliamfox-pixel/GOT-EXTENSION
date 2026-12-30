// ==UserScript==
// @name Crystal Companion Light
// @namespace crystal.local.companion-light
// @version 0.1.0-beta.3
// @match https://chatgpt.com/*
// @grant none
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{
'use strict';
// Light beta3 candidate: narrowly contain already-mounted old offscreen DIL bodies.
function createRenderMode(d,w){
 const HOST='main [data-mcp-app-scroll-host][data-app-action-timeline-scroll]',WRAP='[data-virtualized-turn]',ASSIST='[data-chatgpt-assistant-response][data-final-response]',BODY='[data-response-body]',DIL='[data-dil-response]',MARK='data-crystal-light-render';
 const UNSAFE='button,input,textarea,select,form,iframe,video,audio,canvas,svg,math,object,embed,details,dialog,[contenteditable],[role="alert"],[role="status"],[role="dialog"],[role="alertdialog"],[aria-live],[aria-busy="true"],[data-message-intervention],[data-is-streaming="true"]';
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
 function onStop(){stop()}
 const refuse=msg=>{reason=msg;return false};
 function start(){if(sheet)return true;if(!routeOK()||d.hidden||!w.CSS?.supports('content-visibility','auto')||!w.CSS?.supports('contain-intrinsic-block-size','auto 100px')||!w.CSS?.supports('selector(:has(*))'))return refuse('Unsupported ordinary chat.');
 try{if(d.querySelectorAll('['+MARK+']').length||d.querySelectorAll('[data-crystal-faststart],[data-crystal-minimal-root],[data-crystal-offscreen]').length)return refuse('Conflicting render mode.');const host=one(d,HOST),editor=one(d,'[contenteditable="true"],textarea');if(!host||!editor||host.contains(editor)||!['auto','scroll','overlay'].includes(css(host).overflowY)||host.scrollHeight-host.clientHeight<24)return refuse('Native scroller or composer unavailable.');if(w.getSelection()?.isCollapsed===false)return refuse('Selection preserved.');const turns=[...host.querySelectorAll(WRAP)];if(!turns.length||turns.length>12||new Set(turns).size!==turns.length)return refuse('Unknown native mounted window.');const candidates=[];
 for(const t of turns){if(candidates.length>=2)break;const a=one(t,ASSIST),rb=one(a,BODY),b=one(rb,DIL);if(!b||!t.contains(b)||!a.contains(b)||!rb.contains(b)||b.contains(editor)||b.contains(d.activeElement)||b.matches(UNSAFE)||b.querySelector(UNSAFE)||!b.isConnected)continue;const c=css(b),rect=b.getBoundingClientRect(),s=scrolling(b),v=viewport(s);if(s!==host||c.display!=='block'||c.writingMode!=='horizontal-tb'||c.contentVisibility!=='visible'||!Number.isFinite(rect.height)||rect.height<100||rect.width<40||rect.bottom>=v.top-24)continue;
  let clean=true;for(let p=b.parentElement,n=0;p&&n++<16;p=p.parentElement){const q=css(p);if(q.contentVisibility==='auto'||q.contentVisibility==='hidden'){clean=false;break}if(p===s)break}if(!clean)continue;const descendants=b.querySelectorAll('*').length;if(descendants<100||descendants>2000)continue;const h=rect.height-number(c.paddingTop)-number(c.paddingBottom)-number(c.borderTopWidth)-number(c.borderBottomWidth);if(!Number.isFinite(h)||h<=0)continue;candidates.push({t,a,rb,b,s,h,rect,token:'cl-'+Math.random().toString(36).slice(2)})}
 if(!candidates.length)return refuse('No eligible expensive mounted offscreen body.');if(candidates.some(x=>x.s!==candidates[0].s))return refuse('Ambiguous native scroller.');reading=capture(candidates[0].s);if(!reading)return refuse('No stable reading anchor.');route=w.location.pathname;sheet=d.createElement('style');sheet.textContent=candidates.map(({token,h})=>HOST+' '+WRAP+' '+ASSIST+':not([aria-busy="true"]):not([data-is-streaming="true"]) '+BODY+' '+DIL+'['+MARK+'="'+token+'"]:not(:focus-within):not(:is('+UNSAFE+')):not(:has('+UNSAFE+')){content-visibility:auto!important;contain-intrinsic-block-size:auto '+h.toFixed(2)+'px!important;}').join('\n');d.head.append(sheet);if(!sheet.sheet){stop('Style unavailable.');return false}marked=candidates;for(const x of marked)x.b.setAttribute(MARK,x.token);if(marked.some(x=>css(x.b).contentVisibility!=='auto'||Math.abs(x.b.getBoundingClientRect().height-x.rect.height)>.75)||drift(reading)>1){stop('Geometry changed; native view restored.');return false}
 obs=new w.MutationObserver(()=>stop('Native mounted content changed; restored.'));for(const x of marked){obs.observe(x.t,{childList:true,subtree:true,attributes:true,attributeFilter:['data-final-response','data-chatgpt-assistant-response','data-response-body','data-dil-response','aria-busy','aria-live','role','contenteditable','data-is-streaming']});for(let p=x.t.parentElement,n=0;p&&n++<12;p=p.parentElement)obs.observe(p,{childList:true})}
 if(typeof w.ResizeObserver==='function'){const width=host.clientWidth,height=host.clientHeight;resizeObs=new w.ResizeObserver(()=>{if(host.clientWidth!==width||host.clientHeight!==height)stop('Native viewport changed; restored.')});resizeObs.observe(host)}
 for(const k of ['resize','popstate','hashchange','pagehide','pageshow'])w.addEventListener(k,onStop);w.visualViewport?.addEventListener('resize',onStop);w.navigation?.addEventListener('currententrychange',onStop);for(const k of ['focusin','selectionchange','visibilitychange'])d.addEventListener(k,onStop);reason='Rendering deferred for '+marked.length+' mounted old response body(s).';return true;
 }catch{stop('Native contract unavailable; restored.');return false}}
 return{start,stop,count:()=>marked.length,reason:()=>reason};
}
// Adapted from preserved scroll_root_audit module; for bounded diagnostic sample only.
function createDotStaticWorking(d,w){
 const ROOT='main.thread-pane',STATUS='span.loading-shimmer-pure-text.loading-shimmer-working',SEL=ROOT+' '+STATUS,MARK='data-crystal-static-working';
 let sheet=null,node=null,root=null,original=null,token=null,last={verified:false,reason:'not started'};
 const route=()=>w.location.origin==='https://chatgpt.com'&&/^\/dots\/[^/]+\/?$/.test(w.location.pathname);
 const transparent=s=>typeof s==='string'&&(/^transparent$/i.test(s)||/^rgba\([^)]*,[^)]*,[^)]*,\s*0(?:\.0+)?\s*\)$/i.test(s)||/^rgba?\([^)]*\/\s*0(?:\.0+)?%?\s*\)$/i.test(s));
 const solid=s=>typeof s==='string'&&s!==''&&!transparent(s);
 const style=n=>{const c=w.getComputedStyle(n);return {animation:c.animationName,iteration:c.animationIterationCount,duration:c.animationDuration,color:c.color,image:c.backgroundImage,clip:c.backgroundClip||c.webkitBackgroundClip,fill:c.getPropertyValue('-webkit-text-fill-color'),visibility:c.visibility,display:c.display,opacity:c.opacity}};
 const bounds=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
 const sameBounds=(a,b)=>a.every((n,i)=>Number.isFinite(n)&&Number.isFinite(b[i])&&Math.abs(n-b[i])<=.5);
 function enabled(){return !!(route()&&sheet?.isConnected&&node?.isConnected&&node.getAttribute(MARK)===token&&node.matches(SEL)&&(!node.closest||node.closest(ROOT)===root))}
 function stop(){
  const s=sheet,n=node,prior=original,owned=token;sheet=node=root=original=token=null;
  try{s?.remove()}catch{}
  try{if(owned&&n?.getAttribute(MARK)===owned)n.removeAttribute(MARK)}catch{}
  const stylesheetRemoved=!s?.isConnected,markerRemoved=!n?.hasAttribute(MARK);let restored=null;
  if(n?.isConnected&&prior&&route()&&n.matches(SEL)){try{const c=style(n);restored=c.animation===prior.animation&&c.color===prior.color&&c.image===prior.image&&c.fill===prior.fill}catch{}}
  return {stylesheetRemoved,markerRemoved,restored};
 }
 function refuse(reason){last={verified:false,reason};return false}
 function start(){
  if(sheet)return enabled();
  if(!route())return refuse('unsupported route');
  const mains=d.querySelectorAll(ROOT);if(mains.length!==1)return refuse('ambiguous native main');
  const ns=d.querySelectorAll(SEL);if(ns.length!==1)return refuse('missing or ambiguous native working status');
  if(d.querySelectorAll('['+MARK+']').length)return refuse('owned marker collision');
  const n=ns[0];try{
   const c=style(n),before=bounds(n);if(!n.isConnected||!before.every(Number.isFinite)||before[2]<=0||before[3]<=0||c.visibility==='hidden'||c.visibility==='collapse'||c.display==='none'||c.opacity==='0'||n.closest?.('[hidden],[aria-hidden="true"]'))return refuse('native status not visible');const vv=w.visualViewport,top=vv?.offsetTop??0,left=vv?.offsetLeft??0,h=vv?.height??w.innerHeight,width=vv?.width??w.innerWidth;if(Number.isFinite(h)&&Number.isFinite(width)&&(before[0]+before[2]<=left||before[0]>=left+width||before[1]+before[3]<=top||before[1]>=top+h))return refuse('native status outside viewport');
   if(c.animation!=='loading-shimmer'||c.iteration!=='infinite'||!['2s','2000ms'].includes(c.duration)||!solid(c.color)||!/(?:linear|radial|conic)-gradient\(/i.test(c.image)||!c.clip?.split(',').some(x=>x.trim()==='text')||!transparent(c.fill))return refuse('native shimmer or readable-color contract unverified');
   node=n;root=mains[0];original=c;token='cw-'+Math.random().toString(36).slice(2);n.setAttribute(MARK,token);sheet=d.createElement('style');sheet.textContent=SEL+'['+MARK+'="'+token+'"]{animation:none!important;background-image:none!important;-webkit-text-fill-color:currentColor!important}';d.head.append(sheet);
   const v=style(n);if(v.animation!=='none'||v.image!=='none'||v.color!==c.color||v.fill!==c.color||!solid(v.fill)||!sameBounds(before,bounds(n))){const rollback=stop();last={verified:false,reason:'static readback or geometry failed',rollback};return false}
   last={verified:true,reason:'exact native animation stopped; color and geometry retained'};return true;
  }catch{const rollback=stop();last={verified:false,reason:'native style unavailable',rollback};return false}
 }
 return {start,stop,enabled,diagnostic:()=>({...last})};
}

const d=document,kind=()=>/^\/dots(?:\/|$)/.test(location.pathname)?1:/^\/(?:$|(?:c|uc)\/[^/]+\/?$)/.test(location.pathname)?2:0;
if(!kind()||d.getElementById('crystal-light'))return;
const h=d.createElement('div');h.id='crystal-light';
h.style.cssText='position:fixed;top:40vh;top:clamp(8px,40dvh,calc(100dvh - 52px));right:max(8px,env(safe-area-inset-right));z-index:2147483646';
const baseTop=h.style.top,s=h.attachShadow({mode:'open'});s.innerHTML=`<style>*{box-sizing:border-box}button,a{font:14px system-ui;color:#e5eceb;background:#22343a;border:1px solid #6b8b8f;border-radius:9px;padding:8px;min-height:44px;cursor:pointer;touch-action:manipulation}button:focus-visible,a:focus-visible{outline:2px solid #c7efeb}#toggle{width:44px;font-size:19px}nav{position:absolute;right:0;bottom:49px;width:min(202px,90vw);overflow:auto;padding:6px;background:#17252b;border:1px solid #6b8b8f;border-radius:11px;color:#e5eceb}nav>*{display:block;width:100%;margin:3px 0;text-align:left;text-decoration:none}p{font:12px system-ui}</style><button id="toggle" aria-label="Crystal Companion Light" aria-expanded="false">◆</button>`;
const t=s.getElementById('toggle'),one=(r,q)=>{const a=r?.querySelectorAll(q);return a?.length===1?a[0]:null};
function footer(){if(kind()===1){const m=one(d,'main.thread-pane');return one(one(m,'.messaging-root.messaging-embedded'),'.message-list')?one(m,'.conversation-footer'):null}return kind()===2?one(d,'form[data-mobile-composer]'):null}
let m;
const render=createRenderMode(d,window),staticWorking=createDotStaticWorking(d,window);let staticObserver=null;
function stopStatic(){try{staticObserver?.disconnect()}catch{}staticObserver=null;staticWorking.stop();for(const k of ['resize','popstate','hashchange','pagehide','pageshow'])window.removeEventListener(k,stopStatic);window.visualViewport?.removeEventListener('resize',stopStatic);window.navigation?.removeEventListener('currententrychange',stopStatic);d.removeEventListener('visibilitychange',stopStatic);d.removeEventListener('focusin',stopStatic)}
function startStatic(){if(!staticWorking.start())return false;try{const n=one(d,'main.thread-pane span.loading-shimmer-pure-text.loading-shimmer-working');if(!n){stopStatic();return false}staticObserver=new MutationObserver(()=>{if(!staticWorking.enabled())stopStatic()});for(let p=n.parentElement,i=0;p&&i++<12;p=p.parentElement)staticObserver.observe(p,{childList:true});staticObserver.observe(n,{attributes:true,attributeFilter:['class','aria-hidden','hidden']});for(const k of ['resize','popstate','hashchange','pagehide','pageshow'])window.addEventListener(k,stopStatic);window.visualViewport?.addEventListener('resize',stopStatic);window.navigation?.addEventListener('currententrychange',stopStatic);d.addEventListener('visibilitychange',stopStatic);d.addEventListener('focusin',stopStatic);return true}catch{stopStatic();return false}}
function modeText(){return kind()===1?(staticWorking.enabled()?'Restore working animation':'Static working text'):(render.count()?'Restore native rendering':'Defer old rendering')}

function close(){if(!m)return;m.remove();m=null;t.setAttribute('aria-expanded','false');t.setAttribute('aria-controls','');h.style.top=baseTop;d.removeEventListener('pointerdown',outside,true);d.removeEventListener('keydown',key);window.removeEventListener('resize',close);window.visualViewport?.removeEventListener('resize',close)}
function key(e){if(e.key==='Escape'){close();t.focus()}}
function outside(e){if(!e.composedPath().includes(h))close()}
t.addEventListener('click',e=>{if(!e.isTrusted)return;if(m){close();return}if(!kind())return;
 const f=footer(),top=t.getBoundingClientRect().top,limit=f?.getBoundingClientRect().top??innerHeight,safe=Math.min(top,limit-52);
 if(safe<64)return;if(safe<top)h.style.top=safe+'px';
 m=d.createElement('nav');m.id='menu';m.setAttribute?.('aria-label','Crystal Light');m.style.maxHeight=(safe-8)+'px';m.innerHTML='<a href="https://chatgpt.com/dots">Open Dot</a><button id="focus">Focus composer</button><button id="perf">Rendering experiment</button><p role="status"></p>';
 m.querySelector('#perf').textContent=modeText();m.querySelector('p').textContent=kind()===1?'Stops only the verified native working animation.':'Only expensive, mounted offscreen replies; native history remains.';
 m.addEventListener('click',ev=>{if(!ev.isTrusted){ev.preventDefault();return}if(ev.target.id==='perf'){if(kind()===1){if(staticWorking.enabled()){stopStatic();m.querySelector('p').textContent='Native animation restored.'}else{render.stop();const ok=startStatic();m.querySelector('p').textContent=ok?'Working animation stopped.':'Native status not verified; unchanged.'}}else{stopStatic();if(render.count())render.stop();else render.start();m.querySelector('p').textContent=render.reason()}m.querySelector('#perf').textContent=modeText();return}if(ev.target.id!=='focus')return;const x=one(footer(),kind()===1?'[role="textbox"][contenteditable="true"][data-composer-markdown]':'textarea#mobile-composer-prompt[data-mobile-composer-prompt],[role="textbox"][contenteditable="true"]');if(!x){m.querySelector('p').textContent='Native composer unavailable.';return}close();x.focus({preventScroll:true})});
 s.append(m);t.setAttribute('aria-expanded','true');t.setAttribute('aria-controls','menu');d.addEventListener('pointerdown',outside,true);d.addEventListener('keydown',key);window.addEventListener('resize',close);window.visualViewport?.addEventListener('resize',close);
});
d.documentElement.append(h);
})();

