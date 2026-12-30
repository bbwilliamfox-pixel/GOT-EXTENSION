// ==UserScript==
// @name        Lecternlight Next Video Tap Report (temporary)
// @namespace   fox.crystal.youtube-next-tap-report
// @version     0.1.0-test.1
// @description Explicit next-click SPA readiness diagnostic, invisible.
// @match       https://www.youtube.com/*
// @match       https://m.youtube.com/*
// @match       https://youtube.com/*
// @noframes
// @run-at      document-idle
// @grant       GM_registerMenuCommand
// @grant       GM_setClipboard
// ==/UserScript==
'use strict';
(function(){
const ID=/^[A-Za-z0-9_-]{11}$/;
function makeTrace(){
 let target=null,t0=null,done=false,result=null;
 const r={schema:'lecternlight.next-tap.v1',navigationStartMs:null,navigationFinishMs:null,controlObservedMs:null,metadataObservedMs:null,canPlayObservedMs:null,loadedMetadataEventMs:null,canPlayEventMs:null,playingEventMs:null,sampleDurationMs:null,outcome:'not-started'};
 const keys={navigationStart:'navigationStartMs',navigationFinish:'navigationFinishMs',loadedmetadata:'loadedMetadataEventMs',canplay:'canPlayEventMs',playing:'playingEventMs'};
 function put(k,at){if(done||t0===null||!Number.isFinite(at)||at<t0||at-t0>30000||r[k]!==null)return;r[k]=Math.round(at-t0)}
 function begin({trusted,id,at}){if(done||target||!trusted||!ID.test(id||'')||!Number.isFinite(at))return false;target=id;t0=at;return true}
 function note(kind,at,id){if(!keys[kind]||!target||kind!=='navigationStart'&&id!==target)return;put(keys[kind],at)}
 function observe({id,at,control,readyState}){if(!target||id!==target)return;if(control===true)put('controlObservedMs',at);if(Number.isInteger(readyState)&&readyState>=1&&readyState<=4)put('metadataObservedMs',at);if(Number.isInteger(readyState)&&readyState>=3&&readyState<=4)put('canPlayObservedMs',at)}
 function finish(at,outcome){if(!done){done=true;r.sampleDurationMs=t0!==null&&Number.isFinite(at)&&at>=t0?Math.min(30000,Math.round(at-t0)):null;r.outcome=['complete','timeout','cancelled','route-changed','hidden','copied','no-matching-tap','pagehide'].includes(outcome)?outcome:'cancelled';result={...r,limits:['SPA next video link only; full-page navigation can lose sample.','Control observed means unique visible native play button under matching watch marker, not click-tested. Media timing additionally requires matching native player video identity.','Ready-state observation is an upper bound, separate from actual native playing event.','No playback forced. Missing events are null, not zero.']}}return {...result}}
 return {begin,note,observe,finish,report:()=>result?{...result}:{...r},target:()=>target};
}
if(typeof module==='object'&&module.exports){module.exports={makeTrace};return}
const d=document,w=window;if(w.top!==w.self||!['youtube.com','www.youtube.com','m.youtube.com'].includes(location.hostname)||location.protocol!=='https:'||typeof GM_registerMenuCommand!=='function'||typeof GM_setClipboard!=='function')return;
const watchId=u=>{try{const x=new URL(u,location.href);if(x.protocol!=='https:'||x.hostname!==location.hostname||x.pathname!=='/watch')return null;const id=x.searchParams.get('v');return ID.test(id||'')?id:null}catch{return null}};
let trace=null,last=null,phase='',timer=0,frame=0,observer=null,observedRoot=null,checks=0,routeSeen=false;
const now=()=>performance.now();
function cancelWork(){if(timer)w.clearTimeout(timer);timer=0;if(frame)w.cancelAnimationFrame(frame);frame=0;observer?.disconnect();observer=null;observedRoot=null;d.removeEventListener('click',onTap,true);d.removeEventListener('yt-navigate-start',navStart);d.removeEventListener('yt-navigate-finish',navFinish);for(const e of ['loadedmetadata','canplay','playing'])d.removeEventListener(e,mediaEvent,true);d.removeEventListener('visibilitychange',visibility);w.removeEventListener('pagehide',pagehide)}
function stop(reason){if(!phase)return;last=trace.finish(now(),reason);phase='';cancelWork();trace=null}
function visibility(){if(d.hidden)stop('hidden')}
function pagehide(){stop('pagehide')}
function arm(){if(d.hidden)return;if(phase)stop('cancelled');trace=makeTrace();phase='armed';checks=0;routeSeen=false;d.addEventListener('click',onTap,true);d.addEventListener('visibilitychange',visibility);w.addEventListener('pagehide',pagehide);timer=w.setTimeout(()=>stop('no-matching-tap'),30000)}
function onTap(e){if(phase!=='armed'||!e.isTrusted||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||(e.button!==undefined&&e.button!==0))return;const a=e.target?.closest?.('a[href]');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const id=watchId(a.href);if(!id||id===watchId(location.href)||!trace.begin({trusted:true,id,at:now()}))return;d.removeEventListener('click',onTap,true);w.clearTimeout(timer);phase='sampling';d.addEventListener('yt-navigate-start',navStart);d.addEventListener('yt-navigate-finish',navFinish);for(const ev of ['loadedmetadata','canplay','playing'])d.addEventListener(ev,mediaEvent,true);timer=w.setTimeout(()=>stop('timeout'),20000)}
function navStart(){if(phase==='sampling')trace.note('navigationStart',now())}
function navFinish(){if(phase!=='sampling')return;const id=watchId(location.href);if(id!==trace.target()){if(routeSeen)stop('route-changed');return}routeSeen=true;trace.note('navigationFinish',now(),id);inspect();queue()}
function one(root,selector){const a=root?.querySelectorAll(selector);return a?.length===1?a[0]:null}
function visible(e){if(!e?.isConnected||e.disabled||e.getAttribute('aria-disabled')==='true'||e.getAttribute('aria-hidden')==='true')return false;const r=e.getBoundingClientRect(),c=w.getComputedStyle(e);return r.width>0&&r.height>0&&c.display!=='none'&&c.visibility==='visible'&&c.pointerEvents!=='none'&&Number(c.opacity)>0}
function context(){const id=watchId(location.href);if(phase!=='sampling'||id!==trace.target())return null;const roots=d.querySelectorAll('ytd-watch-flexy[video-id],ytm-watch[video-id]');if(roots.length>4)return null;const match=[...roots].filter(e=>e.isConnected&&e.getAttribute('video-id')===id);if(match.length!==1)return null;const root=match[0],player=one(root,'#movie_player');if(!player||!player.isConnected||player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting'))return null;const video=one(player,'video');if(!video?.isConnected)return null;let mediaId=null;try{const x=player.getVideoData?.()?.video_id;if(ID.test(x||''))mediaId=x}catch{}return {id,root,player,video,mediaId}}
function queue(){if(phase!=='sampling'||frame||checks>=24||!w.requestAnimationFrame)return;frame=w.requestAnimationFrame(()=>{frame=0;inspect()})}
function inspect(expectedEvent=null,knownContext=null){if(phase!=='sampling'||checks>=24)return;checks++;const c=knownContext||context();if(!c)return;const at=now(),button=one(c.player,'button.ytp-play-button'),confirmed=c.mediaId===c.id;trace.observe({id:c.id,at,control:(!c.mediaId||confirmed)&&visible(button),readyState:confirmed?c.video.readyState:null});if(confirmed&&expectedEvent?.target===c.video)trace.note(expectedEvent.type,at,c.id);
 const r=trace.report();if(r.controlObservedMs!==null){observer?.disconnect();observer=null;observedRoot=null}else if(w.MutationObserver&&checks<24&&observedRoot!==c.root){observer?.disconnect();observer=new w.MutationObserver(queue);observer.observe(c.root,{childList:true,subtree:true});observedRoot=c.root}
 if(r.controlObservedMs!==null&&r.playingEventMs!==null)stop('complete');else if(checks>=24){observer?.disconnect();observer=null;observedRoot=null}}
function mediaEvent(e){if(phase!=='sampling'||checks>=24||e.target?.localName!=='video')return;const c=context();if(c?.video!==e.target)return;inspect(e,c)}
GM_registerMenuCommand('Arm next YouTube video tap',arm);
GM_registerMenuCommand('Copy next-tap report',()=>{if(d.hidden)return;if(phase)stop(phase==='armed'?'no-matching-tap':'copied');if(last)GM_setClipboard(JSON.stringify(last,null,2),'text')});
})();
