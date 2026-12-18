// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.1.0
// @description  Larger ChatGPT dictation control and optional experimental keyboard-focus prevention for Quest Firefox.
// @author       GOT-EXTENSION
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @updateURL    https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window.self) return;
  const PREFIX = 'quest-chatgpt-enhancer';
  const DEFAULTS = { size: 92, suppressKeyboard: false };
  const read = (k) => {
    try { return typeof GM_getValue === 'function' ? GM_getValue(k, DEFAULTS[k]) : DEFAULTS[k]; }
    catch { return DEFAULTS[k]; }
  };
  const write = (k, v) => {
    try { if (typeof GM_setValue === 'function') GM_setValue(k, v); }
    catch (err) { console.warn('[Quest Enhancer] Settings could not be saved:', err); }
  };
  const config = {
    size: Math.max(44, Math.min(120, Number(read('size')) || DEFAULTS.size)),
    suppressKeyboard: Boolean(read('suppressKeyboard')),
  };

  // Intentionally restricted to recognizable ChatGPT dictation button labels.
  // It does not replace or automate ChatGPT microphone capture.
  const words = /dictat(e|ion)|voice input|speech.to.text|start dictation|microphone/i;
  const excluded = /voice mode|start voice|end voice|stop voice|audio playback|read aloud/i;
  const candidateButtons = () => document.querySelectorAll('button, [role="button"]');
  const isDictation = (el) => {
    if (!el || !el.isConnected) return false;
    const attrs = [el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('data-testid'),
      el.getAttribute('data-state'), el.textContent?.slice(0, 80)].filter(Boolean).join(' ');
    if (excluded.test(attrs)) return false;
    return words.test(attrs);
  };
  const style = document.createElement('style');
  style.id = `${PREFIX}-style`;
  document.documentElement.appendChild(style);
  const refreshStyle = () => {
    style.textContent = `
      button[data-${PREFIX}="mic"], [role="button"][data-${PREFIX}="mic"] {
        min-width: ${config.size}px !important;
        min-height: ${config.size}px !important;
        width: ${config.size}px !important;
        height: ${config.size}px !important;
        flex-shrink: 0 !important;
        border-radius: 9999px !important;
        touch-action: manipulation !important;
      }
      [data-${PREFIX}="mic"] svg {
        width: ${Math.round(config.size * 0.43)}px !important;
        height: ${Math.round(config.size * 0.43)}px !important;
      }
    `;
  };
  refreshStyle();
  let scanQueued = false;
  const scan = () => {
    scanQueued = false;
    for (const b of candidateButtons()) {
      const isTarget = isDictation(b);
      if (isTarget) b.setAttribute(`data-${PREFIX}`, 'mic');
      else if (b.hasAttribute(`data-${PREFIX}`)) b.removeAttribute(`data-${PREFIX}`);
    }
  };
  const scheduleScan = () => {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(scan);
  };
  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.body, { childList: true, subtree: true,
    attributes: true, attributeFilter: ['aria-label', 'title', 'data-testid'] });
  scheduleScan();

  // Experimental: blur the composer only when the dictation button is pressed.
  // Quest's OS keyboard may still open. Do not cancel the microphone event.
  document.addEventListener('pointerdown', (event) => {
    if (!config.suppressKeyboard) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('button, [role="button"]');
    if (!button || !isDictation(button)) return;
    const focus = document.activeElement;
    if (focus instanceof HTMLElement && focus !== button &&
        (focus.matches('textarea,input,[contenteditable="true"],[role="textbox"]') ||
         focus.closest('[contenteditable="true"]'))) {
      focus.blur();
    }
  }, true);

  const register = typeof GM_registerMenuCommand === 'function' ? GM_registerMenuCommand : null;
  if (register) {
    register('Quest Enhancer: change microphone size', () => {
      const response = prompt('Microphone diameter (44–120 pixels)', String(config.size));
      if (response === null) return;
      const size = Number(response);
      if (!Number.isFinite(size) || size < 44 || size > 120) {
        alert('Enter a number between 44 and 120.'); return;
      }
      config.size = Math.round(size);
      write('size', config.size);
      refreshStyle();
    });
    register('Quest Enhancer: keyboard suppression ' + (config.suppressKeyboard ? 'ON' : 'OFF'), () => {
      config.suppressKeyboard = !config.suppressKeyboard;
      write('suppressKeyboard', config.suppressKeyboard);
      alert('Experimental keyboard suppression is now ' + (config.suppressKeyboard ? 'ON' : 'OFF') + '. Reopen the Violentmonkey menu to see the refreshed status.');
    });
  }
})();