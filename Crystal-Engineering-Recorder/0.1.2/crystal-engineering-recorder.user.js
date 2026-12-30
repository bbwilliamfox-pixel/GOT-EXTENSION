// ==UserScript==
// @name         Crystal Engineering Recorder
// @namespace    crystal.engineering.recorder
// @version      0.1.2
// @description  Explicit local-only bounded performance testing on two approved hosts. No automatic upload.
// @match        https://chatgpt.com/*
// @match        https://www.tiktok.com/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==
(function(){
"use strict";
const KEY="crystal.engineering.recorder.v1";
const SCHEMA="crystal.engineering-recorder.v1";
const CAP=Object.freeze({sessionMs:30*60*1000,rows:32,bytes:32768,resources:500,minIntervalMs:120000,sampleMs:3000,frames:240,tasks:100,eventEntries:64});
const STAGES=["A-baseline","B-candidate","A-rollback"],CACHE=["unknown","cold","warm"];
const HOSTS=["https://chatgpt.com","https://www.tiktok.com"];
const tags=["script","link","css","img","video","audio","fetch","xmlhttprequest","other"];
const q=(x,min=0,max=1e9,step=1)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max?Math.max(min,Math.min(max,Math.round(x/step)*step)):null;
const size=s=>encodeURIComponent(s).replace(/%[0-9A-F]{2}/g,"x").length;
const own=(o,k)=>{const d=o&&Object.getOwnPropertyDescriptor(o,k);return d&&Object.prototype.hasOwnProperty.call(d,"value")?d.value:undefined};
function scope(origin,path){
 if(origin==="https://chatgpt.com"){
   if(path==="/")return {host:"chatgpt",route:"home"};
   if(path==="/dots"||path==="/dots/")return {host:"chatgpt",route:"dot"};
   if(/^\/c\/[a-zA-Z0-9-]{1,100}\/?$/.test(path))return {host:"chatgpt",route:"conversation"};
 }
 if(origin==="https://www.tiktok.com"){
   if(/^\/(?:foryou\/?)?$/.test(path))return {host:"tiktok",route:"for-you"};
   if(/^\/explore\/?$/.test(path))return {host:"tiktok",route:"discovery"};
   if(/^\/following\/?$/.test(path))return {host:"tiktok",route:"following"};
 }
 return null;
}
function nav(p){
 try{const e=p.getEntriesByType("navigation")[0];if(!e)return null;const number=(v)=>q(v,0,600000,10),positive=v=>v>0?number(v):null;
 return {kind:["navigate","reload","back_forward","prerender"].includes(e.type)?e.type:"unknown",ttfbMs:positive(e.responseStart-e.startTime),responseEndMs:positive(e.responseEnd),dclMs:positive(e.domContentLoadedEventEnd),loadEndMs:positive(e.loadEventEnd)};
 }catch{return null}
}
// Transfer from existing Resource Check and Startup Role Report: only timing/size/count and fixed categories.
// Do not inspect resource name, URL, serverTiming, element src/href, or match script identifiers.
function resource(p){
 function metric(){return {entries:0,positiveTransfer:0,zeroTransferWithBody:0,unknownTransfer:0,knownTransferKiB:0,reportedEncodedKiB:0,reportedDecodedKiB:0}}
 try{let all=p.getEntriesByType("resource");if(!Array.isArray(all))return null;const recent=all.slice(-CAP.resources),tot=metric(),groups=Object.fromEntries(tags.map(k=>[k,metric()]));
  function add(m,e){m.entries++;const t=q(e.transferSize,0,1e10),b=q(e.encodedBodySize,0,1e10),d=q(e.decodedBodySize,0,1e10);
    if(t>0)m.positiveTransfer++;else if(t===0&&(b>0||d>0))m.zeroTransferWithBody++;else m.unknownTransfer++;
    if(t>0)m.knownTransferKiB+=t/1024;if(b>0)m.reportedEncodedKiB+=b/1024;if(d>0)m.reportedDecodedKiB+=d/1024;}
  for(let e of recent){let t=tags.includes(e.initiatorType)?e.initiatorType:"other";add(tot,e);add(groups[t],e)}
  const round=m=>({...m,knownTransferKiB:m.positiveTransfer?Math.round(m.knownTransferKiB):null,reportedEncodedKiB:m.reportedEncodedKiB>0?Math.round(m.reportedEncodedKiB):null,reportedDecodedKiB:m.reportedDecodedKiB>0?Math.round(m.reportedDecodedKiB):null});
  return {retained:q(all.length,0,10000000),inspected:recent.length,omitted:Math.max(0,all.length-recent.length),totals:round(tot),groups:Object.keys(groups).filter(k=>groups[k].entries).map(k=>({type:k,...round(groups[k])}))};
 }catch{return null}
}
// Read only geometry of viewport/body and at most 4 already present video elements. Never native control clicks.
function geometry(w,d,host){
 try{const vv=w.visualViewport,vw=vv?.width||w.innerWidth,vh=vv?.height||w.innerHeight,vo=vv?.offsetTop||0;
 const out={layoutWidthPx:q(w.innerWidth,0,10000,10),layoutHeightPx:q(w.innerHeight,0,10000,10),visualWidthPx:q(vw,0,10000,10),visualHeightPx:q(vh,0,10000,10),visualOffsetTopPx:q(vo,0,10000,5),visualScale:q(vv?.scale,0,10,.05),outerScrollRangePx:null,videoCount:null,visibleVideoCount:null,dominantVideoOverflowPx:null};
 const s=d.scrollingElement;if(s)out.outerScrollRangePx=q(Math.max(0,s.scrollHeight-s.clientHeight),0,10000000,10);
 if(host==="tiktok"){let es=d.getElementsByTagName("video");out.videoCount=q(es.length,0,1000);let count=0,bestArea=0,best=null;for(let i=0;i<Math.min(4,es.length);i++){let r=es[i].getBoundingClientRect();let area=Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,vo+vh)-Math.max(r.top,vo));if(area>0)count++;if(area>bestArea){bestArea=area;best=q(Math.max(0,vo-r.top,r.bottom-(vo+vh)),0,10000,10)}}out.visibleVideoCount=count;out.dominantVideoOverflowPx=best;}
 return out;
 }catch{return null}
}
function summary(rows){
 const out={};for(let row of rows){const key=row.host+"/"+row.route+"/"+row.stage+"/"+row.cache+"/"+row.kind;const a=out[key]??={rows:0,navTTFB:[],navDCL:[],transferKiB:[],frameP95:[],interactionP95:[],longTaskMs:[]};a.rows++;
 function push(k,v){if(typeof v==="number"&&Number.isFinite(v))a[k].push(v)}
 push("navTTFB",row.navigation?.ttfbMs);push("navDCL",row.navigation?.dclMs);push("transferKiB",row.resources?.totals?.knownTransferKiB);push("frameP95",row.responsiveness?.frameP95Ms);push("interactionP95",row.responsiveness?.interactionP95Ms);push("longTaskMs",row.responsiveness?.longTaskTotalMs);}
 const percentile=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(a.length*p)-1)]:null;
 return Object.entries(out).map(([group,a])=>({group,rows:a.rows,...Object.fromEntries(Object.keys(a).filter(k=>k!=="rows").map(k=>[k,{n:a[k].length,median:percentile(a[k],.5),p95:percentile(a[k],.95)}]))}));
}
function createCore({get,set,now=()=>Date.now(),origin=()=>null,pathname=()=>null,visible=()=>false}){
 const available=typeof get==="function"&&typeof set==="function";
 const empty=()=>({schema:SCHEMA,enabled:false,paused:false,expiresAt:0,stage:"A-baseline",cache:"unknown",rows:[],seq:0,limit:false,lastSampleAt:0});
 // Persisted content is written only by this script's isolated manager. Reject unexpected storage shapes.
 function read(){if(!available)return empty();try{let v=get(KEY,null);if(!v||v.schema!==SCHEMA||!Array.isArray(v.rows)||v.rows.length>CAP.rows||!STAGES.includes(v.stage)||!CACHE.includes(v.cache)||!Number.isFinite(v.expiresAt)||!Number.isInteger(v.seq)||size(JSON.stringify(v))>CAP.bytes)return empty();
  const rows=v.rows.map((r,i)=>{const host=own(r,"host"),route=own(r,"route"),kind=own(r,"kind"),stage=own(r,"stage"),cache=own(r,"cache");
   if(!["chatgpt","tiktok"].includes(host)||!({"chatgpt":["home","conversation","dot"],"tiktok":["for-you","discovery","following"]}[host]).includes(route)||!["navigation","responsiveness"].includes(kind)||!STAGES.includes(stage)||!CACHE.includes(cache))return null;
   return projectRow({index:i+1,host,route,kind,stage,cache},r);
  }).filter(Boolean);
  return {schema:SCHEMA,enabled:v.enabled===true,paused:v.paused===true,expiresAt:v.expiresAt,stage:v.stage,cache:v.cache,rows,seq:rows.length,limit:v.limit===true,lastSampleAt:q(v.lastSampleAt,0,1e15)||0};
 }catch{return empty()}}
 function write(v){if(!available||size(JSON.stringify(v))>CAP.bytes)return false;try{set(KEY,v);return true}catch{return false}}
 function active(){let s=read();if(s.enabled&&now()>=s.expiresAt){s.enabled=false;s.paused=false;write(s)}return s}
 function canMeasure(){let s=active();return !!(s.enabled&&!s.paused&&!s.limit&&visible()&&scope(origin(),pathname()))}
 function begin(e,confirmed){if(e?.isTrusted!==true||confirmed!==true||!available||!visible()||!scope(origin(),pathname()))return false;let s=active();if(s.enabled)return false;return write({...empty(),enabled:true,expiresAt:now()+CAP.sessionMs})}
 function pause(e){if(e?.isTrusted!==true)return false;let s=active();if(!s.enabled)return false;s.paused=true;return write(s)}
 function resume(e){if(e?.isTrusted!==true||!visible()||!scope(origin(),pathname()))return false;let s=active();if(!s.enabled||s.limit)return false;s.paused=false;return write(s)}
 function stop(e){if(e?.isTrusted!==true)return false;let s=read();s.enabled=false;s.paused=false;return write(s)}
 function clear(e,confirmed){if(e?.isTrusted!==true||confirmed!==true)return false;return write(empty())}
 function labels(e,stage,cache){if(e?.isTrusted!==true||!STAGES.includes(stage)||!CACHE.includes(cache))return false;let s=active();if(!s.enabled)return false;s.stage=stage;s.cache=cache;return write(s)}
 function markSample(){if(!canMeasure())return false;let s=active();if(s.lastSampleAt&&now()-s.lastSampleAt<CAP.minIntervalMs)return false;s.lastSampleAt=now();return write(s)}
 function append(kind,raw){
   if(!canMeasure()||!["navigation","responsiveness"].includes(kind))return false;let s=active(),h=scope(origin(),pathname());if(!h)return false;
   // Only allow previously projected metric shapes from our internal collectors, never raw DOM/entry objects.
   const row=projectRow({index:s.seq+1,...h,kind,stage:s.stage,cache:s.cache},raw);
   let next={...s,seq:s.seq+1,rows:[...s.rows,row]};if(next.rows.length>CAP.rows||size(JSON.stringify(next))+4096>CAP.bytes){s.limit=true;s.enabled=false;write(s);return false}
   if(next.rows.length>=CAP.rows){next.limit=true;next.enabled=false}return write(next);
 }
 function projectRow(header,raw){
 const kind=header.kind,row={...header,navigation:null,resources:null,geometry:null,responsiveness:null};
   const nv=own(raw,"navigation");if(nv&&typeof nv==="object")row.navigation={kind:["navigate","reload","back_forward","prerender","unknown"].includes(own(nv,"kind"))?own(nv,"kind"):"unknown",...Object.fromEntries(["ttfbMs","responseEndMs","dclMs","loadEndMs"].map(k=>[k,q(own(nv,k),0,600000,10)]))};
   const res=own(raw,"resources");if(res&&typeof res==="object"){const keys=["entries","positiveTransfer","zeroTransferWithBody","unknownTransfer","knownTransferKiB","reportedEncodedKiB","reportedDecodedKiB"],pr=m=>Object.fromEntries(keys.map(k=>[k,q(own(m,k),0,1e12)])),gs=own(res,"groups"),groups=[];if(Array.isArray(gs))for(let i=0;i<Math.min(gs.length,tags.length);i++){let g=own(gs,String(i)),tag=own(g,"type");if(tags.includes(tag)&&!groups.some(x=>x.type===tag))groups.push({type:tag,...pr(g)})}row.resources={retained:q(own(res,"retained"),0,1e7),inspected:q(own(res,"inspected"),0,CAP.resources),omitted:q(own(res,"omitted"),0,1e7),totals:pr(own(res,"totals")),groups}}
   const gm=own(raw,"geometry");if(gm&&typeof gm==="object")row.geometry=Object.fromEntries(["layoutWidthPx","layoutHeightPx","visualWidthPx","visualHeightPx","visualOffsetTopPx","visualScale","outerScrollRangePx","videoCount","visibleVideoCount","dominantVideoOverflowPx"].map(k=>[k,q(own(gm,k),0,k==="visualScale"?10:1e7,k==="visualScale"?.05:1)]));
   const rp=own(raw,"responsiveness");if(kind==="responsiveness"&&rp&&typeof rp==="object")row.responsiveness=Object.fromEntries(["sampleMs","frameCount","frameP50Ms","frameP95Ms","longTaskCount","longTaskTotalMs","interactionCount","interactionP95Ms"].map(k=>[k,q(own(rp,k),0,1e6)]));
   return row;
 }
 function exportPacket(e){if(e?.isTrusted!==true||!available)return null;const v=active();const packet={schema:SCHEMA,recorderVersion:"0.1.2",limits:{rows:CAP.rows,bytes:CAP.bytes,sampleMs:CAP.sampleMs,resources:CAP.resources},status:v.limit?"cap":v.enabled?"active":"stopped",notes:["Local-only test. Cache label manually selected; not measured cache state.","Resource entries retained/inspected only; zero transfer may be cache or opaque cross-origin timing; known bytes are lower bounds.","P95 event duration is not page-lifetime INP. No CPU, GPU, RAM, energy or network capture claim.","Timing rounded; no precise timestamps or URLs. Rows grouped by manually assigned A/B/A label."],rows:v.rows,summary:summary(v.rows)};packet.summaryOmitted=0;while(size(JSON.stringify(packet))>CAP.bytes&&packet.summary.length){packet.summary.pop();packet.summaryOmitted++}const body=JSON.stringify(packet);return size(body)<=CAP.bytes?body:null}
 return {available,state:active,canMeasure,begin,pause,resume,stop,clear,labels,markSample,append,exportPacket};
}
function percentile(a,p){if(!a.length)return null;let b=a.slice().sort((x,y)=>x-y);return q(b[Math.max(0,Math.ceil(b.length*p)-1)],0,600000,1)}
function createSampler(w,d,core,after=()=>{}){
 let run=null;
 function cancel(){if(!run)return;const a=run;run=null;w.cancelAnimationFrame(a.raf);w.clearTimeout(a.timer);for(let o of a.observers)try{o.disconnect()}catch{}}
 function finish(){let a=run;if(!a)return;const elapsed=w.performance.now()-a.start;const current=scope(w.location.origin,w.location.pathname);if(!core.canMeasure()||!current||current.host!==a.scope.host||current.route!==a.scope.route||w.location.pathname!==a.path){cancel();return}let obs={sampleMs:q(elapsed,0,10000,10),frameCount:a.gaps.length,frameP50Ms:percentile(a.gaps,.5),frameP95Ms:percentile(a.gaps,.95),longTaskCount:a.longSupported?a.long.length:null,longTaskTotalMs:a.longSupported?q(a.long.reduce((x,y)=>x+y,0),0,600000,10):null,interactionCount:a.eventSupported?a.events.size:null,interactionP95Ms:a.eventSupported?percentile([...a.events.values()],.95):null};cancel();core.append("responsiveness",{resources:resource(w.performance),geometry:geometry(w,d,current.host),responsiveness:obs});after()}
 function start(){if(run||!core.markSample())return false;let sc=scope(w.location.origin,w.location.pathname);if(!sc)return false;let a={start:w.performance.now(),scope:sc,path:w.location.pathname,gaps:[],last:null,long:[],events:new Map(),longSupported:false,eventSupported:false,observers:[],raf:0,timer:0};run=a;
 function monitor(type,accept){try{const PO=w.PerformanceObserver;if(typeof PO!=="function"||!PO.supportedEntryTypes?.includes(type))return false;const o=new PO(list=>{if(run!==a)return;for(let e of list.getEntries().slice(0,CAP.eventEntries))accept(e)});o.observe(type==="event"?{type,buffered:false,durationThreshold:16}:{type,buffered:false});a.observers.push(o);return true}catch{return false}}
 a.longSupported=monitor("longtask",e=>{if(a.long.length<CAP.tasks&&e.startTime>=a.start&&e.duration>=50&&Number.isFinite(e.duration))a.long.push(e.duration)});
 a.eventSupported=monitor("event",e=>{if((a.events.size<CAP.eventEntries||a.events.has(e.interactionId))&&e.startTime>=a.start&&e.interactionId>0&&Number.isFinite(e.duration))a.events.set(e.interactionId,Math.max(a.events.get(e.interactionId)||0,e.duration))});
 function frame(t){if(run!==a)return;if(d.hidden||!scope(w.location.origin,w.location.pathname)||w.location.pathname!==a.path){cancel();return}if(a.last!==null&&a.gaps.length<CAP.frames)a.gaps.push(Math.max(0,t-a.last));a.last=t;if(w.performance.now()-a.start>=CAP.sampleMs)finish();else a.raf=w.requestAnimationFrame(frame)}
 a.raf=w.requestAnimationFrame(frame);a.timer=w.setTimeout(finish,CAP.sampleMs+100);return true}
 return {start,cancel,active:()=>!!run};
}
function install(w,d,gm){
 if(w.top!==w||!scope(w.location.origin,w.location.pathname)||!d.documentElement)return false;
 const core=createCore({get:gm?.get,set:gm?.set,origin:()=>w.location.origin,pathname:()=>w.location.pathname,visible:()=>!d.hidden});
 const h=d.createElement("div");h.id="crystal-engineering-recorder";if(d.getElementById(h.id))return false;h.style.cssText="all:initial!important;position:fixed!important;right:max(10px,env(safe-area-inset-right))!important;top:calc(max(8px,env(safe-area-inset-top)) + 68px)!important;z-index:2147483647!important;pointer-events:auto!important";let shadow=h;try{shadow=h.attachShadow({mode:"closed"})}catch{}const panel=d.createElement("div");panel.style.cssText="display:flex;align-items:center;flex-wrap:wrap;gap:4px;font:12px system-ui;color:#d4dedf;background:#1e2b32;border:1px solid #51646b;border-radius:8px;padding:5px;max-width:min(85vw,340px)";
 const button=(label)=>{let b=d.createElement("button");b.type="button";b.textContent=label;b.style.cssText="font:inherit;background:#283940;color:inherit;border:1px solid #6e8084;border-radius:5px;padding:6px";panel.append(b);return b};
 const start=button("Test recorder"),toggle=button("Pause"),sample=button("Sample 3s"),stop=button("Stop"),exportBtn=button("Copy report"),clearBtn=button("Clear data");const status=d.createElement("span");panel.append(status);const stage=d.createElement("select"),cache=d.createElement("select");
 for(let [el,values] of [[stage,STAGES],[cache,CACHE]]){for(let x of values){let o=d.createElement("option");o.value=x;o.textContent=x;el.append(o)}el.style.cssText="font:inherit;color:inherit;background:#25353b";panel.append(el)}
 shadow.append(panel);d.documentElement.append(h);
 let timer=null,lastNav=false;
 const sampler=createSampler(w,d,core,()=>refresh());
 function clearTimer(){if(timer!==null)w.clearTimeout(timer);timer=null}
 function refresh(){const s=core.state(),sc=scope(w.location.origin,w.location.pathname);start.hidden=s.enabled;toggle.hidden=!s.enabled;sample.hidden=!s.enabled;stop.hidden=!s.enabled;stage.hidden=cache.hidden=!s.enabled;stage.value=s.stage;cache.value=s.cache;toggle.textContent=s.paused?"Resume":"Pause";exportBtn.hidden=!s.rows.length;clearBtn.hidden=!s.enabled&&!s.rows.length;start.disabled=!core.available||gm?.pending===true||gm?.failed===true;status.textContent=gm?.pending===true?"Opening local storage…":!core.available||gm?.failed===true?"Recorder: manager storage unavailable":s.enabled?(s.paused?"Paused · local":"Recording locally · "+s.rows.length+"/"+CAP.rows):s.rows.length?"Stopped · "+s.rows.length+" rows":"Off · local only";h.hidden=!sc;if(h.style.setProperty)h.style.setProperty("display",sc?"block":"none","important");else h.style.display=sc?"block":"none";
 if(!s.enabled||s.paused||d.hidden||!sc||gm?.pending||gm?.failed){clearTimer();sampler.cancel();return}if(timer===null)timer=w.setTimeout(()=>{timer=null;if(core.canMeasure())sampler.start();refresh()},Math.min(CAP.minIntervalMs,Math.max(0,s.expiresAt-Date.now())))}
 function navSample(){if(lastNav||!core.canMeasure())return;let sc=scope(w.location.origin,w.location.pathname);if(!sc)return;lastNav=core.append("navigation",{navigation:nav(w.performance),resources:resource(w.performance),geometry:geometry(w,d,sc.host)})}
 start.addEventListener("click",e=>{if(!e.isTrusted)return;if(!core.available||gm?.pending||gm?.failed){refresh();return}if(w.confirm("Start a 30-minute LOCAL engineering test on ChatGPT and TikTok allowed test routes? Up to 32 aggregate rows. Visible 3-second performance samples, no page content, URL, history, credentials, screenshots or automatic uploads. Starting replaces previous recording; export first if needed.")){if(core.begin(e,true)){lastNav=false;navSample();sampler.start();refresh()}}});
 toggle.addEventListener("click",e=>{if(!e.isTrusted)return;const s=core.state();if(s.paused){core.resume(e);navSample()}else{core.pause(e);sampler.cancel()}refresh()});
 sample.addEventListener("click",e=>{if(!e.isTrusted)return;if(!sampler.start())status.textContent="Sample unavailable, wait 2 min or resume";refresh()});
 stop.addEventListener("click",e=>{if(!e.isTrusted)return;core.stop(e);sampler.cancel();refresh()});
 clearBtn.addEventListener("click",e=>{if(!e.isTrusted)return;if(w.confirm("Stop recording and erase this recorder’s local test rows?")){core.clear(e,true);sampler.cancel();fallback.value="";fallback.hidden=true;refresh()}});
 function change(e){if(!e.isTrusted)return;sampler.cancel();core.labels(e,stage.value,cache.value);refresh()}stage.addEventListener("change",change);cache.addEventListener("change",change);
 const fallback=d.createElement("textarea");fallback.readOnly=true;fallback.hidden=true;fallback.setAttribute("aria-label","Select and copy engineering report");fallback.style.cssText="width:min(85vw,320px);height:100px;white-space:pre-wrap;font:11px monospace;color:inherit;background:#111e25";panel.append(fallback);
 exportBtn.addEventListener("click",async e=>{if(!e.isTrusted)return;const body=core.exportPacket(e);if(!body)return;try{await w.navigator.clipboard.writeText(body);fallback.hidden=true;fallback.value="";status.textContent="Copied. Paste report in ChatGPT."}catch{fallback.hidden=false;fallback.value=body;fallback.focus();fallback.select();status.textContent="Select and copy report manually."}});
 d.addEventListener("visibilitychange",()=>{if(d.hidden){sampler.cancel();clearTimer()}else navSample();refresh()});
 w.addEventListener("pagehide",()=>{clearTimer();sampler.cancel()});
 // No always-on URL/history observers, polling, or navigation. Only inspect scope when visible test callback/user action occurs.
 if(typeof gm?.onChange==="function")gm.onChange(()=>{navSample();refresh()});
 w.addEventListener("popstate",()=>{navSample();refresh()});
 if(w.navigation?.addEventListener)w.navigation.addEventListener("currententrychange",()=>{navSample();refresh()});
 navSample();refresh();return true;
}
function asyncStorage(api){
 const a={pending:true,failed:false}, listeners=[];let cache=null,tail=Promise.resolve();
 const notify=()=>listeners.forEach(f=>f());
 a.get=()=>{if(a.pending||a.failed)throw Error("Local test storage unavailable");return cache};
 a.set=(key,value)=>{if(a.pending||a.failed)throw Error("Local test storage unavailable");cache=value;tail=tail.then(()=>{if(!a.failed)return api.setValue(key,value)}).catch(()=>{a.failed=true;cache=null;notify()})};
 a.onChange=f=>listeners.push(f);
 Promise.resolve().then(()=>api.getValue(KEY,null)).then(v=>{cache=v;a.pending=false;notify()},()=>{a.pending=false;a.failed=true;notify()});
 return a;
}
function launch(w,d,gm){
 if(w.top!==w||!HOSTS.includes(w.location.origin))return false;
 let done=false,attempts=0,timer=null;
 function boot(){if(done)return; if(d.documentElement&&scope(w.location.origin,w.location.pathname)){done=install(w,d,gm);if(done&&timer!==null){w.clearTimeout(timer);timer=null}return}
 if(++attempts<7&&timer===null)timer=w.setTimeout(()=>{timer=null;boot()},1000)}
 function onRoute(){if(done)return;if(timer!==null){w.clearTimeout(timer);timer=null}attempts=0;boot()}
 // A bounded startup retry; event-only recovery for supported SPA navigation. No route instrumentation or permanent polling.
 d.addEventListener("DOMContentLoaded",onRoute,{once:true});
 w.addEventListener("popstate",onRoute);
 if(w.navigation?.addEventListener)w.navigation.addEventListener("currententrychange",onRoute);
 boot();return true;
}
if(typeof module!=="undefined"&&module.exports)module.exports={CAP,SCHEMA,scope,nav,resource,geometry,summary,createCore,createSampler,install,launch,asyncStorage};
else if(typeof window!=="undefined"&&typeof document!=="undefined"){const sync=typeof GM_getValue==="function"&&typeof GM_setValue==="function";const modern=typeof GM!=="undefined"&&typeof GM.getValue==="function"&&typeof GM.setValue==="function";launch(window,document,sync?{get:GM_getValue,set:GM_setValue}:modern?asyncStorage(GM):null)}
})();