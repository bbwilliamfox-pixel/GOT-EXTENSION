// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.7.0
// @description  Larger ChatGPT dictation control and optional experimental keyboard-focus prevention for Quest Firefox.
// @author       GOT-EXTENSION
// @match        https://chatgpt.com/*
// @inject-into content
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.meta.js
// @downloadURL  https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// ==/UserScript==
(()=>{
'use strict';
if(window.top!==window.self)return;
const VERSION='0.7.0',BASE='https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/';
const defaults={revision:0,micSize:92,composerMax:380,gap:8};
function valid(v){return !!v&&Number.isSafeInteger(v.revision)&&v.revision>=0&&Number.isInteger(v.micSize)&&v.micSize>=44&&v.micSize<=120&&Number.isInteger(v.composerMax)&&v.composerMax>=180&&v.composerMax<=1000&&Number.isInteger(v.gap)&&v.gap>=4&&v.gap<=24;}
function geometry(r,w,h,size,gap){if(!r||r.width<180||r.height<30||r.top<h*.35||r.bottom>h+2||r.left<0||r.right>w)return null;const d=Math.min(size,r.left-gap,w-r.right-gap);if(d<44)return null;return {d,y:Math.max(r.top,Math.min(h-d,r.top+(r.height-d)/2)),left:r.left-d-gap,right:r.right+gap};}
let cfg=GM_getValue('qeRemoteConfig',defaults);if(!valid(cfg))cfg=defaults;
let status='Cached/default',lastError='',sendState='Waiting',micState='Waiting',safe=GM_getValue('qe070Safe',false),enabled=GM_getValue('qe070Extras',true);
const make=(tag,txt,css)=>{const e=document.createElement(tag);e.textContent=txt;e.style.cssText=css;if(tag==='button')e.type='button';return e;};
const common='position:fixed;z-index:2147483646;background:Canvas;color:CanvasText;border:1px solid #888;border-radius:12px;';
const settings=make('button','⚙ QE',common+'right:12px;top:48px;padding:8px;');document.body.append(settings);
const panel=make('section','',common+'right:12px;top:90px;width:min(310px,90vw);max-height:65vh;overflow:auto;padding:12px;font:14px system-ui;');panel.hidden=true;document.body.append(panel);
const mic=make('button','🎙',common+'font-size:28px;border-radius:50%;display:none;');mic.setAttribute('aria-label','Quest dictation shortcut');
const send=make('button','↑',common+'font-size:32px;border-radius:50%;display:none;');send.setAttribute('aria-label','Quest send shortcut');document.body.append(mic,send);
function report(){return ['Quest Enhancer '+VERSION,'Remote config: '+cfg.revision+' ('+status+')','Keyboard: native (untouched)','Mic: '+micState,'Send: '+sendState,'Last error: '+(lastError||'none'),'Buttons: '+Array.from(document.querySelectorAll('form button,#composer-submit-button')).slice(0,30).map(t=>[t.id,t.getAttribute('data-testid'),t.getAttribute('aria-label'),t.disabled?'disabled':'enabled'].filter(Boolean).join('/')).join(' | ')].join('\n');}
function render(){panel.replaceChildren();const h=make('h3','Settings','margin:0 0 8px');panel.append(h);function action(parent,label,fn){const b=make('button',label,'display:block;width:100%;margin:6px 0;padding:8px;border:1px solid #888;border-radius:8px;');b.onclick=fn;parent.append(b);}
action(panel,'Extra buttons: '+(enabled?'ON':'OFF'),()=>{enabled=!enabled;GM_setValue('qe070Extras',enabled);layout();render();});
action(panel,'Safe mode: '+(safe?'ON':'OFF'),()=>{safe=!safe;GM_setValue('qe070Safe',safe);layout();render();});
const details=make('details','','');details.append(make('summary','Advanced / diagnostics',''));const pre=make('pre',report(),'white-space:pre-wrap;overflow-wrap:anywhere;font:12px system-ui');details.append(pre);action(details,'Copy report',()=>navigator.clipboard.writeText(report()).catch(()=>prompt('Copy report',report())));action(details,'Check configuration',fetchConfig);panel.append(details);action(panel,'Close',()=>panel.hidden=true);}
settings.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)render();};GM_registerMenuCommand('QE settings',()=>{panel.hidden=false;render();});
function editor(){return document.querySelector('#prompt-textarea');}
function visible(t){return !!t&&t.isConnected&&t.getClientRects().length>0&&!t.disabled&&t.getAttribute('aria-disabled')!=='true';}
function nativeMic(f){return Array.from(f.querySelectorAll('button')).find(t=>visible(t)&&/dictat|voice input|speech.to.text|microphone/i.test([t.getAttribute('aria-label'),t.title,t.getAttribute('data-testid')].join(' '))&&!/voice mode|stop|cancel|read aloud/i.test([t.getAttribute('aria-label'),t.title].join(' ')));}
function nativeSend(f){return Array.from(f.querySelectorAll('button')).find(t=>visible(t)&&(/^(send-button|composer-send-button)$/.test(t.getAttribute('data-testid')||'')||/^send(?: prompt| message)?$/i.test(t.getAttribute('aria-label')||''))&&!/stop|voice|cancel/i.test(t.getAttribute('aria-label')||''));}
let form=null,original=null;
function restore(){if(form&&original){for(const [k,v,p] of original){if(v)form.style.setProperty(k,v,p);else form.style.removeProperty(k);}}form=null;original=null;}
function hide(){mic.style.display='none';send.style.display='none';}
function layout(){hide();try{const ed=editor(),f=ed?.closest('form');if(safe||!enabled||!f){restore();return;}const initial=f.getBoundingClientRect();if(initial.top<innerHeight*.35||initial.height<30||initial.bottom>innerHeight+2){restore();return;}if(form!==f){restore();form=f;original=['width','max-width','margin-inline'].map(k=>[k,f.style.getPropertyValue(k),f.style.getPropertyPriority(k)]);}
const available=f.parentElement?.getBoundingClientRect().width||innerWidth;const target=Math.min(cfg.composerMax,available-2*(44+cfg.gap));if(target<180){restore();return;}f.style.setProperty('width',target+'px','important');f.style.setProperty('max-width',target+'px','important');f.style.setProperty('margin-inline','auto');const g=geometry(f.getBoundingClientRect(),innerWidth,innerHeight,cfg.micSize,cfg.gap);if(!g){restore();return;}
const a=nativeMic(f),b=nativeSend(f);micState=a?'Detected':'Native only';sendState=b?'Detected':'Native only';for(const [el,x,t] of [[mic,g.left,a],[send,g.right,b]]){if(!t)continue;Object.assign(el.style,{display:'block',width:g.d+'px',height:g.d+'px',left:x+'px',top:g.y+'px'});}
}catch(e){lastError=String(e);hide();restore();}}
mic.onclick=()=>{try{const f=editor()?.closest('form'),t=f&&nativeMic(f);if(t)t.click();}catch(e){lastError=String(e);}layout();};
send.onclick=()=>{try{const f=editor()?.closest('form'),t=f&&nativeSend(f);if(t)t.click();}catch(e){lastError=String(e);}layout();};
function fetchConfig(){GM_xmlhttpRequest({method:'GET',url:BASE+'enhancer-config.json?check='+Date.now(),timeout:5000,onload:r=>{try{const v=JSON.parse(r.responseText);if(r.status!==200||!valid(v)||v.revision<cfg.revision)throw Error('Invalid configuration');cfg=v;GM_setValue('qeRemoteConfig',v);status='Live';}catch(e){status='Cached/default';lastError=String(e);}layout();if(!panel.hidden)render();},onerror:()=>{status='Offline';},ontimeout:()=>{status='Timeout';}});}
layout();window.addEventListener('resize',layout);setInterval(layout,750);fetchConfig();
})();
