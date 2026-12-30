// ==UserScript==
// @name         Glasstrove Screen Report
// @namespace    https://thelmasholar.local/glasstrove/screen-report
// @version      0.1.0
// @description  One-tap read-only TikTok viewport and native player geometry report. Temporary diagnostic only.
// @match        https://www.tiktok.com/*
// @match        https://tiktok.com/*
// @match        https://m.tiktok.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
(function(){'use strict';
const Q={page:'#main-content-homepage_hot',feed:'#main-content-homepage_hot #column-list-container',column:'[data-e2e="anchoring-player-column"]',host:'[data-e2e="anchoring-chrome-host"]',card:'article[data-e2e="recommend-list-item-container"]',player:'[data-e2e="feed-video"]',bar:'[data-e2e="anchoring-playback-chrome"]',progress:'[data-e2e="anchoring-progress-bar"]'};
const C={heart:'[data-e2e="like-icon"]',comment:'[data-e2e="comment-icon"]',save:'[data-e2e="favorite-icon"]',share:'[data-e2e="share-icon"]',more:'button[data-e2e="more-menu-icon"][data-more-menu-item-id]',play:'button[data-e2e="anchoring-playback-control-play"]',captions:'button[data-e2e="cinema-playback-control-captions"]',volume:'[data-e2e="cinema-playback-control-volume"] button',speed:'[data-e2e="cinema-playback-control-speed"] button',seek:'[role="slider"][aria-label="Video progress"]'};
const allowed=w=>w.location.protocol==='https:'&&['www.tiktok.com','tiktok.com','m.tiktok.com'].includes(w.location.hostname);
const route=w=>['/','/foryou','/foryou/'].includes(w.location.pathname);
const n=x=>Number.isFinite(x)?Math.round(x*100)/100:null;
const pick=(e,keys)=>Object.fromEntries(keys.map(k=>[k,n(e?.[k])]));
const enumV=(x,values)=>values.includes(x)?x:'unknown';
const one=(scope,sel)=>{if(!scope)return{node:null,count:0};const a=scope.querySelectorAll(sel);return{node:a.length===1?a[0]:null,count:Math.min(a.length,25)}};
const extent=r=>({left:r.left,top:r.top,right:r.right,bottom:r.bottom});
function intersection(a,b){return {left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)}}
const area=r=>Math.max(0,r.right-r.left)*Math.max(0,r.bottom-r.top);
function snapshot(w,e,v){if(!e)return null;const rect=e.getBoundingClientRect(),css=w.getComputedStyle(e);let clip=intersection(rect,v),hidden=false,ancestorLimit=false,cur=e;
 for(let i=0;cur;i++,cur=cur.parentElement){if(i===12){ancestorLimit=true;break}const c=w.getComputedStyle(cur);if(c.display==='none'||c.visibility==='hidden'||c.visibility==='collapse'||Number(c.opacity)===0)hidden=true;
 if(cur!==e){const a=cur.getBoundingClientRect();if(['hidden','clip','auto','scroll','overlay'].includes(c.overflowX)){clip.left=Math.max(clip.left,a.left);clip.right=Math.min(clip.right,a.right)}if(['hidden','clip','auto','scroll','overlay'].includes(c.overflowY)){clip.top=Math.max(clip.top,a.top);clip.bottom=Math.min(clip.bottom,a.bottom)}}}
 const total=area(rect),shown=area(clip),visibility=hidden||!shown||!total?'not_visible':ancestorLimit?'unknown':shown<total-1?'clipped':'inside';
 return{rect:pick(rect,['left','top','right','bottom','width','height']),...pick(e,['clientWidth','clientHeight','scrollWidth','scrollHeight','scrollTop','scrollLeft']),scrollRangeY:n(e.scrollHeight-e.clientHeight),overflowX:enumV(css.overflowX,['visible','hidden','clip','auto','scroll','overlay']),overflowY:enumV(css.overflowY,['visible','hidden','clip','auto','scroll','overlay']),position:enumV(css.position,['static','relative','absolute','fixed','sticky']),snap:enumV(css.scrollSnapType,['none','x mandatory','y mandatory','both mandatory','x proximity','y proximity','both proximity','block mandatory','block proximity','inline mandatory','inline proximity']),visibility,ancestorLimit};}
function report(w,d){const vv=w.visualViewport,visual=vv?pick(vv,['width','height','offsetTop','offsetLeft','pageTop','pageLeft','scale']):null;const usable=visual&&visual.width>0&&visual.height>0&&visual.offsetTop!==null&&visual.offsetLeft!==null;const v=usable?{left:visual.offsetLeft,top:visual.offsetTop,right:visual.offsetLeft+visual.width,bottom:visual.offsetTop+visual.height}:{left:0,top:0,right:w.innerWidth,bottom:w.innerHeight};const snap=e=>snapshot(w,e,v);const r={schema:'glasstrove.screen-report.v1',status:'unsupported_route',viewport:{layout:{width:n(w.innerWidth),height:n(w.innerHeight)},visual,clipBasis:usable?'visualViewport':'layout_fallback'},roles:{},counts:{},active:{status:'unknown'},controls:Object.fromEntries(Object.keys(C).map(k=>[k,{visibility:'unknown',matches:0}])),ancestors:{video:[],feed:[]},limits:{maxCards:24,maxAncestors:12,visibility:'geometry_only_not_hit_test',countCap:25}};
 if(!allowed(w)||!route(w))return r;
 try{for(const [k,e] of Object.entries({root:d.documentElement,body:d.body,scrollingElement:d.scrollingElement}))r.roles[k]=snap(e);
 const find=(k,scope,sel)=>{const a=one(scope,sel);r.counts[k]=a.count;r.roles[k]=snap(a.node);return a.node};
 find('page',d,Q.page);const feed=find('feed',d,Q.feed);if(!feed){r.status=r.counts.feed?'feed_ambiguous':'feed_missing';return r}
 const col=find('column',d,Q.column);if(!col||feed.closest(Q.column)!==col){r.status='column_unverified';return r}const host=find('host',col,Q.host);const bar=find('bar',host,Q.bar);find('progress',bar,Q.progress);
 const cards=feed.querySelectorAll(Q.card);r.counts.cards=Math.min(cards.length,25);if(cards.length>24){r.status='card_cap';return r}
 const candidates=[];for(const card of cards){if(card.parentElement!==feed)continue;const p=one(card,Q.player);if(!p.node)continue;const video=one(p.node,'video');const rect=card.getBoundingClientRect(),a=area(intersection(rect,v));if(a>0)candidates.push({card,player:p.node,video:video.node,area:a,playing:video.node?.paused===false&&video.node?.ended===false})}
 const playing=candidates.filter(x=>x.playing);let a=null;if(playing.length===1){a=playing[0];r.active.status='unique_playing'}else if(!playing.length){candidates.sort((a,b)=>b.area-a.area);if(candidates[0]&&candidates[0].area>=area(v)*.2&&(!candidates[1]||candidates[0].area>candidates[1].area*1.5)){a=candidates[0];r.active.status='dominant_visible_not_playback_verified'}}
 if(a){r.roles.card=snap(a.card);r.roles.player=snap(a.player);r.roles.video=snap(a.video)}
 const chain=e=>{let out=[];for(let i=0;e&&i<12;i++,e=e.parentElement)out.push({depth:i,...snap(e)});return out};r.ancestors.video=chain(a?.video);r.ancestors.feed=chain(feed);
 if(host)for(const [k,s] of Object.entries(C)){const q=one(host,s);if(q.node){const e=['heart','comment','save','share'].includes(k)?q.node.closest('button')||q.node:q.node;r.controls[k]={matches:q.count,...snap(e)}}else r.controls[k].matches=q.count}
 r.status=a&&host?'report_ready':a?'host_unverified':'active_unverified';return r;
 }catch(_){r.status='measurement_failed';return r}}
function install(w,d){if(!allowed(w)||w.top!==w||!d.body)return;const b=d.createElement('button');b.type='button';b.textContent='Screen Report';b.setAttribute('aria-label','Measure TikTok screen geometry');Object.assign(b.style,{position:'fixed',top:'max(8px, env(safe-area-inset-top))',right:'8px',zIndex:'2147483646',minHeight:'44px',padding:'8px 12px',borderRadius:'10px',border:'1px solid #8895a6',background:'#18232e',color:'#fff',font:'600 14px system-ui'});d.body.append(b);let panel=null;
 b.addEventListener('click',e=>{if(!e.isTrusted)return;try{panel?.remove();panel=null;const data=JSON.stringify(report(w,d),null,2),p=d.createElement('section');panel=p;Object.assign(p.style,{position:'fixed',top:'max(60px, env(safe-area-inset-top))',right:'8px',width:'min(92vw, 420px)',maxHeight:'65vh',overflow:'auto',padding:'12px',background:'#18232e',color:'#fff',border:'1px solid #8895a6',borderRadius:'12px',zIndex:'2147483647',font:'14px system-ui'});p.setAttribute('aria-label','Screen report result');const status=d.createElement('p');status.textContent='Screen geometry captured. No text, links or account details.';const field=d.createElement('textarea');field.setAttribute('aria-label','Report JSON');field.readOnly=true;field.value=data;Object.assign(field.style,{width:'100%',height:'110px',boxSizing:'border-box'});p.append(status,field);const button=(label,fn)=>{const x=d.createElement('button');x.type='button';x.textContent=label;Object.assign(x.style,{minHeight:'44px',margin:'4px',padding:'8px'});x.addEventListener('click',ev=>{if(ev.isTrusted)fn()});p.append(x)};button('Copy',async()=>{try{await w.navigator.clipboard.writeText(data);status.textContent='Copied. Send the JSON to your assistant.'}catch(_){field.focus();field.select();status.textContent='Select and copy the JSON manually.'}});button('Download',()=>{try{const a=d.createElement('a'),u=w.URL.createObjectURL(new w.Blob([data],{type:'application/json'}));a.href=u;a.download='glasstrove-screen-report.json';p.append(a);a.click();a.remove();w.URL.revokeObjectURL(u);status.textContent='Download requested.'}catch(_){status.textContent='Download unavailable; use Copy.'}});button('Close',()=>{p.remove();panel=null});d.body.append(p)}catch(_){b.textContent='Report failed — retry'}});
}
if(typeof module==='object'&&module.exports)module.exports={report,install};else install(window,document);
})();
