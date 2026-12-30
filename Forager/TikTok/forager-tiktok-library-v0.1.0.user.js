// ==UserScript==
// @name         Forager · TikTok Link Collector
// @namespace    crystal.forager
// @version      0.1.0
// @description  Collect video URLs from the profile grid you open, locally. Export for transcript processing.
// @match        https://www.tiktok.com/@*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  function normalize(value, base) {
    try {
      const u=new URL(value,base);
      if (u.protocol!=='https:' || !['www.tiktok.com','tiktok.com','m.tiktok.com'].includes(u.hostname)) return null;
      const m=u.pathname.match(/^\/@([\w.]+)\/video\/(\d{17,22})\/?$/);
      return m ? 'https://www.tiktok.com/@'+m[1]+'/video/'+m[2] : null;
    } catch {return null;}
  }
  function key(u){return u.split('/').at(-1);}
  function append(previous, values, cap, base) {
    const out=[], seen=new Set();
    for (const item of [...previous,...values]) {
      const u=normalize(item,base);
      if(!u || seen.has(key(u))) continue;
      if(out.length>=cap) break;
      seen.add(key(u));out.push(u);
    }
    return out;
  }
  function merge(...lists) {return append([],lists.flat(),Infinity,'https://www.tiktok.com/');}
  function limitFor(kind, v) {return kind==='posts' && v===0 ? Infinity : Number.isInteger(v)&&v>0&&v<=5000?v:100;}
  if(typeof module!=='undefined' && module.exports){module.exports={normalize,append,merge,limitFor};return;}
  if(!/^\/@[\w.]+\/?$/.test(location.pathname)||document.getElementById('ftl-panel'))return;
  const route=location.pathname.replace(/\/$/,'');
  const storeKey='forager.tiktok.links.v1:'+route;
  let data={likes:[],favorites:[],posts:[]};
  try{const cached=JSON.parse(localStorage.getItem(storeKey)||'null');if(cached)for(const k of Object.keys(data)) if(Array.isArray(cached[k]))data[k]=append([],cached[k],5000,location.href);}catch{}
  const panel=document.createElement('section');panel.id='ftl-panel';
  panel.style.cssText='position:fixed;right:10px;bottom:12px;z-index:2147483647;width:min(330px,92vw);background:#14201d;color:#eef4ed;border:1px solid #698b78;border-radius:13px;padding:12px;font:14px system-ui;box-shadow:0 6px 30px #0008';
  panel.innerHTML=`<details open><summary style="cursor:pointer;font-weight:700">Forager · TikTok links</summary><p style="font-size:12px">Open the desired TikTok tab first. Scroll to its top. Select matching list below; do not change tabs during collection.</p>
  <select id="ftl-type" aria-label="List"><option value="likes">Liked videos</option><option value="favorites">Favorites / Saved</option><option value="posts">Creator posts</option><option value="all">All captured lists</option></select>
  <label> Limit <input id="ftl-limit" type="number" min="0" max="5000" value="100" style="width:72px"></label>
  <div style="margin:6px 0"><button id="ftl-start">Collect</button> <button id="ftl-stop">Stop</button> <button id="ftl-clear">Clear list</button></div>
  <div id="ftl-status" role="status" style="font-size:12px;min-height:30px"></div><textarea id="ftl-links" aria-label="Captured video URLs" readonly style="width:100%;height:56px;box-sizing:border-box;font-size:12px"></textarea>
  <div><button id="ftl-copy">Copy links</button> <button id="ftl-download">Save TXT</button></div><p style="font-size:11px">0 = creator posts until progress stops. No captions or account credentials are collected. URLs stay in this browser until exported.</p></details>`;
  document.body.append(panel);
  const $=id=>panel.querySelector('#ftl-'+id), type=$('type'), lim=$('limit'), status=$('status');
  let timer=null, root=null, mode=null, cap=100, stalls=0, previousScroll=null;
  const show=(message)=>{status.textContent=message;};
  function current(){return type.value==='all'?merge(data.likes,data.favorites,data.posts):data[type.value];}
  function refresh(){ $('links').value=current().join('\n');}
  function persist(){try{localStorage.setItem(storeKey,JSON.stringify(data));}catch{show('Browser storage unavailable. Export before leaving.');}refresh();}
  function visible(el){return el&&el.isConnected&&el.getClientRects().length>0&&!el.closest('[hidden],[aria-hidden="true"]');}
  function visibleLinks(el){return Array.from(el.querySelectorAll('a[href]')).filter(visible).map(a=>a.href);}
  const selectors={
    likes:'[data-e2e="user-liked-item-list"],[data-e2e="user-like-item-list"],[data-e2e="liked-video-list"]',
    favorites:'[data-e2e="user-favorite-item-list"],[data-e2e="user-favorites-item-list"],[data-e2e="favorite-video-list"]',
    posts:'[data-e2e="user-post-item-list"]'
  };
  function currentGrid(kind) {
    const exact=Array.from(document.querySelectorAll(selectors[kind])).filter(visible);
    if(exact.length===1)return exact[0];
    // Some layouts reuse the posts grid for every profile tab. The user must explicitly confirm.
    if(kind!=='posts'){
      const generic=Array.from(document.querySelectorAll(selectors.posts)).filter(visible);
      if(generic.length===1 && window.confirm('TikTok uses a shared video grid. Is the '+kind+' tab visibly selected?')) return generic[0];
    }
    return null;
  }
  function activeSignature(){
    return Array.from(document.querySelectorAll('[role="tab"][aria-selected="true"], [data-e2e][aria-selected="true"]')).filter(visible).map(el=>el.getAttribute('data-e2e')+'|'+el.textContent.trim()).join(';');
  }
  let signature='';
  function stop(message) {
    clearInterval(timer);timer=null;root=null;mode=null;show(message);
  }
  function scrollingContainer(el) {
    for(let p=el;p&&p!==document.body;p=p.parentElement){
      const s=getComputedStyle(p);
      if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+20)return p;
    }
    return document.scrollingElement||document.documentElement;
  }
  function scan() {
    if(!root||!visible(root)||location.pathname.replace(/\/$/,'')!==route||type.value!==mode||(signature&&signature!==activeSignature())){stop('Stopped: profile or selected grid changed.');return;}
    const before=data[mode].length;
    data[mode]=append(data[mode],visibleLinks(root),cap,location.href);
    persist();
    const n=data[mode].length;
    if(n>=cap){stop(n+'/'+cap+' links collected. Download or copy.');return;}
    const sc=scrollingContainer(root);
    const old=sc.scrollTop;
    const moved=previousScroll!==null&&old!==previousScroll;
    stalls=(n===before&&!moved)?stalls+1:0;previousScroll=old;
    if(stalls>=6){stop(n+' links collected; no further progress. This is not proof of completeness.');return;}
    show(n+'/'+(Number.isFinite(cap)?cap:'open-ended')+' links; collecting…');
    sc.scrollBy({top:Math.max(300,Math.floor(sc.clientHeight*.85)),behavior:'auto'});
  }
  $('start').onclick=()=>{
    if(timer)stop('Restarting…');
    if(type.value==='all'){show('Select one TikTok tab to collect.');return;}
    if(location.pathname.replace(/\/$/,'')!==route){show('Profile changed. Reload this page before collecting.');return;}
    root=currentGrid(type.value);
    if(!root){show('No matching visible grid. Open the correct tab; if unavailable use TikTok data export.');return;}
    mode=type.value;cap=limitFor(mode,Number(lim.value));signature=activeSignature();stalls=0;previousScroll=null;
    // Existing entries stay in encounter order; clear the list to start a fresh latest-first pass.
    scan();if(root)timer=setInterval(scan,2200);
  };
  $('stop').onclick=()=>stop('Stopped. '+current().length+' links available.');
  type.onchange=()=>{if(timer)stop('Stopped: list selection changed.');lim.value=type.value==='posts'?'0':'100';refresh();show(current().length+' links saved locally.');};
  $('clear').onclick=()=>{if(type.value==='all'){show('Choose one list to clear.');return;}if(window.confirm('Clear saved links for this list only?')){stop('Cleared.');data[type.value]=[];persist();}};
  $('copy').onclick=async()=>{refresh();try{await navigator.clipboard.writeText($('links').value);show(current().length+' links copied.');}catch{$('links').select();show('Select and copy the text manually.');}};
  $('download').onclick=()=>{if(!current().length){show('No links to export.');return;}const u=URL.createObjectURL(new Blob([current().join('\n')+'\n'],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='forager-tiktok-'+type.value+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);};
  refresh();show(current().length+' links saved locally.');
})();
