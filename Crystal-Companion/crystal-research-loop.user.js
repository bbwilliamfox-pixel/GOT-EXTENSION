// ==UserScript==
// @name Crystal Research Loop
// @namespace crystal.local
// @version 0.2.0
// @match https://chatgpt.com/*
// @grant GM_getValue
// @grant GM_setValue
// @noframes
// @run-at document-idle
// ==/UserScript==
(()=>{'use strict';
const defaults={prompt:"Execute the next most valuable operation under Crystal's adaptive research protocol. Continue productive research, verify findings, preserve results in authorized repositories and select subsequent worthwhile investigations. Identify necessary human intervention. Keep chat concise.",delay:5};
let cfg={...defaults,...GM_getValue('crystal-loop-settings',{})},running=false,count=0,phase='ready',due=0,deadline=0,baseline=0,route='',stable=0;
const host=document.createElement('div');host.style.cssText='position:fixed;bottom:140px;right:12px;z-index:2147483647';document.body.append(host);const root=host.attachShadow({mode:'open'});
root.innerHTML='<style>section{background:#17202d;color:white;padding:12px;width:min(340px,85vw);font:14px system-ui;border-radius:12px}button,input,textarea{font:inherit;padding:7px;margin:3px;color:white;background:#263548;border:1px solid #789;border-radius:5px}textarea{width:95%;box-sizing:border-box}input{width:65px}label{display:block}pre{white-space:pre-wrap}</style><button id="toggle">Crystal Loop</button><section id="panel" hidden><b>Crystal Research Loop 0.2</b><label>Continuation prompt<textarea id="prompt" rows="7"></textarea></label><label>Delay in seconds<input id="delay" type="number" min="3" max="300"></label><button id="start">Start / Resume</button><button id="pause">Pause</button><button id="stop">Stop / Reset</button><pre id="status"></pre></section>';
const $=id=>root.getElementById(id);
$('prompt').value=cfg.prompt;$('delay').value=cfg.delay;
function settings(){cfg={prompt:$('prompt').value.trim(),delay:Math.max(3,Math.min(300,Number($('delay').value)||5))};GM_setValue('crystal-loop-settings',cfg)}
for(const id of ['prompt','delay'])$(id).addEventListener('input',settings);
const editor=()=>document.querySelector('#prompt-textarea');
const send=()=>document.querySelector('button[data-testid="send-button"]');
const generating=()=>!!document.querySelector('button[data-testid="stop-button"],button[aria-label="Stop generating"]');
const answers=()=>document.querySelectorAll('[data-message-author-role="assistant"]').length;
const users=()=>document.querySelectorAll('[data-message-author-role="user"]').length;
let userBaseline=0;
function status(msg){$('status').textContent=count+' automatic messages | '+msg;$('toggle').textContent='Crystal Loop '+count+(running?' ▶':'')}
function pause(msg){running=false;status(msg)}
$('toggle').onclick=()=>$('panel').hidden=!$('panel').hidden;
$('start').onclick=()=>{settings();if(!cfg.prompt)return pause('Enter a prompt');if(running)return;route=location.pathname;running=true;phase='ready';stable=0;status('Waiting for chat to be ready')};
$('pause').onclick=()=>pause('Paused; current response may finish');
$('stop').onclick=()=>{running=false;count=0;phase='ready';status('Stopped and reset')};
function tick(){if(!running)return;if(location.pathname!==route){pause('Conversation changed; resume manually');return}
if(phase==='await'){if(generating()||users()>userBaseline||answers()>baseline){phase='response';stable=0;deadline=Date.now()+900000;status('Waiting for response')}else if(Date.now()>deadline)pause('Submission not confirmed; inspect chat');return}
if(phase==='response'){if(Date.now()>deadline){pause('Response timeout; inspect chat');return}if(generating()||answers()<=baseline){stable=0;return}if(++stable<4)return;phase='ready';due=Date.now()+cfg.delay*1000;status('Response finished; waiting');return}
if(generating()){stable=0;due=0;return}if(++stable<4)return;if(!due){due=Date.now()+cfg.delay*1000;return}if(Date.now()<due)return;
const e=editor();if(!e){pause('Chat editor unavailable');return}if((e.value??e.textContent??'').trim()){pause('Existing draft preserved');return}if(!cfg.prompt){pause('Prompt empty');return}
baseline=answers();userBaseline=users();e.focus();if(e instanceof HTMLTextAreaElement){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,cfg.prompt);e.dispatchEvent(new Event('input',{bubbles:true}))}else document.execCommand('insertText',false,cfg.prompt);
if((e.value??e.textContent??'').trim()!==cfg.prompt){pause('Prompt insertion failed; inspect draft');return}
phase='prepared';deadline=Date.now()+5000;status('Preparing submission');
}
function cycle(){try{if(running&&phase==='prepared'){if(location.pathname!==route||generating()){pause('Chat changed before submission');return}const e=editor(),b=send();if(!e||(e.value??e.textContent??'').trim()!==cfg.prompt){pause('Draft changed; inspect chat');return}if(!b||b.disabled){if(Date.now()>deadline)pause('Send unavailable; inspect draft');return}count++;phase='await';deadline=Date.now()+20000;b.click();status('Submitted; awaiting confirmation');return}tick()}catch(err){pause('Error: '+err.message)}}
setInterval(cycle,750);status('Stopped');
})();
