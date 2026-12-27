// ==UserScript==
// @name         Crystal Resource Census Beta
// @namespace    crystal-resource-census
// @version      0.1.0-beta.1
// @description  On-demand local aggregate of retained resource timing entries. Diagnostic only.
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
(()=>{'use strict';
if(location.protocol!=='https:'||location.hostname!=='chatgpt.com'||window.top!==window.self||!document.body||document.getElementById('crystal-resource-census'))return;
const CAP=1000;
const groups=Object.freeze(['Scripts','Images','Fetch / XHR','CSS / link initiated','Audio / video','Frames','Other']);
const byType=Object.freeze({script:0,img:1,image:1,fetch:2,xmlhttprequest:2,css:3,link:3,audio:4,video:4,iframe:5,frame:5});
const metric=()=>({entries:0,positiveTransfer:0,zeroTransferReportedWithBody:0,unknownTransfer:0,reportedTransferBytes:0,reportedEncodedBytes:0,reportedDecodedBytes:0,positiveBodyEntries:0,unreportedOrEmptyBodyEntries:0,overflow:false});
const valid=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
function add(row,key,n){if(!valid(n)||n===0)return;const next=row[key]+n;if(!Number.isSafeInteger(next)){row[key]=Number.MAX_SAFE_INTEGER;row.overflow=true}else row[key]=next}
function accrue(row,e){
 const t=e?.transferSize,b=e?.encodedBodySize,d=e?.decodedBodySize,body=(valid(b)&&b>0)||(valid(d)&&d>0);
 row.entries++;
 if(valid(t)&&t>0)row.positiveTransfer++;
 else if(t===0&&body)row.zeroTransferReportedWithBody++;
 else row.unknownTransfer++;
 if(body)row.positiveBodyEntries++;else row.unreportedOrEmptyBodyEntries++;
 add(row,'reportedTransferBytes',t);add(row,'reportedEncodedBytes',b);add(row,'reportedDecodedBytes',d);
}
function summarize(entries){
 if(!Array.isArray(entries))return {available:false,reason:'Resource timing entries unavailable.'};
 const recent=entries.slice(-CAP),rows=groups.map(category=>({category,...metric()})),totals=metric();
 for(const e of recent){const type=e?.initiatorType;const i=typeof type==='string'&&Object.hasOwn(byType,type)?byType[type]:6;accrue(rows[i],e);accrue(totals,e)}
 return {available:true,source:'Retained browser Resource Timing entries only',availableEntries:entries.length,sampleLimit:CAP,omittedBySampleLimit:Math.max(0,entries.length-CAP),coverage:'Earlier entries may be absent; missing or opaque sizes are not zero cost. Not a CPU, RAM or complete network measure.',transferNote:'Reported transfer includes browser header estimates; zero with body may be cache or other zero-transfer reporting.',rows,totals};
}
function take(perf=performance){try{return summarize(perf.getEntriesByType('resource'))}catch{return {available:false,reason:'Resource timing unavailable in this browser.'}}}

const host=document.createElement('aside');host.id='crystal-resource-census';host.style.cssText='position:fixed;bottom:8px;left:8px;z-index:2147483000';const root=host.attachShadow({mode:'open'});
const style=document.createElement('style');style.textContent=':host{font:14px system-ui;line-height:1.35;color-scheme:dark}[hidden]{display:none!important}section{background:#18222c;color:#eee;border:1px solid #66788a;border-radius:10px;padding:10px;max-width:min(90vw,420px);box-sizing:border-box}button{font:inherit;background:#263647;color:#fff;border:1px solid #8494a5;border-radius:6px;padding:8px;min-height:40px;margin:3px;cursor:pointer}button:focus-visible{outline:2px solid #b7dcff;outline-offset:2px}pre{max-height:36vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0;user-select:text;font:12px monospace}p{margin:5px 0}';
const open=document.createElement('button'),panel=document.createElement('section'),title=document.createElement('strong'),hint=document.createElement('p'),summary=document.createElement('p'),capture=document.createElement('button'),clear=document.createElement('button'),close=document.createElement('button'),output=document.createElement('pre');
open.type=capture.type=clear.type=close.type='button';open.textContent='Resource Census';open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','census-panel');panel.id='census-panel';panel.hidden=true;title.textContent='Resource Census · beta';hint.textContent='Diagnostic only. Capture reads retained browser resource entries once; missing sizes are unknown. No requests are blocked or sent. These totals cannot measure RAM or overall speed.';capture.textContent='Capture';clear.textContent='Clear';close.textContent='Close';summary.setAttribute('aria-live','polite');output.setAttribute('aria-label','Resource timing aggregate');panel.append(title,hint,capture,clear,close,summary,output);root.append(style,open,panel);document.body.append(host);
function reset(){output.textContent='';summary.textContent=''}
open.addEventListener('click',e=>{if(!e.isTrusted)return;panel.hidden=false;open.hidden=true;open.setAttribute('aria-expanded','true');capture.focus()});
capture.addEventListener('click',e=>{if(!e.isTrusted)return;const report=take();output.textContent=JSON.stringify(report,null,2);summary.textContent=report.available?report.totals.entries+' retained entries · '+report.totals.reportedTransferBytes.toLocaleString()+' reported transfer bytes · '+report.totals.unknownTransfer+' unknown transfer sizes.':report.reason});
clear.addEventListener('click',e=>{if(e.isTrusted)reset()});
close.addEventListener('click',e=>{if(!e.isTrusted)return;reset();panel.hidden=true;open.hidden=false;open.setAttribute('aria-expanded','false');open.focus()});
})();
