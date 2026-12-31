// ==UserScript==
// @name         Glasstrove Diagnostic Tester
// @namespace    https://thelmasholar.local/glasstrove/diagnostic-tester
// @version      0.2.0-test.1
// @description  Temporary opt-in screen, control and performance report. Copy locally; no network or storage.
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

const MAX_ENTRIES=500, SAMPLE_MS=8000, FRAME_CAP=960;
function routeKind(p){if(/^\/(?:foryou\/?)?$/.test(p))return 'for-you';if(/^\/following\/?$/.test(p))return 'following';if(/^\/@[^/]+\/video\/\d+\/?$/.test(p))return 'detail';if(/^\/@[^/]+\/?$/.test(p))return 'profile';return 'other'}
function layoutStatus(s){
 const str=typeof s==='string'?s.slice(0,240):'';
 const code=/^(N\d\d[a-z]?|S\d\d[a-z]?|P\d\d[a-z]?)\b/.exec(str)?.[0]||null;
 const outer=/Outer document scroll remains(?: \((\d{1,5})px\))?/i.exec(str);
 let category=code?'safety-gate':outer?'outer-scroll-remains':/Outer scroll resolved/i.test(str)?'fit-verified':/native .* restored|native screen restored|native layout restored/i.test(str)?'restored':/Checking measured native screen/i.test(str)?'checking':/preferences unavailable|preference could not be saved/i.test(str)?'preferences-unavailable':/For You native layout only/i.test(str)?'initial':'unknown';
 return {code,category,outerRemainingPx:outer?.[1]?Number(outer[1]):null};
}
function frameStats(intervals){
 const a=intervals.filter(x=>Number.isFinite(x)&&x>=0).slice(0,FRAME_CAP).sort((x,y)=>x-y);
 const pct=p=>a.length?n(a[Math.max(0,Math.ceil(a.length*p)-1)]):null;
 return {samples:a.length,p50Ms:pct(.5),p95Ms:pct(.95),maxMs:pct(1),over33ms:a.filter(x=>x>33).length,over50ms:a.filter(x=>x>50).length,capReached:intervals.length>=FRAME_CAP};
}
function resources(entries,minStart=0){
 const bounded=entries.slice(-MAX_ENTRIES),groups={};let count=0,knownTransferBytes=0,zeroOrUnavailableTransfer=0,knownEncodedBytes=0,zeroOrUnavailableEncoded=0;
 for(const e of bounded){if(!Number.isFinite(e.startTime)||e.startTime<minStart)continue;count++;let role='other';try{const h=new URL(e.name).hostname;if(/(^|\.)tiktokcdn(?:-[a-z]+)?\.com$|(^|\.)tiktokv\.com$|(^|\.)byteoversea\.com$/.test(h))role='media-cdn';else if(/(^|\.)tiktok\.com$/.test(h))role='first-party'}catch{}
 const t=enumV(e.initiatorType,['video','audio','img','script','css','fetch','xmlhttprequest','link','iframe','other']);
 const key=role+'/'+t,g=groups[key]||(groups[key]={count:0,knownTransferBytes:0,zeroOrUnavailableTransfer:0,knownEncodedBytes:0});
 g.count++;if(Number.isFinite(e.transferSize)&&e.transferSize>0){knownTransferBytes+=e.transferSize;g.knownTransferBytes+=e.transferSize}else{zeroOrUnavailableTransfer++;g.zeroOrUnavailableTransfer++}if(Number.isFinite(e.encodedBodySize)&&e.encodedBodySize>0){knownEncodedBytes+=e.encodedBodySize;g.knownEncodedBytes+=e.encodedBodySize}else zeroOrUnavailableEncoded++;
 }
 return {count,retainedEntries:entries.length,scanned:bounded.length,truncated:entries.length>MAX_ENTRIES,knownTransferBytes,zeroOrUnavailableTransfer,knownEncodedBytes,zeroOrUnavailableEncoded,groups};
}
function safeViewport(w){const v=w.visualViewport,x=v?.offsetLeft||0,y=v?.offsetTop||0;return {left:x,top:y,right:x+(v?.width||w.innerWidth),bottom:y+(v?.height||w.innerHeight)}}
function menuState(w,d){
 const viewport=safeViewport(w),host=d.getElementById('glasstrove-clean-root'),root=host?.shadowRoot,menu={mounted:!!host,shadowAvailable:!!root,host:host?snapshot(w,host,viewport):null,buttons:{}};
 for(const id of ['toggle','save','creator','panel','fit-toggle','rail-toggle','performance-toggle','diagnostic']){
  const el=root?.getElementById(id);
  if(!el){menu.buttons[id]={present:false};continue}
  let q=snapshot(w,el,viewport);const r=el.getBoundingClientRect();
  let hit=null;if(q?.visibility==='inside'&&r.width>0&&r.height>0){const h=d.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const inner=root.elementFromPoint?.(r.left+r.width/2,r.top+r.height/2);hit=inner?inner===el||el.contains(inner):h===host?null:h===el||el.contains(h)}
  menu.buttons[id]={present:true,visibility:q?.visibility||'unknown',rect:q?.rect||null,hidden:!!el.hidden,disabled:!!el.disabled,pressed:enumV(el.getAttribute('aria-pressed'),['true','false']),expanded:enumV(el.getAttribute('aria-expanded'),['true','false']),hit};
 }
 menu.fit=layoutStatus(root?.getElementById('layout-msg')?.textContent);
 menu.fitMarkers=d.querySelectorAll('[data-gt-measured-fit]').length;menu.preloadMarkers=d.querySelectorAll('[data-gt-lean-preload]').length;
 return menu;
}
function controlsState(w,d){
 const view=safeViewport(w),host=one(d,Q.host).node,out={};
 for(const [key,sel] of Object.entries(C)){
  const all=d.querySelectorAll(sel),inside=host?host.querySelectorAll(sel):[],el=inside.length===1?inside[0]:all.length===1?all[0]:null;
  let rect=null,visibility='unknown',hit=null,pointerEvents=null,translated=null;
  if(el){const button=el.closest('button')||el,r=button.getBoundingClientRect(),c=w.getComputedStyle(button),s=snapshot(w,button,view);rect=s?.rect||null;visibility=s?.visibility||'unknown';pointerEvents=c.pointerEvents==='none'?'none':'other';translated=!!(c.translate&&c.translate!=='none');if(visibility==='inside'&&r.width>0&&r.height>0){let h=d.elementFromPoint(r.left+r.width/2,r.top+r.height/2);hit=!!h&&(h===button||button.contains(h))}}
  out[key]={pageMatches:Math.min(all.length,25),hostMatches:Math.min(inside.length,25),visibility,rect,hit,pointerEvents,translated};
 }return out;
}
function mediaState(d){
 const all=d.querySelectorAll('video'),rows=[...all].slice(0,24);let withSource=0,playing=0,buffered=0,metadata=0,tracks=0,totalFrames=0,droppedFrames=0,qualityAvailable=0;
 for(const v of rows){try{if(v.currentSrc)withSource++;if(!v.paused&&!v.ended)playing++;if(v.readyState>=1)metadata++;if(v.buffered?.length)buffered++;tracks+=v.textTracks?.length||0;const q=v.getVideoPlaybackQuality?.();if(q&&Number.isFinite(q.totalVideoFrames)&&Number.isFinite(q.droppedVideoFrames)){qualityAvailable++;totalFrames+=q.totalVideoFrames;droppedFrames+=q.droppedVideoFrames}}catch{}}
 return {videos:all.length,inspected:rows.length,withSource,playing,metadata,buffered,captionTrackCount:tracks,qualityAvailable,totalFrames:qualityAvailable?totalFrames:null,droppedFrames:qualityAvailable?droppedFrames:null};
}
function snapshotAll(w,d){
 const own=d.getElementById('glasstrove-diagnostic-tester'),prior=own?.style.pointerEvents;
 if(own)own.style.pointerEvents='none';
 try{
 const start=w.performance.now(),geometry=report(w,d),viewport=safeViewport(w);
 const page=one(d,Q.page).node,row=page?.parentElement,shell=row?.parentElement;
 const perf=w.performance,nav=perf.getEntriesByType('navigation')[0];
 const navFields=['responseStart','responseEnd','domContentLoadedEventEnd','loadEventEnd'];
 const res={route:routeKind(w.location.pathname),hasQuery:!!w.location.search,hasHash:!!w.location.hash,geometry,
   appShell:{row:row?snapshot(w,row,viewport):null,shell:shell?snapshot(w,shell,viewport):null,minHeightPx:shell?n(parseFloat(w.getComputedStyle(shell).minHeight)):null},menu:menuState(w,d),controls:controlsState(w,d),media:mediaState(d),
   domNodes:d.getElementsByTagName('*').length,iframes:d.getElementsByTagName('iframe').length,
   visibility:d.hidden?'hidden':'visible',navigation:nav?pick(nav,navFields):null,jsHeapBytes:Number.isFinite(perf.memory?.usedJSHeapSize)?n(perf.memory.usedJSHeapSize):null};
 res.snapshotCostMs=n(perf.now()-start);return res;
 }finally{if(own)own.style.pointerEvents=prior||''}
}
function capture(w,d,done){
 const begin=w.performance.now();let first=null,last=null;
 try{first=snapshotAll(w,d)}catch{first={error:'snapshot-unavailable'}}
 const start=w.performance.now(),frames=[],events={scroll:0,play:0,playing:0,waiting:0,stalled:0,loadstart:0,resize:0,error:0},listeners=[];let running=true,previous=null,frame=0,timer=0,po=null,longTasks=0,longTaskMs=0,longSupported=false;
 function listen(target,name,fn,capture=false){target?.addEventListener?.(name,fn,{passive:true,capture});listeners.push([target,name,fn,capture])}
 function stop(reason){
  if(!running)return;running=false;w.clearTimeout(timer);if(frame)w.cancelAnimationFrame?.(frame);
  for(const [target,name,fn,cap] of listeners)target?.removeEventListener?.(name,fn,cap);
  const addLong=entries=>{for(const e of entries){if(e.startTime>=start&&Number.isFinite(e.duration)){longTasks++;longTaskMs+=e.duration}}};
  try{if(po)addLong(po.takeRecords());po?.disconnect()}catch{}
  const end=w.performance.now();
  try{last=snapshotAll(w,d)}catch{last={error:'snapshot-unavailable'}}
  let network=null;try{network=resources(w.performance.getEntriesByType('resource'),start)}catch{}
  done({schema:'glasstrove.diagnostic-tester.v2',version:'0.2.0-test.1',durationMs:n(end-start),stopReason:reason,setupMs:n(start-begin),start:first,end:last,performance:{frames:frameStats(frames),events,network,longTasks:longSupported?{count:longTasks,totalMs:n(longTaskMs)}:null},limits:{resourceEntries:MAX_ENTRIES,frameIntervals:FRAME_CAP,measurement:'bounded 8-second observer; no CPU/GPU, physical RAM, power or full network waterfall; snapshots cause some measurement overhead'}});
 }
 for(const ev of ['scroll','play','playing','waiting','stalled','loadstart'])listen(d,ev,e=>{if(ev==='scroll'||e.target?.tagName==='VIDEO')events[ev]++},true);
 listen(w,'resize',()=>events.resize++);listen(w,'error',()=>events.error++,true);listen(d,'visibilitychange',()=>{if(d.hidden)stop('hidden')});listen(w,'pagehide',()=>stop('pagehide'));
 try{const PO=w.PerformanceObserver;if(PO?.supportedEntryTypes?.includes('longtask')){po=new PO(list=>{for(const e of list.getEntries())if(e.startTime>=start&&Number.isFinite(e.duration)){longTasks++;longTaskMs+=e.duration}});po.observe({entryTypes:['longtask']});longSupported=true}}catch{po=null}
 function tick(t){if(!running)return;if(previous!==null&&frames.length<FRAME_CAP)frames.push(t-previous);previous=t;if(frames.length<FRAME_CAP)frame=w.requestAnimationFrame(tick)}
 if(w.requestAnimationFrame)frame=w.requestAnimationFrame(tick);timer=w.setTimeout(()=>stop('completed'),SAMPLE_MS);return ()=>stop('cancelled');
}
function install(w,d){
 if(!allowed(w)||w.top!==w||!d.body||d.getElementById('glasstrove-diagnostic-tester'))return;
 const host=d.createElement('div');host.id='glasstrove-diagnostic-tester';
 Object.assign(host.style,{position:'fixed',top:'max(8px, env(safe-area-inset-top))',right:'8px',zIndex:'2147483647',maxWidth:'90vw'});
 const root=host.attachShadow({mode:'open'});root.innerHTML='<style>button{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid #80968c;background:#172821;color:#fff;font:600 14px system-ui;touch-action:manipulation}textarea{display:block;margin-top:6px;width:min(86vw,420px);height:96px;box-sizing:border-box;font:12px monospace;background:#13211c;color:#fff}textarea[hidden]{display:none}</style><button type="button">Glasstrove Diagnostic</button><textarea hidden readonly aria-label="Copy diagnostic report"></textarea>';
 const button=root.querySelector('button'),field=root.querySelector('textarea');let state='idle',data='';
 d.body.append(host);
 button.addEventListener('click',async e=>{if(!e.isTrusted)return;
  if(state==='ready'){try{await w.navigator.clipboard.writeText(data);button.textContent='Copied · tap to retest';field.hidden=true;state='idle'}catch{field.hidden=false;field.value=data;field.focus();field.select();button.textContent='Copy selected text';}return}
  if(state!=='idle')return;state='running';field.hidden=true;button.disabled=true;button.textContent='Testing 8s · swipe normally';
  try{capture(w,d,result=>{data=JSON.stringify(result);field.value=data;button.disabled=false;button.textContent='Copy report';state='ready'})}catch{button.disabled=false;button.textContent='Diagnostic failed · retry';state='idle'}});
}
if(typeof module==='object'&&module.exports)module.exports={report,install,layoutStatus,frameStats,resources,routeKind,capture};else install(window,document);
})();

