// ==UserScript==
// @name Crystal Radio Signal Check (disposable)
// @namespace crystal.radio.signal.check.20270101
// @version 0.0.2
// @description Harmless example.com-only native update fixture.
// @match https://example.com/
// @grant GM_getValue
// @grant GM_setValue
// @run-at document-idle
// @noframes
// @updateURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Orion-Radio-Signal-Lab/experimental/channel.user.js
// @downloadURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Orion-Radio-Signal-Lab/experimental/channel.user.js
// ==/UserScript==
(() => {
  'use strict';
  if (location.origin !== 'https://example.com' || location.pathname !== '/' || !document.body || document.getElementById('crystal-radio-signal-check')) return;
  const key = 'radio-disposable-canary';
  const expected = 'crystal-test-setting';
  // Do not create or repair the setting; this version only reads it.
  const retained = GM_getValue(key, null) === expected;
  const marker = document.createElement('p');
  marker.id = 'crystal-radio-signal-check';
  marker.setAttribute?.('role','status');
  marker.textContent = 'Crystal Radio signal test 0.0.2 · ' + (retained ? 'setting retained' : 'setting missing');
  marker.style.cssText = 'position:fixed;bottom:12px;left:12px;padding:10px;background:#163b2e;color:white;border-radius:8px;z-index:9999;font:16px system-ui';
  document.body.append(marker);
})();
