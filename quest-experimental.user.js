// ==UserScript==
// @name Quest ChatGPT Enhancer Experimental
// @namespace https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version 0.8.12
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @grant GM_registerMenuCommand
// @inject-into content
// @run-at document-idle
// @updateURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/engineering-lab/quest-experimental.meta.js
// @downloadURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/engineering-lab/quest-experimental.user.js
// ==/UserScript==
(()=>{
'use strict';
if(document.getElementById('qe-infinity-only'))return;
const visible=e=>e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
const buttons=(root,labels)=>Array.from(root.querySelectorAll('button')).filter(b=>visible(b)&&labels.includes(b.getAttribute('aria-label')));
function composer(){
 const es=Array.from(document.querySelectorAll('#prompt-textarea[contenteditable=true],textarea#prompt-textarea,[contenteditable=true][role=textbox][aria-label="Ask ChatGPT"]')).filter(visible);
 if(es.length!==1)return null;
 const e=es[0];let f=e.parentElement;
 for(let i=0;f&&i<8;i++,f=f.parentElement)if(buttons(f,['Add files and more']).length===1)return {e,f};
 return null;
}
const busy=()=>Array.from(document.querySelectorAll('button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop dictation"],button[aria-label="Transcribe and send"]')).some(visible);
const text=e=>(e.value??e.innerText??e.textContent??'').trim();
const messages=()=>Array.from(document.querySelectorAll('[data-message-author-role="assistant"]'));
const fingerprint=()=>{const a=messages(),n=a.at(-1);return JSON.stringify([a.length,n?.getAttribute('data-message-id'),n?.textContent]);};
const host=document.createElement('div');host.id='qe-infinity-only';host.style.cssText='position:fixed;top:64px;right:12px;z-index:2147483647';
const sh=host.attachShadow({mode:'open'});sh.innerHTML='<style>section{background:#222;color:white;padding:12px;border-radius:10px;width:220px;max-width:80vw;font:14px system-ui}button,input,textarea{font:inherit}button{padding:8px}textarea{width:95%}label{display:block;margin:8px 0}</style><button id="toggle">Infinity</button><section hidden><label>Follow-ups (1–10)<input id="count" type="number" min="1" max="10" value="3"></label><label>Instruction<textarea id="prompt">Continue from where you left off. Stop at completion.</textarea></label><button id="start">Start</button> <button id="stop">Stop</button><p id="status" role="status">Ready</p></section>';
document.body.append(host);const q=s=>sh.querySelector(s),status=s=>q('#status').textContent=s;
let running=false,cancel=false,route='',sent=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function guard(){if(cancel||location.href!==route||document.hidden)throw Error('Stopped or tab changed');}
async function wait(fn,ms){const end=Date.now()+ms;while(Date.now()<end){guard();if(fn())return true;await sleep(250);}return false;}
async function run(){
 if(running)return;running=true;cancel=false;route=location.href;sent=0;q('#start').disabled=true;
 const n=Math.max(1,Math.min(10,Math.floor(Number(q('#count').value)||1))),prompt=q('#prompt').value.trim();
 try{
 if(!prompt||prompt.length>10000)throw Error('Invalid instruction');
 for(let i=0;i<n;i++){
 status('Waiting for native editor');
 if(!await wait(()=>!busy()&&composer(),60000))throw Error('Editor unavailable');
 await sleep(1500);guard();
 const c=composer();if(!c||busy()||text(c.e))throw Error('Editor busy or draft present');
 if(document.activeElement===c.e||c.e.contains(document.activeElement))throw Error('Finish typing first');
 if(c.f.querySelector('[data-testid*="attachment"],[data-testid*="file-preview"]'))throw Error('Attachment present');
 const last=messages().at(-1)?.textContent||'';
 if(/(?:^|\n)\s*(OBJECTIVE_COMPLETE|HUMAN_REQUIRED)\s*$/.test(last))break;
 const before=fingerprint();c.e.focus();
 if(c.e.tagName==='TEXTAREA'){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(c.e,prompt);c.e.dispatchEvent(new Event('input',{bubbles:true}));}
 else if(!document.execCommand('insertText',false,prompt))throw Error('Native text insertion failed');
 let send;
 if(!await wait(()=>{const now=composer();if(!now||now.e!==c.e||text(c.e)!==prompt||busy())return false;const bs=buttons(now.f,['Send','Send message','Send prompt']).filter(b=>!b.disabled&&b.getAttribute('aria-disabled')!=='true');send=bs.length===1?bs[0]:null;return !!send;},5000))throw Error('Send unavailable; draft left for review');
 guard();send.click();sent++;status('Sent '+sent+' / '+n);
 if(!await wait(()=>busy()||fingerprint()!==before,30000))throw Error('No response detected; not retrying');
 if(!await wait(()=>!busy()&&fingerprint()!==before,600000))throw Error('Response timeout; not retrying');
 let stable=fingerprint();for(let j=0;j<3;j++){await sleep(1500);guard();if(busy()||fingerprint()!==stable)throw Error('Response still changing; stopped safely');}
 }
 status('Finished: '+sent+' sent');
 }catch(e){status(e.message+' ('+sent+' sent)');}finally{running=false;q('#start').disabled=false;}
}
q('#toggle').onclick=()=>{q('section').hidden=!q('section').hidden;};q('#start').onclick=run;q('#stop').onclick=()=>{cancel=true;status('Stopping');};GM_registerMenuCommand('Stop Infinity',()=>{cancel=true;});
})();