// ==UserScript==
// @name         Crystal Compact Reply · Experimental
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.1.0-beta.1
// @description  Opt-in compact view for newly completed ChatGPT replies; expand instantly. Experimental UI only, not a promise of lower RAM.
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==
(() => {
  "use strict";
  const SELECTOR = 'ol[data-conversation-transcript][role="list"]';
  const ASSISTANT = 'li[data-message-role="assistant"]';
  const COMPLETE = "data-message-complete";
  const BODY = 'section[aria-label="DIL content"]';
  const ATTR = "data-cr-compact-hidden";
  const SUMMARY = "data-cr-compact-summary";
  const PANEL = "data-cr-compact-panel";
  const STYLE_ID = "crystal-compact-reply-style-v01";
  const DISALLOWED = 'iframe, video, audio, object, embed, [contenteditable="true"], [role="dialog"]';
  const css = `
[${ATTR}="1"]{display:none!important}
[${SUMMARY}]{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 0;font:inherit;color:inherit;min-width:0}
[${SUMMARY}] span{min-width:0;flex:1 1 10ch;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:.875em}
[${SUMMARY}] button,[${PANEL}] button{font:inherit;min-height:36px;cursor:pointer;border:1px solid currentColor;border-radius:6px;padding:5px 9px;background:Canvas;color:CanvasText}
[${PANEL}]{position:fixed;top:72px;right:12px;z-index:1000;display:flex;gap:6px;align-items:center;max-width:calc(100vw - 24px);background:Canvas;color:CanvasText;border:1px solid color-mix(in srgb,CanvasText 45%,Canvas);border-radius:8px;padding:4px;font:12px system-ui}
[${PANEL}][hidden]{display:none!important}
[${PANEL}] span{max-width:13ch;overflow-wrap:anywhere}
[${SUMMARY}] button:focus-visible,[${PANEL}] button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
`;
  function routeAllowed(path) {
    return path === "/" || /^\/c\/[a-z0-9-]{8,}\/?$/i.test(path);
  }
  function create({document: doc, getPath, observe=true, showPanel=true}) {
    const win = doc.defaultView;
    let enabled=false, root=null, route=null, seen=new WeakSet(), pending=new WeakSet(), mo=null, scheduled=false, handle=0, destroyed=false;
    let panel=null, panelButton=null, live=null;
    const owned=new Map();
    const style=doc.createElement("style");
    style.id=STYLE_ID;
    style.textContent=css;
    (doc.head||doc.documentElement).append(style);
    function currentRoot() {
      if (!routeAllowed(getPath())) return null;
      const roots=doc.querySelectorAll(SELECTOR);
      return roots.length===1 ? roots[0] : null;
    }
    function status() {
      if (!panel) return;
      panel.hidden=!routeAllowed(getPath());
      const title=enabled ? "Compact replies: On" : "Compact replies: Off";
      if(panelButton.textContent!==title)panelButton.textContent=title;
      panelButton.setAttribute("aria-pressed",String(enabled));
      const count=[...owned.values()].filter(x=>x.collapsed).length;
      const value=enabled ? (root ? (count ? `${count} compact` : "Ready") : "Unsupported view") : "Experimental";
      if(live.textContent!==value) live.textContent=value;
    }
    function eligible(turn) {
      if (!root || turn.parentElement!==root || !turn.matches(ASSISTANT) || !turn.hasAttribute(COMPLETE)) return null;
      const bodies=turn.querySelectorAll(BODY);
      if(bodies.length!==1)return null;
      const body=bodies[0];
      const actions=[...turn.children].filter(e=>e.hasAttribute("data-assistant-message-actions")&&e.hasAttribute("data-message-actions"));
      const attribution=[...turn.children].filter(e=>e.hasAttribute("data-message-attribution"));
      if(actions.length!==1 || attribution.length!==1 || body.contains(actions[0]) || actions[0].contains(body) || !body.parentElement || body.querySelector(DISALLOWED))return null;
      return body;
    }
    function selectionIn(body) {
      const selection=win.getSelection?.();
      return !!(selection && !selection.isCollapsed && (body.contains(selection.anchorNode) || body.contains(selection.focusNode)));
    }
    function setExpanded(item, expanded) {
      if(expanded){
        if(item.body.getAttribute(ATTR)==="1")item.body.removeAttribute(ATTR);
        item.collapsed=false;
        item.button.textContent="Collapse";
        item.button.setAttribute("aria-expanded","true");
      } else {
        if(item.body.contains(doc.activeElement)||selectionIn(item.body))return false;
        if(!item.body.isConnected||!item.summary.isConnected||!style.isConnected||eligible(item.turn)!==item.body)return false;
        if(item.body.hasAttribute(ATTR))return false;
        item.body.setAttribute(ATTR,"1");
        // If this site disallows style injection, leave the original answer visible.
        if(win.getComputedStyle(item.body).display!=="none"){
          item.body.removeAttribute(ATTR);
          return false;
        }
        item.collapsed=true;
        item.button.textContent="Expand";
        item.button.setAttribute("aria-expanded","false");
      }
      status();
      return true;
    }
    function release(item) {
      if(item.collapsed && item.body.getAttribute(ATTR)==="1")item.body.removeAttribute(ATTR);
      item.summary.remove();
      owned.delete(item.turn);
    }
    function restoreAll() { for(const item of [...owned.values()])release(item); }
    function rebase(next, nextRoute) {
      restoreAll();root=next;route=nextRoute;seen=new WeakSet();pending=new WeakSet();
      // Never alter turns already in the transcript at activation/navigation.
      if(root) for(const turn of root.children)seen.add(turn);
      status();
    }
    function shortPreview(body) {
      const lead=body.querySelector("h1,h2,h3,h4,p");
      if (!lead || lead.closest("pre,code")) return "Reply received";
      // Read only a short displayed excerpt; no external transfers or storage.
      const text=(lead.textContent||"").replace(/\s+/g," ").trim().slice(0,120);
      return text || "Reply received";
    }
    function compact(turn,body) {
      if(!body || body.hasAttribute(ATTR) || body.contains(doc.activeElement)||selectionIn(body))return;
      const summary=doc.createElement("div");
      summary.setAttribute(SUMMARY,"");
      const label=doc.createElement("span");label.textContent=shortPreview(body);
      label.setAttribute("aria-label", "Reply received: "+label.textContent);
      const button=doc.createElement("button");button.type="button";button.textContent="Expand";button.setAttribute("aria-expanded","false");
      summary.append(label,button);
      body.before(summary);
      const item={turn,body,summary,button,collapsed:false};
      owned.set(turn,item);
      button.addEventListener("click",()=>{
        if(!enabled || eligible(turn)!==body || !summary.isConnected){release(item);return;}
        if(!setExpanded(item,item.collapsed))release(item);
      });
      if(!setExpanded(item,false))release(item);
    }
    function reconcile() {
      if(destroyed || !enabled)return;
      const nextRoute=getPath(), next=currentRoot();
      if(next!==root || nextRoute!==route){rebase(next,nextRoute);return;}
      if(!root){status();return;}
      // Recover immediately if the host remounts the body or our disclosure disappears.
      for(const item of [...owned.values()]){
        if(!style.isConnected || !item.turn.isConnected || !item.summary.isConnected || item.summary.parentElement!==item.body.parentElement || eligible(item.turn)!==item.body ||
          (item.collapsed && item.body.getAttribute(ATTR)!=="1"))release(item);
      }
      for(const turn of root.children){
        if(!turn.matches(ASSISTANT)){seen.add(turn);continue;}
        if(!seen.has(turn)){
          seen.add(turn);
          const prior=turn.previousElementSibling;
          // A freshly attached completed turn may be history/virtualized content.
          if(!turn.hasAttribute(COMPLETE)&&prior?.matches('li[data-message-role="user"]'))pending.add(turn);
        }
        if(pending.has(turn)&&turn.hasAttribute(COMPLETE)){
          pending.delete(turn);
          compact(turn, eligible(turn));
        }
      }
      status();
    }
    function schedule(){
      if(!enabled||scheduled)return;
      scheduled=true;handle=win.requestAnimationFrame(()=>{scheduled=false;handle=0;reconcile();});
    }
    function relevant(records){
      if(getPath()!==route || !root?.isConnected)return true;
      for(const r of records){
        if(r.type==="attributes" && (r.target.parentElement===root || r.target===root || owned.has(r.target.closest?.(ASSISTANT))))return true;
        if(r.type==="childList"){
          if(r.target===root)return true;
          if(r.target.contains?.(root))return true;
          if([...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(SELECTOR)||n.querySelector?.(SELECTOR))))return true;
          // Streaming token changes inside a not-yet-complete reply need no scan.
          const owner=r.target.closest?.(ASSISTANT);
          if(owner && owned.has(owner))return true;
        }
      }
      return false;
    }
    const onNavigation=()=>{if(enabled)reconcile();status();};
    function enable(){
      if(destroyed||enabled)return;
      enabled=true;rebase(currentRoot(),getPath());
      if(observe){
        mo=new win.MutationObserver(records=>{if(relevant(records))schedule();});
        mo.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:[COMPLETE,"data-message-role","data-conversation-transcript","aria-label","role","data-assistant-message-actions","data-message-actions","data-message-attribution"]});
        win.addEventListener("popstate",onNavigation);win.addEventListener("hashchange",onNavigation);
      }
      status();
    }
    function disable(){
      enabled=false;mo?.disconnect();mo=null;
      if(scheduled)win.cancelAnimationFrame(handle);scheduled=false;handle=0;
      win.removeEventListener("popstate",onNavigation);win.removeEventListener("hashchange",onNavigation);
      restoreAll();root=null;seen=new WeakSet();pending=new WeakSet();status();
    }
    function destroy(){disable();destroyed=true;panel?.remove();style.remove();}
    if(showPanel&&routeAllowed(getPath())){
      panel=doc.createElement("div");panel.setAttribute(PANEL,"");
      panelButton=doc.createElement("button");panelButton.type="button";
      live=doc.createElement("span");live.setAttribute("role","status");live.setAttribute("aria-live","polite");
      panelButton.addEventListener("click",()=>enabled?disable():enable());panel.append(panelButton,live);
      doc.body.append(panel);status();
    }
    return {enable,disable,reconcile,destroy,stats:()=>({enabled,compacted:[...owned.values()].filter(x=>x.collapsed).length})};
  }
  if(typeof module==="object"&&module?.exports&&(typeof location==="undefined"||["127.0.0.1","localhost"].includes(location.hostname))){
    module.exports={create,routeAllowed};
    return;
  }
  if(typeof window==="undefined"||window.top!==window.self||location.hostname!=="chatgpt.com"||!routeAllowed(location.pathname)||document.getElementById(STYLE_ID))return;
  create({document,getPath:()=>location.pathname});
})();
