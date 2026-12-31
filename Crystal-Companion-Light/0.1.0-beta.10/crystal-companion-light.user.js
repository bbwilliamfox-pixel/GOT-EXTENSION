// ==UserScript==
// @name Crystal Companion Light
// @namespace crystal.local.companion-light
// @version 0.1.0-beta.10
// @match https://chatgpt.com/*
// @grant GM_registerMenuCommand
// @inject-into content
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{
'use strict';
// Light beta4 candidate: narrowly contain already-mounted old offscreen DIL bodies.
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
// Automatic Dot-only status styles; preference lasts for current document.
function createDotStaticStatus(d){
 const CSS='main.thread-pane span.loading-shimmer-pure-text.loading-shimmer-working{animation:none!important;background-image:none!important;-webkit-text-fill-color:currentColor!important}main.thread-pane .typing-indicator[role="status"][aria-live="polite"] .typing-bubble[aria-hidden="true"] > .typing-dots > span{animation:none!important;opacity:1!important}';
 let sheet=null;
 function enabled(){return !!(sheet?.isConnected&&sheet.sheet)}
 function stop(){try{sheet?.remove()}catch{}sheet=null}
 function start(){if(enabled())return true;try{const root=d.head||d.documentElement;if(!root)return false;sheet=d.createElement('style');sheet.id='crystal-light-static-status';sheet.textContent=CSS;root.append(sheet);if(!enabled()){stop();return false}return true}catch{stop();return false}}
 return{start,stop,enabled};
}

// Opt-in bounded diagnostic. No audio, text, route IDs, URLs, or outgoing requests.
function createStaticAssetTrace(state){
 const routes=['dot','instant-chat','chatgpt-home','project-chat','other'],kinds=['script','link','css','fetch','xmlhttprequest','other'];
 const id=createStaticAssetTrace.id;
 const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?Math.round(v):null;
 const safeRoute=x=>routes.includes(x)?x:'other',safeKind=x=>kinds.includes(x)?x:'other';
 const byte=x=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=1e12?Math.round(x):null;
 const byId=new Map(state.ids.map((x,i)=>[x,i])),initialKeys=new Map(state.initial.map((r,i)=>[r[0]+':'+r[1],i])),seen=new Set(state.loads.map(r=>r.slice(0,4).join(':')+':'+r[8]));
 function index(asset){if(byId.has(asset))return byId.get(asset);if(state.ids.length>=200){state.dropped.ids++;return null}const i=state.ids.length;state.ids.push(asset);byId.set(asset,i);return i}
 function initialId(asset,segment,source){if(!asset||!Number.isSafeInteger(segment)||bounded(segment,1,20)===null||![1,2,3].includes(source))return;const i=index(asset);if(i===null)return;const key=i+':'+segment;if(initialKeys.has(key)){state.initial[initialKeys.get(key)][2]|=source;return}if(state.initial.length>=240){state.dropped.initial++;return}initialKeys.set(key,state.initial.length);state.initial.push([i,segment,source])}
 function loadId(asset,segment,start,end,r0,r1,transfer,encoded,kind){if(!asset||!Number.isSafeInteger(segment)||bounded(segment,1,20)===null||bounded(start,-3600000,45000)===null||bounded(end,0,45000)===null||end<start)return;const i=index(asset);if(i===null)return;const row=[i,segment,Math.round(start),Math.round(end),safeRoute(r0),safeRoute(r1),byte(transfer),byte(encoded),safeKind(kind)],key=row.slice(0,4).join(':')+':'+row[8];if(seen.has(key))return;if(state.loads.length>=256){state.dropped.loads++;return}seen.add(key);state.loads.push(row)}
 function initial(u,seg,source){initialId(id(u,source===2),seg,source)}
 function load(e,seg,localStart,offset,r0,r1){const a=id(e?.name);if(!a||!Number.isFinite(e.startTime))return;const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart)return;loadId(a,seg,e.startTime-localStart+offset,end-localStart+offset,r0,r1,e.transferSize,e.encodedBodySize,e.initiatorType)}
 return {initial,load};
}
createStaticAssetTrace.empty=()=>({ids:[],initial:[],loads:[],census:[],dropped:{ids:0,initial:0,loads:0,census:0}});
createStaticAssetTrace.id=(u,relative=false)=>{const p='https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',r='/cdn/assets/startup-v2/optimized/assets/';if(typeof u!=='string'||u.length>180)return null;const x=u.startsWith(p)?u.slice(p.length):relative&&u.startsWith(r)?u.slice(r.length):null;return x&&x.length<=100&&!/\s/.test(x)&&/^(?:async\/)?(?:[0-9a-f]{12}\.(?:css|js)|manifest-[0-9a-f]{8}\.js|[0-9]{1,9}\.[0-9a-f]{10}\.js|router-entry-[0-9a-f]{64}\.js)$/.test(x)?x:null};
createStaticAssetTrace.clean=v=>{const s=createStaticAssetTrace.empty(),t=createStaticAssetTrace(s),p='https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',valid=(v,i)=>Number.isSafeInteger(i)&&i>=0&&i<200&&Array.isArray(v?.ids)&&typeof v.ids[i]==='string'&&createStaticAssetTrace.id(p+v.ids[i])?p+v.ids[i]:null;for(const r of (Array.isArray(v?.initial)?v.initial:[]).slice(0,240))if(Array.isArray(r)&&r.length===3&&valid(v,r[0])&&Number.isSafeInteger(r[1])&&r[1]>=1&&r[1]<=20&&[1,2,3].includes(r[2])){if(r[2]&1)t.initial(valid(v,r[0]),r[1],1);if(r[2]&2)t.initial(valid(v,r[0]),r[1],2)}for(const r of (Array.isArray(v?.loads)?v.loads:[]).slice(0,256))if(Array.isArray(r)&&r.length===9&&valid(v,r[0])&&Number.isSafeInteger(r[1])&&r[1]>=1&&r[1]<=20&&Number.isFinite(r[2])&&Number.isFinite(r[3])&&r[3]>=0&&r[3]<=45000&&r[2]<=r[3])t.load({name:valid(v,r[0]),startTime:r[2],responseEnd:r[3],duration:r[3]-r[2],transferSize:r[6],encodedBodySize:r[7],initiatorType:r[8]},r[1],0,0,r[4],r[5]);for(const r of (Array.isArray(v?.census)?v.census:[]).slice(0,20))if(Array.isArray(r)&&r.length===3&&Number.isSafeInteger(r[0])&&r[0]>=1&&r[0]<=20&&typeof r[1]==='boolean'&&typeof r[2]==='boolean')s.census.push([r[0],r[1],r[2]]);for(const k of Object.keys(s.dropped))if(Number.isSafeInteger(v?.dropped?.[k])&&v.dropped[k]>=0)s.dropped[k]+=Math.min(1000000,v.dropped[k]);return s};

