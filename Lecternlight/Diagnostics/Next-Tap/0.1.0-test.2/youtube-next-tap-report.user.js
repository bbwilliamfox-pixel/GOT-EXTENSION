// ==UserScript==
// @name        Lecternlight Next Video Tap Report (temporary)
// @namespace   fox.crystal.youtube-next-tap-report
// @version     0.1.0-test.2
// @description Explicit next-click SPA readiness diagnostic, invisible.
// @match       https://www.youtube.com/*
// @match       https://m.youtube.com/*
// @match       https://youtube.com/*
// @noframes
// @run-at      document-start
// @grant       GM_registerMenuCommand
// @grant       GM_setClipboard
// @grant       GM_getValue
// @grant       GM_setValue
// ==/UserScript==
'use strict';
(function(){
const ID=/^[A-Za-z0-9_-]{11}$/;
function makeTrace(){
 let target=null,t0=null,done=false,result=null;
 const r={schema:'lecternlight.next-tap.v2',navigationStartMs:null,navigationFinishMs:null,controlObservedMs:null,metadataObservedMs:null,canPlayObservedMs:null,loadedMetadataEventMs:null,canPlayEventMs:null,playingEventMs:null,sampleDurationMs:null,outcome:'not-started'};
 const keys={navigationStart:'navigationStartMs',navigationFinish:'navigationFinishMs',loadedmetadata:'loadedMetadataEventMs',canplay:'canPlayEventMs',playing:'playingEventMs'};
 function put(k,at){if(done||t0===null||!Number.isFinite(at)||at<t0||at-t0>30000||r[k]!==null)return;r[k]=Math.round(at-t0)}
 function begin({trusted,id,at}){if(done||target||!trusted||!ID.test(id||'')||!Number.isFinite(at))return false;target=id;t0=at;return true}
 function note(kind,at,id){if(!keys[kind]||!target||kind!=='navigationStart'&&id!==target)return;put(keys[kind],at)}
 function observe({id,at,control,readyState}){if(!target||id!==target)return;if(control===true)put('controlObservedMs',at);if(Number.isInteger(readyState)&&readyState>=1&&readyState<=4)put('metadataObservedMs',at);if(Number.isInteger(readyState)&&readyState>=3&&readyState<=4)put('canPlayObservedMs',at)}
 function finish(at,outcome){if(!done){done=true;r.sampleDurationMs=t0!==null&&Number.isFinite(at)&&at>=t0?Math.min(30000,Math.round(at-t0)):null;r.outcome=['complete','timeout','cancelled','route-changed','hidden','copied','no-matching-tap','pagehide'].includes(outcome)?outcome:'cancelled';result={...r,limits:['Native next video link only. Full reload continuation requires verified manager storage and same-origin exact target.','Control observed means unique visible native play button under matching watch marker, not click-tested. Media timing additionally requires matching native player video identity.','Ready-state observation is an upper bound, separate from actual native playing event.','No playback forced. Missing events are null, not zero. Full-document timing combines wall clock and new document timeOrigin; clock changes can invalidate it.']}}return {...result}}
 return {begin,note,observe,finish,report:()=>result?{...result}:{...r},target:()=>target};
}
function validPending(p,id,now){
 if(!p||Object.keys(p).sort().join(',')!=='epoch,id,version'||p.version!==2||!ID.test(p.id||'')||p.id!==id||!Number.isSafeInteger(p.epoch)||!Number.isFinite(now)||now-p.epoch<0||now-p.epoch>30000)return null;
 return {version:2,id:p.id,epoch:p.epoch}
}
function resumeClock(epoch,origin,monotonic){
 if(![epoch,origin,monotonic].every(Number.isFinite)||monotonic<0)return null;
 const offset=origin-epoch,elapsed=offset+monotonic;return offset>=0&&elapsed<=30000?{offset,elapsed}:null
}
function showReport(d,report,clipboard){
 const panel=d.createElement('section');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','YouTube next-tap report');panel.style.cssText='position:fixed;z-index:2147483647;inset:12px;max-width:480px;max-height:75vh;margin:auto;padding:16px;border:1px solid #627568;border-radius:12px;background:#1d2522;color:#fff;font:16px system-ui;display:flex;flex-direction:column;gap:12px;box-shadow:0 10px 40px #0008;';const title=d.createElement('strong');title.textContent='YouTube next-tap report';
 const ta=d.createElement('textarea');ta.readOnly=true;ta.setAttribute('aria-label','Selectable diagnostic report');ta.style.cssText='width:100%;flex:1;min-height:180px;font:14px monospace;background:#101713;color:white;padding:10px;';const text=JSON.stringify(report,null,2);ta.value=text;
 const note=d.createElement('p');note.style.cssText='font-size:13px;margin:0';note.textContent='Select or copy the text below. If automatic copy fails, use the selection menu.';
 const row=d.createElement('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 const btn=(label,fn)=>{const b=d.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:48px;padding:8px 14px;border:1px solid #829c91;border-radius:7px;background:#32493e;color:white;font:16px system-ui';b.addEventListener('click',e=>{if(e?.isTrusted===true)fn()});return b};
 const copy=btn('Copy text',()=>{try{ta.focus();ta.select()}catch{}try{if(typeof clipboard==='function')clipboard(text,'text')}catch{}note.textContent='Text selected. If paste is empty, use the selection menu’s Copy.'});
 const close=btn('Close',()=>panel.remove());row.append(copy,close);panel.append(title,note,ta,row);(d.body||d.documentElement).append(panel);return panel
}
if(typeof module==='object'&&module.exports){module.exports={makeTrace,validPending,resumeClock,showReport};return}
const d=document,w=window;if(w.top!==w.self||!['youtube.com','www.youtube.com','m.youtube.com'].includes(location.hostname)||location.protocol!=='https:'||typeof GM_registerMenuCommand!=='function')return;
const watchId=u=>{try{const x=new URL(u,location.href);if(x.protocol!=='https:'||x.hostname!==location.hostname||x.pathname!=='/watch')return null;const id=x.searchParams.get('v');return ID.test(id||'')?id:null}catch{return null}};
const storage=typeof GM_getValue==='function'&&typeof GM_setValue==='function',key='pending-next-tap-v2:'+location.hostname;
let trace=null,last=null,phase='',timer=0,frame=0,observer=null,observedRoot=null,checks=0,routeSeen=false,pending=null,persist='unavailable',mode='SPA',offset=0,dialog=null;
const now=()=>offset+performance.now();
function pendingWrite(id){if(!storage)return;try{pending={version:2,id,epoch:Date.now()};GM_setValue(key,pending);const verified=GM_getValue(key,null);if(!validPending(verified,id,Date.now())||verified.epoch!==pending.epoch)throw Error('not verified');persist='verified'}catch{pending=null;persist='unavailable'}}
function pendingClear(){if(!pending||!storage)return;try{const old=GM_getValue(key,null);if(old?.id===pending.id&&old.epoch===pending.epoch)GM_setValue(key,null)}catch{}pending=null}
function fullTiming(){try{const a=performance.getEntriesByType('navigation');if(a.length!==1)return null;const n=a[0],out={documentStartFromTapMs:Math.round(offset),navigationType:['navigate','reload','back_forward','prerender'].includes(n.type)?n.type:'unknown'};for(const [f,k] of [['responseStart','responseStartFromTapMs'],['responseEnd','responseEndFromTapMs'],['domContentLoadedEventEnd','domContentLoadedFromTapMs'],['loadEventEnd','loadEndFromTapMs']])out[k]=Number.isFinite(n[f])&&n[f]>0&&n[f]+offset<=30000?Math.round(n[f]+offset):null;return out}catch{return null}}
function cancelWork(){if(timer)w.clearTimeout(timer);timer=0;if(frame)w.cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;observedRoot=null;d.removeEventListener('click',onTap,true);d.removeEventListener('yt-navigate-start',navStart);d.removeEventListener('yt-navigate-finish',navFinish);for(const e of ['loadedmetadata','canplay','playing'])d.removeEventListener(e,mediaEvent,true);d.removeEventListener('DOMContentLoaded',readyEvent);w.removeEventListener('load',readyEvent);d.removeEventListener('visibilitychange',visibility);w.removeEventListener('pagehide',pagehide)}
function makeReport(reason){let r=trace.finish(now(),reason);return {...r,mode,managerStorage:persist,fullDocument:mode==='full-document'?fullTiming():null}}
function stop(reason){if(!phase)return;last=makeReport(reason);phase='';cancelWork();pendingClear();trace=null}
function visibility(){if(d.hidden){if(frame)w.cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;observedRoot=null}else if(phase==='sampling')queue()}
function pagehide(){if(!phase)return;last=makeReport('pagehide');phase='';cancelWork();trace=null;/* Keep verified pending record solely for exact same-host next document, expiring after 30s. */}
function arm(){if(phase)stop('cancelled');trace=makeTrace();phase='armed';checks=0;routeSeen=false;offset=0;mode='SPA';persist='unavailable';d.addEventListener('click',onTap,true);d.addEventListener('visibilitychange',visibility);w.addEventListener('pagehide',pagehide);timer=w.setTimeout(()=>stop('no-matching-tap'),30000)}
function activate(ms){phase='sampling';d.addEventListener('yt-navigate-start',navStart);d.addEventListener('yt-navigate-finish',navFinish);for(const ev of ['loadedmetadata','canplay','playing'])d.addEventListener(ev,mediaEvent,true);d.addEventListener('DOMContentLoaded',readyEvent);w.addEventListener('load',readyEvent);timer=w.setTimeout(()=>stop('timeout'),Math.max(0,ms))}
function onTap(e){if(phase!=='armed'||!e.isTrusted||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||(e.button!==undefined&&e.button!==0))return;const a=e.target?.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const id=watchId(a.href);if(!id||id===watchId(location.href)||!trace.begin({trusted:true,id,at:now()}))return;d.removeEventListener('click',onTap,true);w.clearTimeout(timer);pendingWrite(id);activate(20000)}
function navStart(){if(phase==='sampling'&&mode==='SPA')trace.note('navigationStart',now())}
function navFinish(){if(phase!=='sampling')return;const id=watchId(location.href);if(id!==trace.target()){if(routeSeen)stop('route-changed');return}routeSeen=true;if(mode==='SPA')trace.note('navigationFinish',now(),id);inspect();queue()}
function readyEvent(){if(phase==='sampling'&&watchId(location.href)===trace.target()){routeSeen=true;inspect();queue()}}
function one(root,selector){const a=root?.querySelectorAll(selector);return a?.length===1?a[0]:null}
function visible(e){if(!e?.isConnected||e.disabled||e.getAttribute('aria-disabled')==='true'||e.getAttribute('aria-hidden')==='true')return false;const r=e.getBoundingClientRect(),c=w.getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility==='visible'&&c.pointerEvents!=='none'&&Number(c.opacity)>0}
function context(){const id=watchId(location.href);if(phase!=='sampling'||d.hidden||id!==trace.target())return null;const roots=d.querySelectorAll('ytd-watch-flexy[video-id],ytm-watch[video-id]');if(roots.length>4)return null;const match=[...roots].filter(e=>e.isConnected&&e.getAttribute('video-id')===id);if(match.length!==1)return null;const root=match[0],player=one(root,'#movie_player');if(!player||!player.isConnected||player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting'))return null;const video=one(player,'video');if(!video?.isConnected)return null;let mediaId=null;try{const x=player.getVideoData?.()?.video_id;if(ID.test(x||''))mediaId=x}catch{}return {id,root,player,video,mediaId}}
function queue(){if(phase!=='sampling'||d.hidden||frame||checks>=24||!w.requestAnimationFrame)return;frame=w.requestAnimationFrame(()=>{frame=0;inspect()})}
function inspect(expectedEvent=null,knownContext=null){if(phase!=='sampling'||d.hidden||checks>=24)return;checks++;const c=knownContext||context();if(!c)return;const at=now(),button=one(c.player,'button.ytp-play-button'),confirmed=c.mediaId===c.id;trace.observe({id:c.id,at,control:(!c.mediaId||confirmed)&&visible(button),readyState:confirmed?c.video.readyState:null});if(confirmed&&expectedEvent?.target===c.video)trace.note(expectedEvent.type,at,c.id);
 const r=trace.report();if(r.controlObservedMs!==null){observer?.disconnect();observer=null;observedRoot=null}else if(w.MutationObserver&&checks<24&&observedRoot!==c.root){observer?.disconnect();observer=new w.MutationObserver(queue);observer.observe(c.root,{childList:true,subtree:true});observedRoot=c.root}
 if(r.controlObservedMs!==null&&r.playingEventMs!==null)stop('complete');else if(checks>=24){observer?.disconnect();observer=null;observedRoot=null}}
function mediaEvent(e){if(phase!=='sampling'||d.hidden||checks>=24||e.target?.localName!=='video')return;const c=context();if(c?.video!==e.target)return;inspect(e,c)}
function resumeOnce(){if(!storage)return;let p;try{p=GM_getValue(key,null)}catch{return}if(!p)return;const date=Date.now(),id=watchId(location.href);if(!validPending(p,id,date)){if(!p||!Number.isFinite(p.epoch)||date-p.epoch>30000||date<p.epoch)try{GM_setValue(key,null)}catch{}return}const clock=resumeClock(p.epoch,performance.timeOrigin,performance.now());if(!clock){try{GM_setValue(key,null)}catch{}return}pending=p;persist='verified';offset=clock.offset;mode='full-document';trace=makeTrace();trace.begin({trusted:true,id,at:0});routeSeen=true;checks=0;d.addEventListener('visibilitychange',visibility);w.addEventListener('pagehide',pagehide);activate(20000-clock.elapsed);if(d.readyState!=='loading')readyEvent()}
GM_registerMenuCommand('Arm next YouTube video tap',arm);
GM_registerMenuCommand('Show next-tap report',()=>{if(phase)stop(phase==='armed'?'no-matching-tap':'copied');const report=last||{schema:'lecternlight.next-tap.v2',outcome:'no-sample-recorded',message:'No sample recorded. Arm, then tap a native same-tab video link; unmatched clicks do not record.'};dialog?.remove();dialog=showReport(d,report,typeof GM_setClipboard==='function'?GM_setClipboard:null)});
resumeOnce();
})();
