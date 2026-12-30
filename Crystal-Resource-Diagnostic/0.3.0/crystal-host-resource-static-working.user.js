// ==UserScript==
// @name Crystal Host Resource Diagnostic — Static Text experiment
// @namespace crystal.local
// @version 0.3.0
// @description Separate bounded resource sample with optional native Dot working-text experiment.
// @match https://chatgpt.com/*
// @grant none
// @run-at document-idle
// @noframes
// ==/UserScript==
(()=>{
'use strict';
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

const d=document;
if(d.getElementById('crystal-power-diag'))return;
const h=d.createElement('div');h.id='crystal-power-diag';
h.style.cssText='position:fixed;left:max(8px,env(safe-area-inset-left));top:28vh;z-index:2147483645';
const s=h.attachShadow({mode:'open'});
s.innerHTML=`<style>*{box-sizing:border-box}button,textarea{font:13px system-ui;background:#1b3032;color:#e6f0eb;border:1px solid #789792;border-radius:9px;padding:8px;min-height:44px}button{cursor:pointer;touch-action:manipulation}button:focus-visible,textarea:focus-visible{outline:2px solid #d1f5ed}#status{max-width:190px;background:#18292a;color:#e3ede8;font:11px system-ui;margin:4px 0;padding:4px;border-radius:5px}#status:empty{display:none}textarea{display:block;width:min(280px,78vw);height:min(220px,35dvh);resize:none;white-space:pre;overflow:auto}[hidden]{display:none!important}</style><button id="start" type="button">Sample 5s</button><button id="copy" type="button" hidden>Copy report</button><button id="download" type="button" hidden>Download JSON</button><p id="status" role="status"></p><textarea id="report" aria-label="Aggregate diagnostic report; select and copy if desired" readonly hidden></textarea><details id="static-options" hidden><summary style="font:13px system-ui;color:#d7eee5;background:#1b3032;padding:8px;cursor:pointer">Optional experiment</summary><button id="static-toggle" type="button" aria-pressed="false">Static working text · Off</button><p id="static-status" style="font:12px system-ui;color:#d7eee5;background:#1b3032;max-width:240px;padding:6px" role="status">Applies to the next five-second sample only; native animation is restored afterward.</p></details>`;
const $=id=>s.getElementById(id),b=$('start'),status=$('status'),report=$('report'),copy=$('copy'),download=$('download'),staticOptions=$('static-options'),staticToggle=$('static-toggle'),staticStatus=$('static-status');
const DURATION=5000,LIMIT=2048,RESOURCE_CAP=1000;let active=null,staticArmed=false;
const staticRoute=()=>location.origin==='https://chatgpt.com'&&/^\/dots\/[^/]+\/?$/.test(location.pathname);
function armLabel(){staticToggle.setAttribute('aria-pressed',String(staticArmed));staticToggle.textContent=staticArmed?'Static working text · On for next sample':'Static working text · Off';}
const round=n=>Number.isFinite(n)?Math.round(n*10)/10:null;
function navigation(){
 try{const n=performance.getEntriesByType('navigation')[0];if(!n)return null;const val=x=>Number.isFinite(x)&&x>0?round(x):null;
 return {responseEndMs:val(n.responseEnd),domInteractiveMs:val(n.domInteractive),domContentLoadedEndMs:val(n.domContentLoadedEventEnd),loadEndMs:val(n.loadEventEnd)};
 }catch{return null}
}
// Aggregate fixed categories only. Never access resource name, URL, serverTiming,
// headers, response body, initiator stack, or any private page content.
const RESOURCE_GROUPS=Object.freeze(['Script','Image','Fetch','XHR','CSS','Link','Audio / video / track','Frame','Beacon','Other']);
const byType=Object.freeze({script:0,img:1,image:1,fetch:2,xmlhttprequest:3,css:4,link:5,audio:6,video:6,track:6,iframe:7,frame:7,beacon:8});
const validBytes=n=>Number.isSafeInteger(n)&&n>=0;
function metric(){return {entries:0,positiveTransfer:0,zeroTransferWithBody:0,unknownTransfer:0,knownTransferBytes:0,reportedEncodedBytes:0,reportedDecodedBytes:0,durationReported:0,maxDurationMs:null,overflow:false}}
function addBytes(row,key,n){if(!validBytes(n)||n===0)return;const v=row[key]+n;if(Number.isSafeInteger(v))row[key]=v;else{row[key]=Number.MAX_SAFE_INTEGER;row.overflow=true}}
function accrue(row,t,b,d,duration){
 row.entries++;const body=(validBytes(b)&&b>0)||(validBytes(d)&&d>0);
 if(validBytes(t)&&t>0)row.positiveTransfer++;
 else if(t===0&&body)row.zeroTransferWithBody++;
 else row.unknownTransfer++;
 addBytes(row,'knownTransferBytes',t);addBytes(row,'reportedEncodedBytes',b);addBytes(row,'reportedDecodedBytes',d);
 if(Number.isFinite(duration)&&duration>=0){row.durationReported++;row.maxDurationMs=round(Math.max(row.maxDurationMs??0,duration))}
}
function census(start,stop){
 try{
  const entries=performance.getEntriesByType('resource');
  if(!Array.isArray(entries))return {available:false,reason:'Resource Timing unavailable.'};
  const recent=entries.slice(-RESOURCE_CAP),rows=RESOURCE_GROUPS.map(initiator=>({initiator,...metric()})),windowRows=RESOURCE_GROUPS.map(initiator=>({initiator,...metric()})),totals=metric(),windowTotals=metric();
  let completionTimeUnknown=0;
  for(const e of recent){
   const type=e?.initiatorType,i=typeof type==='string'&&Object.hasOwn(byType,type)?byType[type]:RESOURCE_GROUPS.length-1;
   const t=e?.transferSize,b=e?.encodedBodySize,d=e?.decodedBodySize,duration=e?.duration,completion=e?.responseEnd;
   accrue(rows[i],t,b,d,duration);accrue(totals,t,b,d,duration);
   if(!Number.isFinite(completion)||completion<=0)completionTimeUnknown++;
   else if(completion>=start&&completion<=stop){accrue(windowRows[i],t,b,d,duration);accrue(windowTotals,t,b,d,duration)}
  }
  return {available:true,retainedEntries:entries.length,inspectedEntries:recent.length,sampleCap:RESOURCE_CAP,omittedByCap:Math.max(0,entries.length-RESOURCE_CAP),rows:rows.filter(r=>r.entries),totals,completedInWindow:{rows:windowRows.filter(r=>r.entries),totals:windowTotals,completionTimeUnknown},coverage:'Latest retained browser Resource Timing entries only. Earlier or overflowed entries may be absent; positive reported bytes cover only known retained entries, not total traffic or a strict wire-byte lower bound. Initiator labels do not prove actual resource type.',transferNote:'Positive transfer sizes use browser-reported response bytes and header estimates; zero with body may be cache or other reporting. Encoded/decoded body sizes are not memory use. Zero without visible body and unavailable values are unknown, not zero-cost.',windowNote:'Completed in the sample window among retained inspected entries; earlier-started requests may complete here; unfinished/evicted entries are absent. Duration max is per entry, not aggregate CPU or wall time.'}
 }catch{return {available:false,reason:'Resource Timing unavailable in this browser.'}}
}
function elements(){try{return d.getElementsByTagName('*').length}catch{return null}}
function percent(a,p){return a.length?round(a[Math.max(0,Math.ceil(a.length*p)-1)]):null}
function frameStats(run,stop){const a=run.gaps.slice().sort((x,y)=>x-y);return {samples:a.length,p50:percent(a,.5),p95:percent(a,.95),max:a.length?round(a[a.length-1]):null,truncated:run.truncated,startToFirstMs:run.first===null?null:round(run.first-run.start),lastToEndMs:run.last===null?null:round(stop-run.last)}}
function addLong(run,entries){if(active!==run)return;for(const e of entries){if(run.tasks.length>=LIMIT){run.taskTruncated=true;break}if(Number.isFinite(e.startTime)&&Number.isFinite(e.duration)&&e.duration>=50&&e.startTime>=run.start&&e.startTime<run.deadline)run.tasks.push([e.startTime,e.duration])}}
function scroll(){if(active)active.scrolls++}
function hidden(){if(d.hidden)end('invalid-backgrounded')}
function pagehide(){end('invalid-unloaded')}
function routeChanged(){if(active&&location.href!==active.route)end('invalid-route-changed')}
function restoreStatic(a,invalid=false){
 const controller=a.staticControl;if(!controller)return;
 try{if(invalid||!controller.enabled()){a.staticResult.sustained=false;if(!invalid)a.staticResult.reason='working status changed during sample';}}
 catch{a.staticResult.sustained=false;a.staticResult.reason='working status could not be reverified'}
 finally{try{a.staticResult.restoration=controller.stop()}catch{a.staticResult.restoration={stylesheetRemoved:false,markerRemoved:false,restored:null}}a.staticControl=null}
}
function end(reason,now){
 const a=active;if(!a)return;
 try{if(!reason.startsWith('invalid')&&location.href!==a.route)reason='invalid-route-changed';if(!Number.isFinite(now))now=performance.now()}catch{reason='invalid-timing';now=a.start}
 finally{restoreStatic(a,reason.startsWith('invalid'))}
 // Owned style and marker are removed before observer cleanup, census or serialization.
 cancelAnimationFrame(a.frame);clearTimeout(a.timer);
 if(a.observer){try{addLong(a,a.observer.takeRecords())}catch{}try{a.observer.disconnect()}catch{}}
 active=null;d.removeEventListener('visibilitychange',hidden);d.removeEventListener('scroll',scroll,true);window.removeEventListener('pagehide',pagehide);window.removeEventListener('popstate',routeChanged);window.removeEventListener('hashchange',routeChanged);
 b.textContent='Sample 5s';b.setAttribute('aria-pressed','false');
 const invalid=reason.startsWith('invalid'),stop=Math.max(a.start,Math.min(now,a.deadline)),ms=round(stop-a.start);
 let longTasks={available:false,count:null,totalMs:null,maxMs:null,reason:a.longReason};
 if(a.observer){const list=a.tasks.filter(([start,duration])=>start+duration<=stop).map(x=>x[1]);longTasks={available:true,count:list.length,totalMs:round(list.reduce((sum,x)=>sum+x,0)),maxMs:list.length?round(Math.max(...list)):null,truncated:a.taskTruncated,boundary:'fully contained tasks only'}}
 const result={schema:'crystal-host-resource-static-working.v3',status:reason,sampleMs:invalid?null:ms,deadlineOverrunMs:reason==='complete'?round(Math.max(0,now-a.deadline)):null,navigation:invalid?null:a.nav,domElements:invalid?null:{before:a.before,after:elements(),scope:'document light DOM only'},scrollEvents:invalid?null:a.scrolls,frameGapsMs:invalid?null:frameStats(a,stop),longTasks:invalid?null:longTasks,resourceTiming:invalid?null:census(a.start,stop),staticWorkingText:a.staticResult,energy:'unavailable',cpu:'unavailable',memory:'unavailable',notes:'Frame callback gaps and DOM counts are proxies, not energy, CPU, RAM or actual screen presentation. Navigation timing is document navigation, not SPA route readiness.'};
 report.value=JSON.stringify(result,null,2);report.hidden=false;copy.hidden=false;download.hidden=false;staticOptions.hidden=!staticRoute();armLabel();if(a.staticResult.requested)staticStatus.textContent=a.staticResult.applied?(a.staticResult.sustained?'Applied during sample; ':'Applied but interrupted; ')+(a.staticResult.restoration?.stylesheetRemoved&&a.staticResult.restoration?.markerRemoved?'owned changes removed.':'restoration not verified.'):('Refused: '+a.staticResult.reason+'. No static mode applied.');
 status.textContent=invalid?'Sample invalid: background, navigation or unload. Retry.':reason==='stopped-early'?'Stopped early; not a matched five-second sample.':'Complete. Copy report or Download JSON once.';
}
function start(){
 if(d.hidden){status.textContent='Open the page in foreground first.';return}
 report.hidden=true;copy.hidden=true;download.hidden=true;staticOptions.hidden=true;report.value='';const requested=staticArmed;staticArmed=false;armLabel();let staticControl=null;const staticResult={requested,applied:false,sustained:false,reason:requested?'not verified':'not armed',restoration:null};
 try{
 const before=elements(),nav=navigation();
 if(requested){staticControl=createDotStaticWorking(d,window);const applied=staticControl.start(),diagnostic=staticControl.diagnostic();staticResult.applied=applied;staticResult.sustained=applied;staticResult.reason=diagnostic.reason;if(!applied){staticResult.restoration=diagnostic.rollback??null;staticControl=null}}
 const start=performance.now(),a={start,deadline:start+DURATION,route:location.href,before,nav,gaps:[],tasks:[],first:null,last:null,truncated:false,taskTruncated:false,scrolls:0,observer:null,longReason:'unsupported',staticControl,staticResult};active=a;
 let observer;try{if(typeof PerformanceObserver==='function'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')){observer=new PerformanceObserver(list=>addLong(a,list.getEntries()));observer.observe({type:'longtask',buffered:false});a.observer=observer}}catch{try{observer?.disconnect()}catch{}a.longReason='observer unavailable'}
 b.textContent='Stop';b.setAttribute('aria-pressed','true');status.textContent='Scroll normally for five seconds.';
 d.addEventListener('visibilitychange',hidden);d.addEventListener('scroll',scroll,{capture:true,passive:true});window.addEventListener('pagehide',pagehide);window.addEventListener('popstate',routeChanged);window.addEventListener('hashchange',routeChanged);
 function frame(t){if(active!==a)return;if(d.hidden){end('invalid-backgrounded');return}if(location.href!==a.route){end('invalid-route-changed');return}if(a.staticControl){try{if(!a.staticControl.enabled())restoreStatic(a)}catch{restoreStatic(a)}}let now;try{now=performance.now()}catch{end('invalid-timing',a.start);return}if(now>=a.deadline){end('complete',now);return}
 if(Number.isFinite(t)&&t>=a.start&&t<=a.deadline){if(a.first===null)a.first=t;if(a.last!==null&&t>a.last){if(a.gaps.length<LIMIT)a.gaps.push(t-a.last);else a.truncated=true}a.last=t}
 try{a.frame=requestAnimationFrame(frame)}catch{end('invalid-timing',a.start)}}
 a.frame=requestAnimationFrame(frame);a.timer=setTimeout(()=>{if(active===a)end(d.hidden?'invalid-backgrounded':'complete')},DURATION);
 }catch{if(active)end('invalid-setup');else{try{staticControl?.stop()}catch{}status.textContent='Sample setup failed; native style restored.'}}
}
staticToggle.addEventListener('click',e=>{if(!e.isTrusted||active||!staticRoute())return;staticArmed=!staticArmed;armLabel();staticStatus.textContent=staticArmed?'Armed for the next sample only. Native animation is unchanged until Sample 5s starts.':'Static mode disarmed.'});
b.addEventListener('click',e=>{if(!e.isTrusted)return;if(!active){start();return}try{end(d.hidden?'invalid-backgrounded':performance.now()>=active.deadline?'complete':'stopped-early')}catch{end('invalid-timing')}});
copy.addEventListener('click',async e=>{if(!e.isTrusted||active||!report.value)return;const text=report.value;
 try{if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');await navigator.clipboard.writeText(text);if(report.value===text&&!active)status.textContent='Aggregate report copied.'}
 catch{if(report.value===text&&!active){report.focus();report.select();status.textContent='Clipboard unavailable. Report selected for manual copy, or use Download JSON.'}}
});
download.addEventListener('click',e=>{if(!e.isTrusted||active||!report.value)return;let u=null,a=null;
 try{u=URL.createObjectURL(new Blob([report.value],{type:'application/json'}));a=d.createElement('a');a.href=u;a.download='crystal-host-resource-diagnostic.json';(d.body||d.documentElement).append(a);a.click();status.textContent='Download requested. Confirm the JSON file was saved.'}
 catch{status.textContent='Download unavailable. Use Copy report.'}
 finally{a?.remove();if(u)setTimeout(()=>URL.revokeObjectURL(u),1000)}
});
d.documentElement.append(h);
})();