function createLightDiagnostic(w,d,notify=()=>{},clock=Date.now){
 const KEY='crystal.light.diagnostic.v4',DURATION=45000,PERF=w.performance;
 const ROUTES=['dot','instant-chat','chatgpt-home','project-chat','other'],ACTIONS=['mic-button','chat-navigation','button','link','other','composer-focus'],Reasons=['completed','cancelled','expired-after-navigation'];
 const number=(v,min=0,max=1e12)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):null;
 const route=p=>/^\/dots(?:\/|$)/.test(p)?'dot':/^\/(?:c|uc)\/[^/]+\/?$/.test(p)?'instant-chat':p==='/'?'chatgpt-home':/^\/g\/[^/]+\/c\/[^/]+\/?$/.test(p)?'project-chat':'other';
 const MIC_STATES=['idle','busy','recording','processing','transcribing','loading','on','off','changed','unknown','missing','ambiguous'];
 const binTemplate=()=>({frames:0,gapsOver50:0,maxGapMs:0,resourceStarts:0,resourceEnds:0,scriptEnds:0,fetchEnds:0,knownTransferBytes:0,unknownTransfer:0,eventCount:0,maxInputDelayMs:0,processingSamples:0,maxProcessingMs:0,presentationSamples:0,maxPresentationMs:0});
 const fresh=()=>({staticAssets:createStaticAssetTrace.empty(),schema:'crystal.light.diagnostic.v4',start:clock(),done:false,reason:null,end:null,segments:0,intervals:[],bins:Array.from({length:45},binTemplate),gaps:[],ownCost:{callbacks:0,totalMs:0,maxMs:0},routes:[],snapshots:[],actions:[],events:{click:0,mic:0,focus:0,scroll:0,resize:0,visibility:0},network:{count:0,alreadyInFlight:0,knownTransferBytes:0,unknownTransfer:0,knownEncodedBytes:0,unknownEncoded:0,types:{}},longTasks:{count:0,totalMs:0,maxMs:0},layoutShift:{count:0,total:0,noRecentInput:0},eventTiming:{count:0,maxDurationMs:0,maxInputDelayMs:0},support:{resource:false,longtask:false,event:false,'layout-shift':false},storage:true});
 let assetTrace=null,record=null,frame=0,timer=0,active=false,lastFrame=null,lastPath=null,localStart=0,segmentOffset=0,observers=[],pending=[],lastProbe=0,awaitComposer=false,resizePending=false,lastResizeProbe=0;
 const time=()=>record?number(clock()-record.start,0,DURATION):0;
 const relative=t=>segmentOffset+t-localStart;const bucket=t=>record.bins[Math.min(44,Math.max(0,Math.floor(t/1000)))];
 const read=()=>{try{const raw=w.sessionStorage.getItem(KEY);if(!raw||raw.length>180000)return null;const v=JSON.parse(raw);if(v?.schema!=='crystal.light.diagnostic.v4'||!Number.isSafeInteger(v.start)||v.start>clock()||clock()-v.start>3600000)return null;
  const n=fresh();n.staticAssets=createStaticAssetTrace.clean(v.staticAssets);n.start=v.start;n.done=v.done===true;n.reason=Reasons.includes(v.reason)?v.reason:null;n.end=number(v.end,0,DURATION);n.segments=number(v.segments,0,20)||0;n.intervals=(Array.isArray(v.intervals)?v.intervals:[]).slice(0,6000).map(x=>number(x,0,45000)).filter(x=>x!==null);
  const cleanRoute=x=>ROUTES.includes(x)?x:'other';n.routes=(Array.isArray(v.routes)?v.routes:[]).slice(0,60).filter(x=>x&&typeof x==='object').map(x=>({t:number(x.t,0,DURATION),route:cleanRoute(x.route),composerReadyMs:number(x.composerReadyMs,0,DURATION)}));
  n.actions=(Array.isArray(v.actions)?v.actions:[]).slice(0,120).filter(x=>x&&typeof x==='object'&&ACTIONS.includes(x.kind)).map(x=>({t:number(x.t,0,DURATION),kind:x.kind,route:cleanRoute(x.route),nextFrameMs:number(x.nextFrameMs,0,45000),micUiChangeMs:number(x.micUiChangeMs,0,8000),micBefore:MIC_STATES.includes(x.micBefore)?x.micBefore:null,micAfter:MIC_STATES.includes(x.micAfter)?x.micAfter:null,editorLostMs:number(x.editorLostMs,0,8000),editorReturnedMs:number(x.editorReturnedMs,0,8000),controlReplaced:x.controlReplaced===true}));
  n.snapshots=(Array.isArray(v.snapshots)?v.snapshots:[]).slice(0,60).filter(x=>x&&typeof x==='object').map(x=>({t:number(x.t,0,DURATION),route:cleanRoute(x.route),reason:['start','route','ready','end','pagehide','resize'].includes(x.reason)?x.reason:'route',width:number(x.width,0,10000),height:number(x.height,0,10000),layoutHeight:number(x.layoutHeight,0,10000),viewportOffsetTop:number(x.viewportOffsetTop,-10000,10000),composerSurface:{width:number(x.composerSurface?.width,0,10000),height:number(x.composerSurface?.height,0,10000),backdropBlurPx:number(x.composerSurface?.backdropBlurPx,0,100)},animationsRunning:number(x.animationsRunning,0,1000),domNodes:number(x.domNodes,0,100000),composerCount:number(x.composerCount,0,1000),visibleRouteComposerCount:number(x.visibleRouteComposerCount,0,1000),turns:number(x.turns,0,10000),nativeSkipped:number(x.nativeSkipped,0,10000),images:number(x.images,0,100000),heapBytes:number(x.heapBytes),navigation:{responseStart:number(x.navigation?.responseStart),domContentLoaded:number(x.navigation?.domContentLoaded),loadEnd:number(x.navigation?.loadEnd)},snapshotCostMs:number(x.snapshotCostMs,0,45000)}));
  for(const k of Object.keys(n.events))n.events[k]=number(v.events?.[k],0,1e7)||0;for(const k of Object.keys(n.network).filter(k=>k!=='types'))n.network[k]=number(v.network?.[k])||0;for(const k of ['script','css','img','fetch','xmlhttprequest','link','font','video','audio','other'])if(v.network?.types?.[k])n.network.types[k]=number(v.network.types[k],0,1e7)||0;
  for(const key of ['longTasks','layoutShift','eventTiming'])for(const k of Object.keys(n[key]))n[key][k]=typeof v[key]?.[k]==='number'&&Number.isFinite(v[key][k])?Math.max(0,Math.min(1e12,v[key][k])):0;for(const k of Object.keys(n.support))n.support[k]=v.support?.[k]===true;n.storage=v.storage===true;for(let i=0;i<45;i++)for(const k of Object.keys(n.bins[i]))n.bins[i][k]=number(v.bins?.[i]?.[k])||0;n.gaps=(Array.isArray(v.gaps)?v.gaps:[]).slice(0,12).filter(x=>x&&typeof x==='object').map(x=>({endMs:number(x.endMs,0,DURATION),durationMs:number(x.durationMs,0,DURATION),route:cleanRoute(x.route)}));for(const k of Object.keys(n.ownCost))n.ownCost[k]=number(v.ownCost?.[k])||0;return n
 }catch{return null}};
 function save(){try{w.sessionStorage.setItem(KEY,JSON.stringify(record))}catch{if(record)record.storage=false}}
 const count=q=>{try{return Math.min(100000,d.querySelectorAll(q).length)}catch{return null}};
 const composer=()=>count('textarea#mobile-composer-prompt,[role="textbox"][contenteditable="true"][data-composer-markdown],form[data-mobile-composer] [role="textbox"][contenteditable="true"],#prompt-textarea');
 function visibleComposerCount(){try{const k=route(w.location.pathname),sel=k==='dot'?'main.thread-pane .conversation-footer [role="textbox"][contenteditable="true"][data-composer-markdown]':k==='other'?null:'form[data-mobile-composer] textarea#mobile-composer-prompt,form[data-mobile-composer] [role="textbox"][contenteditable="true"],#prompt-textarea';if(!sel)return null;return Math.min(1000,[...d.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();return e.isConnected&&r.width>2&&r.height>2&&!e.closest('[aria-hidden="true"],[inert]')}).length)}catch{return null}}
 function surface(){try{const nodes=d.querySelectorAll('main [data-composer-layout][data-composer-overflow][data-composer-radius-variant][data-composer-density][data-composer-surface-variant][role="presentation"]');if(nodes.length!==1)return {width:null,height:null,backdropBlurPx:null};const e=nodes[0],r=e.getBoundingClientRect(),css=w.getComputedStyle(e),m=/blur\(([0-9.]+)px\)/.exec(css.backdropFilter||css.webkitBackdropFilter||'');return {width:number(r.width,0,10000),height:number(r.height,0,10000),backdropBlurPx:m?number(Number(m[1]),0,100):0}}catch{return {width:null,height:null,backdropBlurPx:null}}}
 function animations(){try{if(typeof d.getAnimations!=='function')return null;return d.getAnimations().slice(0,1000).filter(a=>a.playState==='running').length}catch{return null}}
 function snap(reason){if(!record||record.snapshots.length>=60)return;const begin=PERF.now(),nav=PERF.getEntriesByType?.('navigation')?.[0],vv=w.visualViewport;record.snapshots.push({t:time(),route:route(w.location.pathname),reason,width:number(vv?.width||w.innerWidth,0,10000),height:number(vv?.height||w.innerHeight,0,10000),layoutHeight:number(d.documentElement?.clientHeight||w.innerHeight,0,10000),viewportOffsetTop:number(vv?.offsetTop,-10000,10000),composerSurface:surface(),animationsRunning:animations(),domNodes:number(d.getElementsByTagName('*').length,0,100000),composerCount:composer(),visibleRouteComposerCount:visibleComposerCount(),turns:count('[data-message-author-role],main.thread-pane article,[data-virtualized-turn]'),nativeSkipped:count('[data-message-render-skipped]'),images:count('img'),heapBytes:number(PERF.memory?.usedJSHeapSize),navigation:{responseStart:number(nav?.responseStart),domContentLoaded:number(nav?.domContentLoadedEventEnd),loadEnd:number(nav?.loadEventEnd)},snapshotCostMs:number(PERF.now()-begin)})}
 function noteRoute(reason){const p=w.location.pathname;if(lastPath===p)return;lastPath=p;if(record.routes.length<60){record.routes.push({t:time(),route:route(p),composerReadyMs:null});awaitComposer=true}snap(reason)}
 const micState=b=>{if(!b)return'missing';const attr=b.getAttribute?.('data-dictation-button');if(b.getAttribute?.('aria-busy')==='true')return'busy';if(attr!==null&&attr!==undefined)return ['idle','recording','processing','transcribing','loading','busy'].includes(attr)?attr:'changed';const label=[b?.getAttribute?.('aria-label'),b?.getAttribute?.('data-testid'),b?.getAttribute?.('title')].filter(Boolean).join(' ');if(/stop (?:dictation|recording|voice)|stop[-_ ](?:record|dictat)|end voice/i.test(label))return'on';if(b?.getAttribute?.('aria-pressed')==='true')return'on';if(b?.getAttribute?.('aria-pressed')==='false')return'off';return'unknown'};
 function actionKind(target){const b=target?.closest?.('button,[role="button"],a[href]');if(!b)return['other',null];const label=[b.getAttribute('aria-label'),b.getAttribute('data-testid'),b.getAttribute('title')].filter(Boolean).join(' ');if(b.getAttribute('data-dictation-button')!=null||/dictat|speech[- ]to[- ]text|microphone|(?:^|[-_ ])mic(?:[-_ ]|$)|voice[-_ ](?:input|mode)|(?:speech|voice|microphone)[-_ ]button|(?:start|stop)[-_ ](?:recording|voice)|transcrib/i.test(label))return['mic-button',b];if(b.tagName==='A'){const href=b.getAttribute('href')||'';return[/^(?:https:\/\/chatgpt\.com)?\/(?:dots(?:\/|$)|(?:c|uc)\/|g\/[^/]+\/c\/)/.test(href)?'chat-navigation':'link',b]}return['button',b]}
 function click(e){if(!e.isTrusted)return;record.events.click++;const [kind,b]=actionKind(e.target);if(kind==='mic-button')record.events.mic++;if(record.actions.length>=120)return;const a={t:time(),kind,route:route(w.location.pathname),nextFrameMs:null,micUiChangeMs:null,micBefore:kind==='mic-button'?micState(b):null,micAfter:null,editorLostMs:null,editorReturnedMs:null,controlReplaced:false};record.actions.push(a);if(pending.length<12)pending.push({a,b,at:PERF.now(),path:w.location.pathname,mic:kind==='mic-button',nativeDictation:kind==='mic-button'&&b?.getAttribute?.('data-dictation-button')!=null,nextProbe:0,hadEditor:kind==='mic-button'&&visibleComposerCount()>0})}
 function focus(e){if(!e.target?.matches?.('textarea#mobile-composer-prompt,[role="textbox"][contenteditable="true"],#prompt-textarea'))return;record.events.focus++;if(record.actions.length<120)record.actions.push({t:time(),kind:'composer-focus',route:route(w.location.pathname),nextFrameMs:null,micUiChangeMs:null,micBefore:null})}
 const scroll=()=>record.events.scroll++,resize=()=>{record.events.resize++;resizePending=true},visibility=()=>{record.events.visibility++;lastFrame=null},navigation=()=>noteRoute('route');
 function assetRouteAt(t){for(let i=record.routes.length-1;i>=0;i--)if(record.routes[i].t<=t)return record.routes[i].route;return'other'}
 function assetLoad(e,end){try{if(!createStaticAssetTrace.id(e?.name))return;assetTrace?.load(e,record.segments,localStart,segmentOffset,assetRouteAt(relative(e.startTime)),assetRouteAt(relative(end)))}catch{}}
 function assetCensus(){
  let resource=false,dom=false;const a=record.staticAssets;
  try{const all=PERF.getEntriesByType?.('resource');if(Array.isArray(all)){resource=true;const list=all.slice(-1000);a.dropped.census+=Math.max(0,all.length-list.length);for(const e of list){if(!Number.isFinite(e.startTime))continue;const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart)assetTrace.initial(e.name,record.segments,1);else if(relative(end)<=DURATION)assetLoad(e,end)}}}catch{}
  try{const all=d.querySelectorAll('script[src],link[rel="stylesheet"],link[rel="modulepreload"],link[rel="preload"][as="script"],link[rel="preload"][as="style"]');dom=true;a.dropped.census+=Math.max(0,all.length-500);for(let i=0;i<Math.min(all.length,500);i++){const e=all[i];assetTrace.initial(e.getAttribute(e.tagName==='SCRIPT'?'src':'href'),record.segments,2)}}catch{}
  if(a.census.length<20)a.census.push([record.segments,resource,dom]);
 }
 function observe(type,entries){for(const e of entries){if(!Number.isFinite(e.startTime))continue;if(type==='resource'){const end=Number.isFinite(e.responseEnd)&&e.responseEnd>0?e.responseEnd:e.startTime+(Number.isFinite(e.duration)?e.duration:0);if(end<localStart||relative(end)>DURATION)continue;assetLoad(e,end);const q=record.network;q.count++;const b=bucket(relative(end));b.resourceEnds++;if(e.startTime>=localStart)bucket(relative(e.startTime)).resourceStarts++;else q.alreadyInFlight++;if(e.initiatorType==='script')b.scriptEnds++;if(e.initiatorType==='fetch'||e.initiatorType==='xmlhttprequest')b.fetchEnds++;if(typeof e.transferSize==='number'&&e.transferSize>0)b.knownTransferBytes+=e.transferSize;else b.unknownTransfer++;if(typeof e.transferSize==='number'&&e.transferSize>0)q.knownTransferBytes+=e.transferSize;else q.unknownTransfer++;if(typeof e.encodedBodySize==='number'&&e.encodedBodySize>0)q.knownEncodedBytes+=e.encodedBodySize;else q.unknownEncoded++;const k=['script','css','img','fetch','xmlhttprequest','link','font','video','audio'].includes(e.initiatorType)?e.initiatorType:'other';q.types[k]=(q.types[k]||0)+1}else if(e.startTime<localStart||relative(e.startTime)>DURATION)continue;else if(type==='longtask'){let n=number(e.duration);if(n!==null){record.longTasks.count++;record.longTasks.totalMs+=n;record.longTasks.maxMs=Math.max(n,record.longTasks.maxMs)}}else if(type==='event'&&['click','pointerdown','pointerup','touchstart','touchend','keydown'].includes(e.name)){record.eventTiming.count++;record.eventTiming.maxDurationMs=Math.max(number(e.duration)||0,record.eventTiming.maxDurationMs);const delta=number(e.processingStart-e.startTime);if(delta!==null)record.eventTiming.maxInputDelayMs=Math.max(delta,record.eventTiming.maxInputDelayMs);const b=bucket(relative(e.startTime));b.eventCount++;b.maxInputDelayMs=Math.max(delta||0,b.maxInputDelayMs);const work=number(e.processingEnd-e.processingStart),present=number(e.startTime+e.duration-e.processingEnd);if(work!==null){b.processingSamples++;b.maxProcessingMs=Math.max(work,b.maxProcessingMs)}if(present!==null){b.presentationSamples++;b.maxPresentationMs=Math.max(present,b.maxPresentationMs)}}else if(type==='layout-shift'&&typeof e.value==='number'&&Number.isFinite(e.value)){record.layoutShift.count++;record.layoutShift.total+=e.value;if(!e.hadRecentInput)record.layoutShift.noRecentInput+=e.value}}}
 function beginObservers(){const PO=w.PerformanceObserver;if(!PO)return;for(const type of Object.keys(record.support)){try{if(PO.supportedEntryTypes&&!PO.supportedEntryTypes.includes(type))continue;const o=new PO(list=>{if(active)observe(type,list.getEntries())});o.observe({type,...(type==='event'?{durationThreshold:16}:{})});observers.push({o,type});record.support[type]=true}catch{}}}
 function detach(){if(frame)w.cancelAnimationFrame(frame);if(timer)w.clearTimeout(timer);frame=timer=0;for(const {o,type} of observers){try{observe(type,o.takeRecords?.()||[]);o.disconnect()}catch{}}observers=[];for(const [target,key,fn,opt] of bindings)try{target?.removeEventListener(key,fn,opt)}catch{}bindings=[];active=false;pending=[];lastFrame=null;assetTrace=null}
 let bindings=[];function bind(target,key,fn,opt){if(!target?.addEventListener)return;target.addEventListener(key,fn,opt);bindings.push([target,key,fn,opt])}
 function pagehide(){if(!active)return;snap('pagehide');detach();save();w.addEventListener?.('pageshow',resume,{once:true})}
 function frameTick(ts){frame=0;if(!active)return;const costStart=PERF.now();if(clock()-record.start>=DURATION)return stop('completed');if(lastFrame!==null&&!d.hidden&&record.intervals.length<6000&&ts>=lastFrame){const gap=Math.min(45000,ts-lastFrame);record.intervals.push(gap);const b=bucket(time());b.frames++;if(gap>50)b.gapsOver50++;b.maxGapMs=Math.max(b.maxGapMs,number(gap)||0);if(gap>50){record.gaps.push({endMs:time(),durationMs:number(gap),route:route(w.location.pathname)});record.gaps.sort((a,b)=>b.durationMs-a.durationMs);record.gaps.splice(12)}}lastFrame=d.hidden?null:ts;noteRoute('route');
  if(pending.length){const now=PERF.now();for(const p of pending){if(p.a.nextFrameMs===null)p.a.nextFrameMs=number(now-p.at,0,45000);if(!p.mic||now-p.at>8000||p.path!==w.location.pathname||d.hidden||now<p.nextProbe)continue;p.nextProbe=now+250;let b=p.b?.isConnected?p.b:null;if(p.a.route==='dot'&&p.nativeDictation){const matches=d.querySelectorAll('main.thread-pane .conversation-footer button[data-dictation-button]');if(matches.length===1){if(matches[0]!==p.b)p.a.controlReplaced=true;b=matches[0]}else b=null}
  const state=micState(b),ms=number(now-p.at,0,8000);if(state!==p.a.micBefore&&state!=='unknown'&&p.a.micUiChangeMs===null){p.a.micUiChangeMs=ms;p.a.micAfter=state}const visible=visibleComposerCount();if(p.hadEditor&&visible===0&&p.a.editorLostMs===null)p.a.editorLostMs=ms;if(p.a.editorLostMs!==null&&visible>0&&p.a.editorReturnedMs===null)p.a.editorReturnedMs=ms}pending=pending.filter(p=>p.mic&&p.path===w.location.pathname&&!d.hidden&&now-p.at<8000)}
  if(awaitComposer&&PERF.now()-lastProbe>=250){lastProbe=PERF.now();if(visibleComposerCount()>0){let q=record.routes[record.routes.length-1];if(q)q.composerReadyMs=Math.max(0,time()-q.t);awaitComposer=false;snap('ready')}}
  if(resizePending&&PERF.now()-lastResizeProbe>=250){resizePending=false;lastResizeProbe=PERF.now();snap('resize')}const elapsed=Math.max(0,PERF.now()-costStart);record.ownCost.callbacks++;record.ownCost.totalMs+=elapsed;record.ownCost.maxMs=Math.max(record.ownCost.maxMs,elapsed);frame=w.requestAnimationFrame(frameTick)
 }
 function activate(){if(active||!record||record.done)return;active=true;record.segments++;lastPath=null;lastFrame=null;lastProbe=-250;lastResizeProbe=-250;resizePending=false;localStart=PERF.now();segmentOffset=clock()-record.start;noteRoute('start');assetTrace=createStaticAssetTrace(record.staticAssets);beginObservers();assetCensus();for(const [target,key,fn,opt] of [[d,'click',click,true],[d,'focusin',focus,true],[d,'scroll',scroll,{capture:true,passive:true}],[d,'visibilitychange',visibility],[w,'resize',resize],[w.visualViewport,'resize',resize],[w,'popstate',navigation],[w.navigation,'currententrychange',navigation],[w,'pagehide',pagehide]])bind(target,key,fn,opt);timer=w.setTimeout(()=>stop('completed'),Math.max(0,DURATION-(clock()-record.start)));frame=w.requestAnimationFrame(frameTick);save();notify('running')}
 function start(){if(active)return false;record=fresh();activate();return true}
 function stop(reason='cancelled'){if(!record||record.done)return;if(active)snap('end');detach();record.end=time();record.reason=Reasons.includes(reason)?reason:'cancelled';record.done=true;save();notify('ready')}
 function resume(){if(active)return;record=read();if(!record)return;if(record.done){notify('ready');return}if(clock()-record.start>=DURATION){snap('end');record.done=true;record.end=DURATION;record.reason='expired-after-navigation';save();notify('ready');return}activate()}
 function report(){if(!record?.done)return null;const a=record.intervals.slice().sort((x,y)=>x-y),pct=p=>a.length?number(a[Math.min(a.length-1,Math.floor((a.length-1)*p))]):null;return{schema:record.schema,durationMs:record.end,stopReason:record.reason,segments:record.segments,routes:record.routes,actions:record.actions,snapshots:record.snapshots,events:record.events,timeline1s:record.bins.map((x,i)=>[i,...Object.values(x)]),timelineColumns:['second',...Object.keys(binTemplate())],worstFrameGaps:record.gaps,diagnosticCallbackCost:{callbacks:record.ownCost.callbacks,totalMs:number(record.ownCost.totalMs),maxMs:number(record.ownCost.maxMs)},frames:{samples:a.length,p50Ms:pct(.5),p95Ms:pct(.95),maxMs:pct(1),over33Ms:a.filter(x=>x>33).length,over50Ms:a.filter(x=>x>50).length,capReached:a.length>=6000},network:record.support.resource?record.network:null,staticAssets:{prefix:'https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/',...record.staticAssets,initialColumns:['id','segment','sourceFlags:1=retainedTiming,2=DOM'],loadColumns:['id','segment','startMs','endMs','observedStartRoute','observedEndRoute','transferBytes','encodedBytes','initiator'],censusColumns:['segment','retainedTimingAvailable','DOMAvailable']},longTasks:record.support.longtask?record.longTasks:null,layoutShift:record.support['layout-shift']?record.layoutShift:null,eventTiming:record.support.event?record.eventTiming:null,apiSupport:record.support,sameTabStorage:record.storage,limits:['45-second bounded sampling; full-navigation gaps can be unobserved.','Next-frame timing is a paint opportunity, not completion; visible route-specific composer presence does not verify new chat content. Frame and network end bins attribute completion, not causality. Native permission prompts can interrupt rendering.','Mic UI state only; no audio, message text, conversation IDs, URLs, keystrokes or account data.','Zero or unavailable resource transfer sizes are counted as unknown; no physical CPU, GPU, power or RAM measurement.','Static asset trace: exact public hashed JS/CSS identifiers only; capped, retained buffer may be incomplete. Resource timing completion and observed route correlation do not identify JS execution or dependency causality.']}}
 return {start,stop,resume,state:()=>record?(record.done?'ready':'running'):'idle',report};
}

