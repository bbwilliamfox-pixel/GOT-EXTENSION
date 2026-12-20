// ==UserScript==
// @name         Crystal Hover Icons — Standalone Test
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION/Crystal-Hover-Lab
// @version      0.1.0
// @description  A standalone icon-only hover preview. It does not run commands or modify Crystal.
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.top !== window || location.origin !== 'https://chatgpt.com' || !document.body) return;
  const id = 'crystal-hover-icons-standalone-010';
  if (document.getElementById(id)) return;
  const el = document.createElement('aside');
  el.id = id;
  const root = el.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host{position:fixed;bottom:calc(96px + env(safe-area-inset-bottom,0px));left:calc(16px + env(safe-area-inset-left,0px));z-index:2147483000;width:46px;height:46px;pointer-events:none;color-scheme:dark}
      button{box-sizing:border-box;position:absolute;display:grid;place-items:center;width:46px;height:46px;border:1px solid #59644d;border-radius:14px;background:#29382b;color:#eef5dc;font:21px system-ui;cursor:pointer;pointer-events:auto}
      button:focus-visible{outline:3px solid #e4f0b0;outline-offset:3px}
      #stone{background:#d8ec9c;color:#1c2919;z-index:1}
      #choices{position:absolute;inset:0;pointer-events:none}
      #choices[hidden]{display:none}
      #choices button:nth-child(1){transform:translate(0,-57px)}
      #choices button:nth-child(2){transform:translate(55px,-47px)}
      #choices button:nth-child(3){transform:translate(68px,3px)}
      .visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    </style>
    <button id="stone" type="button" aria-label="Crystal hover icons test" aria-controls="choices" aria-expanded="false" title="Crystal hover icons test">◆</button>
    <div id="choices" hidden>
      <button type="button" data-test="Committees" aria-label="Committees demo" title="Committees (demo)">▤</button>
      <button type="button" data-test="Notebook" aria-label="Notebook demo" title="Notebook (demo)">▧</button>
      <button type="button" data-test="Search" aria-label="Search demo" title="Search (demo)">⌕</button>
    </div>
    <span role="status" id="status" class="visually-hidden"></span>`;
  const stone = root.querySelector('#stone');
  const choices = root.querySelector('#choices');
  const status = root.querySelector('#status');
  let openTimer, closeTimer, pinned = false;
  const clear = () => {clearTimeout(openTimer);clearTimeout(closeTimer)};
  const paint = visible => {
    choices.hidden = !visible;
    stone.setAttribute('aria-expanded', String(visible));
  };
  const close = () => {clear();pinned=false;paint(false)};
  el.addEventListener('pointerenter', e => {
    if(e.pointerType==='touch') return;
    clear();
    if(choices.hidden) openTimer=setTimeout(()=>paint(true),135);
  });
  el.addEventListener('pointerleave', e => {
    if(e.pointerType==='touch') return;
    clear();
    if(!pinned) closeTimer=setTimeout(()=>{
      if(!choices.contains(root.activeElement)) paint(false);
    },260);
  });
  stone.addEventListener('click', () => {
    clear();
    if(pinned) close();
    else {pinned=true;paint(true)}
  });
  root.addEventListener('focusout', e => {
    if(!e.relatedTarget || !root.contains(e.relatedTarget)) close();
  });
  root.addEventListener('keydown', e => {
    if(e.key==='Escape' && !choices.hidden){e.preventDefault();close();stone.focus()}
  });
  choices.addEventListener('click', e => {
    const name=e.target?.dataset?.test;
    if(!name) return;
    status.textContent=name+' icon selected in the test. No Crystal command ran.';
    close();stone.focus();
  });
  document.body.append(el);
})();
