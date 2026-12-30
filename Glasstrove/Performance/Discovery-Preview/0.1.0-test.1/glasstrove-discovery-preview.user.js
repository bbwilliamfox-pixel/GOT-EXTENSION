// ==UserScript==
// @name         Glasstrove Discovery Preview
// @namespace    crystal.glasstrove.discovery-preview
// @version      0.1.0-test.1
// @description  Optional Discovery-only pause of the automatic hero preview; native manual playback preserved. Default off every reload.
// @match        https://www.tiktok.com/explore*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==
(function(){'use strict';
// Isolated reference candidate; no automatic mounting or persistent preferences.
// Only an explicitly enabled, exact Explore hero can be paused.
function createExploreHeroPreviewControl({document:d,window:w,status=()=>{}}){
  const route=()=>/^\/explore\/?$/.test(w.location.pathname);
  const one=(root,selector)=>{const nodes=root?.querySelectorAll(selector);return nodes?.length===1?nodes[0]:null;};
  const seen=el=>!!el?.isConnected&&!!el.getClientRects?.().length&&!el.closest?.('[hidden],[aria-hidden="true"]');
  const overlay='[role="dialog"][aria-modal="true"]';
  const detail='[data-e2e="browse-video"],[data-cinema-mode-player-root="true"],[data-e2e="anchoring-player-column"]';
  let on=false,disposed=false,manual=null,lastAttempt=null,paused=0,manualAllowed=0;
  function scope(){
    if(!route()||d.hidden||d.fullscreenElement||d.webkitFullscreenElement||d.pictureInPictureElement)return null;
    const root=one(d,'#main-content-explore_page'),hero=one(d,'#explore-hero-section'),grid=one(d,'#explore-item-list');
    if(!seen(root)||!seen(hero)||!seen(grid)||!root.contains(hero)||!root.contains(grid)||hero.contains(grid)||grid.contains(hero))return null;
    if([...d.querySelectorAll(overlay)].some(seen)||[...d.querySelectorAll(detail)].some(seen))return null;
    const video=one(root,'video');
    if(!seen(video)||video.localName!=='video'||one(hero,'video')!==video||grid.contains(video)||grid.querySelectorAll('video').length||!video.currentSrc)return null;
    if(video.webkitDisplayingFullscreen||['picture-in-picture','fullscreen'].includes(video.webkitPresentationMode))return null;
    return {root,hero,video,source:video.currentSrc};
  }
  const same=(a,b)=>!!a&&!!b&&a.root===b.root&&a.hero===b.hero&&a.video===b.video&&a.source===b.source;
  const now=()=>w.performance.now();
  function disable(message='Explore hero preview control off. Native playback left unchanged.'){
    if(!on)return;on=false;manual=null;lastAttempt=null;
    d.removeEventListener('play',handlePlay,true);
    d.removeEventListener('pointerdown',gesture,true);d.removeEventListener('click',gesture,true);d.removeEventListener('keydown',gesture,true);
    d.removeEventListener('visibilitychange',visibility);
    w.removeEventListener('popstate',routeChanged);w.removeEventListener('hashchange',routeChanged);w.removeEventListener('pagehide',pagehide);
    status(message);
  }
  function routeChanged(){if(!route())disable('Left Explore; preview control stopped.')}
  function pagehide(){disable('Page closed; preview control stopped.')}
  function visibility(){if(d.hidden)disable('Page hidden; preview control stopped.')}
  function pause(c){
    if(!on||!c||c.video.paused||c.video.currentSrc!==c.source)return false;
    const t=now(),count=same(lastAttempt,c)&&t-lastAttempt.at<1500?lastAttempt.count+1:1;
    if(count>2){disable('Preview restart conflict; native playback retained. Re-enable only if desired.');return false}
    lastAttempt={...c,at:t,count};
    try{c.video.pause();if(!c.video.paused){disable('Native pause could not be verified; preview control stopped.');return false}paused++;status('Explore hero preview paused. Native Play remains available.');return true}
    catch{disable('Native pause failed; preview control stopped.');return false}
  }
  function gesture(e){
    if(!on)return;if(!route()){routeChanged();return}if(!e.isTrusted)return;
    if(e.type==='keydown'&&!['Enter',' ','MediaPlayPause'].includes(e.key))return;
    if(!e.target?.closest?.('#explore-hero-section')&&!(e.type==='keydown'&&e.key==='MediaPlayPause'))return;
    const c=scope();if(!c)return;
    // A trusted direct hero gesture is enough to protect manual playback; no preventDefault or click forwarding.
    const inside=c.hero.contains(e.target);
    if(!inside&&!(e.type==='keydown'&&e.key==='MediaPlayPause'))return;
    manual={...c,at:now(),switchAvailable:true};
  }
  function handlePlay(e){
    if(!on)return;if(!route()){routeChanged();return}if(!e.isTrusted||e.target?.localName!=='video'||!e.target.closest?.('#explore-hero-section'))return;
    const c=scope();if(!c||e.target!==c.video)return;
    if(same(manual,c)){manualAllowed++;return;}
    // A direct gesture can intentionally switch the hero source once, including recycled nodes.
    if(manual?.switchAvailable&&manual.hero===c.hero&&manual.root===c.root&&now()-manual.at<=2000){
      manual={...c,at:manual.at,switchAvailable:false};manualAllowed++;return;
    }
    manual=null;pause(c);
  }
  function setEnabled(value,event,{pauseCurrent=false}={}){
    if(disposed||event?.isTrusted!==true)return false;
    if(!value){disable();return true}
    if(on)return true;
    const c=scope();if(!c){status('Explore hero not uniquely recognized; native playback unchanged.');return false}
    on=true;manual=null;lastAttempt=null;
    d.addEventListener('play',handlePlay,true);d.addEventListener('pointerdown',gesture,true);d.addEventListener('click',gesture,true);d.addEventListener('keydown',gesture,true);
    d.addEventListener('visibilitychange',visibility);
    w.addEventListener('popstate',routeChanged);w.addEventListener('hashchange',routeChanged);w.addEventListener('pagehide',pagehide);
    // Current playback may have been intentional before opt-in. Only a separate explicit
    // "pause this currently playing preview" choice may stop it immediately.
    if(pauseCurrent===true)pause(c);
    else status('Explore hero preview control enabled. Existing playback unchanged; future unprompted preview play may be paused.');
    return on;
  }
  function dispose(){if(disposed)return;disable();disposed=true}
  return {setEnabled,enabled:()=>on,dispose,counts:()=>({paused,manualAllowed})};
}

function mountDiscoveryPreview(d,w){
 const route=()=>/^\/explore\/?$/.test(w.location.pathname);
 if(!route()||w.top!==w||!d.body||d.getElementById('glasstrove-discovery-preview-control'))return;
 const host=d.createElement('aside');host.id='glasstrove-discovery-preview-control';host.style.cssText='position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 56px);z-index:2147483645;max-width:min(230px,calc(100vw - 16px));pointer-events:none';
 const shadow=host.attachShadow({mode:'closed'});shadow.innerHTML='<style>:host{all:initial;color-scheme:dark;font:13px system-ui}button{pointer-events:auto;display:block;margin-left:auto;border:1px solid #849b90;border-radius:9px;padding:8px 12px;min-height:44px;background:#233a32;color:#eff8f1;font:600 13px system-ui;touch-action:manipulation}button:focus-visible{outline:2px solid #d9e9c5}p{pointer-events:none;display:none;max-width:220px;padding:6px;margin:5px 0;background:#172923;color:#e3f2e7;border-radius:7px;overflow-wrap:anywhere}p:not(:empty){display:block}</style><button id="toggle" type="button" aria-pressed="false">Pause preview autoplay</button><p id="status" role="status" aria-live="polite"></p>';
 const b=shadow.getElementById('toggle'),p=shadow.getElementById('status');let ctl=null;
 function render(){const on=!!ctl?.enabled();b.textContent=on?'Restore native preview':'Pause preview autoplay';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Restore native Discovery autoplay behavior':'Pause current Discovery hero preview and suppress automatic restarts')}
 function create(){return createExploreHeroPreviewControl({document:d,window:w,status:m=>{p.textContent=m;render()}})}
 function sync(){if(!route()){ctl?.dispose();ctl=null;host.hidden=true;render();return}host.hidden=false;if(!ctl)ctl=create();render()}
 b.addEventListener('click',e=>{if(!e.isTrusted||!route())return;if(!ctl)ctl=create();if(ctl.enabled())ctl.setEnabled(false,e);else ctl.setEnabled(true,e,{pauseCurrent:true});render()});
 w.addEventListener('popstate',sync);w.addEventListener('hashchange',sync);w.navigation?.addEventListener?.('currententrychange',sync);
 d.body.append(host);sync();
}

mountDiscoveryPreview(document,window);
})();