const d=document,kind=()=>/^\/dots(?:\/|$)/.test(location.pathname)?1:/^\/(?:$|(?:c|uc)\/[^/]+\/?$)/.test(location.pathname)?2:0;
// Orion: one controller per document, including when the initial route is unsupported.
// Match the known surviving Unified content sandbox. Only a native restore menu is granted.
const controllerKey=Symbol.for('crystal.companion.light.lifecycle.v10');
if(globalThis[controllerKey]||d.getElementById('crystal-light'))return;
globalThis[controllerKey]=true;
function initializeWidget(){
if(!d.body||d.getElementById('crystal-light'))return;
const h=d.createElement('div');h.id='crystal-light';
h.style.cssText='position:fixed;top:40vh;top:clamp(8px,40dvh,calc(100dvh - 52px));right:max(8px,env(safe-area-inset-right));z-index:2147483646';
const baseTop=h.style.top,s=h.attachShadow({mode:'open'});s.innerHTML=`<style>*{box-sizing:border-box}button,a{font:14px system-ui;color:#e5eceb;background:#22343a;border:1px solid #6b8b8f;border-radius:9px;padding:8px;min-height:44px;cursor:pointer;touch-action:manipulation}button:focus-visible,a:focus-visible{outline:2px solid #c7efeb}#toggle{width:44px;font-size:19px}nav{position:absolute;right:0;bottom:49px;width:min(202px,90vw);overflow:auto;padding:6px;background:#17252b;border:1px solid #6b8b8f;border-radius:11px;color:#e5eceb}nav>*{display:block;width:100%;margin:3px 0;text-align:left;text-decoration:none}p{font:12px system-ui}</style><button id="toggle" aria-label="Crystal Companion Light" aria-expanded="false">◆</button>`;
const t=s.getElementById('toggle'),one=(r,q)=>{const a=r?.querySelectorAll(q);return a?.length===1?a[0]:null};
function footer(){if(kind()===1){const m=one(d,'main.thread-pane');return one(one(m,'.messaging-root.messaging-embedded'),'.message-list')?one(m,'.conversation-footer'):null}return kind()===2?one(d,'form[data-mobile-composer]'):null}
let m;
const render=createRenderMode(d,window),staticStatus=createDotStaticStatus(d);
let staticWanted=true;
const diagnostic=createLightDiagnostic(window,d,updateDiagnostic);
function updateDiagnostic(state=diagnostic.state()){
 t.textContent=state==='running'?'●':state==='ready'?'✓':'◆';
 t.setAttribute('aria-label',state==='running'?'Crystal Light diagnostic running':state==='ready'?'Crystal Light diagnostic ready; open to copy':'Crystal Companion Light');
 const a=m?.querySelector?.('#diag'),b=m?.querySelector?.('#diagAgain');
 if(a)a.textContent=state==='running'?'Finish diagnostic early':state==='ready'?'Copy diagnostic report':'Start 45-second diagnostic';
 if(b)b.hidden=state!=='ready';
}
function modeText(){return kind()===1?(staticStatus.enabled()?'Restore status animations':'Static status animations'):(render.count()?'Restore native rendering':'Defer old rendering')}

function close(){if(!m)return;m.remove();m=null;t.setAttribute('aria-expanded','false');t.setAttribute('aria-controls','');h.style.top=baseTop;d.removeEventListener('pointerdown',outside,true);d.removeEventListener('keydown',key);window.removeEventListener('resize',close);window.visualViewport?.removeEventListener('resize',close)}
function key(e){if(e.key==='Escape'){close();t.focus()}}
function outside(e){if(!e.composedPath().includes(h))close()}
t.addEventListener('click',e=>{if(!e.isTrusted)return;if(m){close();return}if(!kind())return;
 const f=footer(),top=t.getBoundingClientRect().top,limit=f?.getBoundingClientRect().top??innerHeight,safe=Math.min(top,limit-52);
 if(safe<64)return;if(safe<top)h.style.top=safe+'px';
 m=d.createElement('nav');m.id='menu';m.setAttribute?.('aria-label','Crystal Light');m.style.maxHeight=(safe-8)+'px';m.innerHTML='<a href="https://chatgpt.com/dots">Open Dot</a><button id="focus">Focus composer</button><button id="perf">Rendering experiment</button><button id="diag">Start 45-second diagnostic</button><button id="diagAgain" hidden>New 45-second diagnostic</button><p role="status"></p>';
 m.querySelector('#perf').textContent=modeText();updateDiagnostic();m.querySelector('p').textContent=kind()===1?'Dot status animations are static by default. Restore for this page; ordinary chat is unchanged.':'Only expensive, mounted offscreen replies; native history remains.';
 m.addEventListener('click',ev=>{if(!ev.isTrusted){ev.preventDefault();return}if(ev.target.id==='diagAgain'||ev.target.id==='diag'){
  if(ev.target.id==='diagAgain'||diagnostic.state()==='idle'){diagnostic.start();close();return}
  if(diagnostic.state()==='running'){diagnostic.stop('cancelled');return}
  const report=diagnostic.report();if(!report)return;const value=JSON.stringify(report);
  const fallback=()=>{if(!m)return;let x=m.querySelector('#diagnostic-report');if(!x){x=d.createElement('textarea');x.id='diagnostic-report';x.readOnly=true;x.rows=5;x.setAttribute('aria-label','Diagnostic report; select and copy');x.style.cssText='width:100%;font:12px monospace';m.append(x)}x.value=value;m.querySelector('p').textContent='Select and copy the report below.'};
  try{const p=window.navigator?.clipboard?.writeText(value);if(!p){fallback();return}Promise.resolve(p).then(()=>{if(m)m.querySelector('p').textContent='Report copied. Paste it into Dot.'},fallback)}catch{fallback()}return
 }if(ev.target.id==='perf'){if(kind()===1){if(staticStatus.enabled()){staticWanted=false;staticStatus.stop();m.querySelector('p').textContent='Native Dot animations restored until reload.'}else{staticWanted=true;const ok=staticStatus.start();m.querySelector('p').textContent=ok?'Dot working text and typing dots are static.':'Static style unavailable; unchanged.'}}else{if(render.count())render.stop();else render.start();m.querySelector('p').textContent=render.reason()}m.querySelector('#perf').textContent=modeText();return}if(ev.target.id!=='focus')return;const x=one(footer(),kind()===1?'[role="textbox"][contenteditable="true"][data-composer-markdown]':'textarea#mobile-composer-prompt[data-mobile-composer-prompt],[role="textbox"][contenteditable="true"]');if(!x){m.querySelector('p').textContent='Native composer unavailable.';return}close();x.focus({preventScroll:true})});
 s.append(m);t.setAttribute('aria-expanded','true');t.setAttribute('aria-controls','menu');d.addEventListener('pointerdown',outside,true);d.addEventListener('keydown',key);window.addEventListener('resize',close);window.visualViewport?.addEventListener('resize',close);
});
// Only observe direct structural children; no whole-document subtree scan or idle polling.
// A bounded repair budget prevents fighting a host application that repeatedly removes us.
let path=null,repairs=0,mounted=false,resumed=false,suspended=false,observer=null,targets=[],routeTimer=0;
const bindTargets=()=>{
 const main=d.querySelector('main');
 const next=[...new Set([d,d.documentElement,d.body,main?.parentElement,main].filter(Boolean))];
 if(next.length===targets.length&&next.every((x,i)=>x===targets[i]))return;
 observer?.disconnect();targets=next;
 if(typeof MutationObserver!=='function')return;
 observer ||= new MutationObserver(()=>{
  if(suspended||!d.defaultView?.location)return;
  const changed=path!==location.pathname;
  if(changed||(kind()&&!h.isConnected)||targets.some(x=>x!==d&&!x.isConnected))reconcile(false);
  else if(!targets.some(x=>x.tagName==='MAIN')&&d.querySelector('main'))bindTargets();
 });
 for(const node of targets)observer.observe(node,{childList:true});
};
function reconcile(restored){
 if(suspended||!d.defaultView?.location)return;
 const next=location.pathname,changed=path!==next;
 if(changed||restored){repairs=0;if(changed){close();if(render.count())render.stop();}path=next;}
 if(!d.body){bindTargets();return;}
 const mode=kind(),other=d.getElementById('crystal-light');
 if(!mode||(other&&other!==h)){
  close();if(h.isConnected)h.remove();mounted=false;
  if(staticStatus.enabled())staticStatus.stop();
  bindTargets();return;
 }
 if(!h.isConnected){
  if(mounted&&!changed&&!restored){if(repairs>=3)return;repairs++;}
  close();d.body.append(h);mounted=true;
 }
 if(mode===1&&staticWanted){if(!staticStatus.enabled())staticStatus.start();}
 else if(staticStatus.enabled())staticStatus.stop();
 if(!resumed){resumed=true;diagnostic.resume();}
 bindTargets();
}
const routeEvent=()=>reconcile(false);
const restoreEvent=()=>{if(!d.hidden){suspended=false;reconcile(true);}};
for(const event of ['popstate','hashchange'])window.addEventListener(event,routeEvent);
window.addEventListener('pageshow',restoreEvent);
d.addEventListener('visibilitychange',restoreEvent);
window.navigation?.addEventListener('currententrychange',routeEvent);
// Older WebKit has no Navigation API. Only actual navigation-like touch/clicks get
// a bounded deferred recheck, plus the direct shell observer for app-driven changes.
d.addEventListener('click',event=>{
 if(!event.isTrusted||event.composedPath().includes(h))return;
 const el=event.target?.closest?.('a[href],button,[role="button"]');
 if(!el)return;
 const a=el.closest('a[href]');
 let same=false;try{same=!!a&&new URL(a.href,location.href).origin===location.origin;}catch{}
 if(!same&&!el.closest('nav,aside,[role="navigation"]'))return;
 clearTimeout(routeTimer);
 routeTimer=setTimeout(()=>{routeTimer=0;reconcile(false);},750);
},true);
window.addEventListener('pagehide',()=>{suspended=true;observer?.disconnect();targets=[];clearTimeout(routeTimer);routeTimer=0;close();if(render.count())render.stop();});
reconcile(true);
// Native menu is a deliberate recovery action, not a background watchdog.
try{if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand('Restore Crystal Light',()=>{if(!d.hidden){suspended=false;reconcile(true);}});}catch{}
}
if(d.body)initializeWidget();
else d.addEventListener('DOMContentLoaded',initializeWidget,{once:true});
})();

