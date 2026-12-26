// ==UserScript==
// @name         Crystal Compact Reply · Early Preview
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.2.0-beta.2
// @description  Opt-in three-line preview from the beginning of new replies. Reversible visual compaction, not a guarantee of lower RAM.
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==
(() => {
"use strict";
const ROOT="data-cr-early-root", EXEMPT="data-cr-early-exempt", TRACK="data-cr-early-tracked", OPEN="data-cr-early-open";
const SUMMARY="data-cr-early-summary", PREVIEW="data-cr-early-preview", PANEL="data-cr-early-panel", STYLE="crystal-early-preview-style-v02";
const CONFLICT="crystal-compact-reply-style-v01", TRANSCRIPT='ol[data-conversation-transcript][role="list"]', BODY='section[aria-label="DIL content"]';
const USER='li[data-message-role="user"]', ASSIST='li[data-message-role="assistant"]', COMPLETE="data-message-complete";
const UNSAFE='iframe,video,audio,object,embed,[contenteditable="true"],[role="dialog"]';
const scoped=`[${ROOT}="on"] > ${USER} + ${ASSIST}:not([${EXEMPT}]):not([${OPEN}]):is(:not([${COMPLETE}]),[${TRACK}]):has(> [data-message-attribution]):has(> [data-assistant-message-actions][data-message-actions]) ${BODY}:not(:has(${UNSAFE}))`;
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
function create({document:doc,getPath,showPanel=true}){
 const w=doc.defaultView;
 const owned=new Map(),exempted=new Set(),dirty=new Set();
 let enabled=false,root=null,route=null,style=null,rootObserver=null,docObserver=null,timer=0,destroyed=false;
 let panel=null,control=null,live=null,reason="Off";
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
  if(!panel)return;
  setText(control,enabled?"Early preview: On":"Early preview: Off");
  set(control,"aria-pressed",String(enabled));
  setText(live,enabled?(owned.size?`${owned.size} preview${owned.size===1?"":"s"}`:"Ready"):reason);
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
  if(actions.length!==1||direct.filter(e=>e.hasAttribute("data-message-attribution")).length!==1||body.contains(actions[0])||actions[0].contains(body)||body.querySelector(UNSAFE))return null;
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
  rootObserver.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:[COMPLETE,"data-message-role","aria-label","data-assistant-message-actions","data-message-actions","data-message-attribution"]});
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
  reflect();
 }
 function destroy(){disable();destroyed=true;panel?.remove();style?.remove();style=null}
 if(showPanel&&routeAllowed(getPath())){
  installStyle();panel=doc.createElement("div");set(panel,PANEL,"");
  control=doc.createElement("button");control.type="button";live=doc.createElement("span");live.setAttribute("role","status");
  panel.append(control,live);doc.body.append(panel);
  control.addEventListener("click",()=>enabled?disable():enable());reflect();
 }
 return {enable,disable,destroy,reconcile,stats:()=>({enabled,tracked:owned.size,reason})};
}
// The CommonJS-style export path is deliberately limited to the local synthetic test page.
if(typeof module==="object"&&module?.exports&&(typeof location==="undefined"||["127.0.0.1","localhost"].includes(location.hostname))){module.exports={create};return}
if(typeof window==="undefined"||window.top!==window.self||location.hostname!=="chatgpt.com"||!routeAllowed(location.pathname)||document.getElementById(STYLE))return;
create({document,getPath:()=>location.pathname,showPanel:true});
})();
