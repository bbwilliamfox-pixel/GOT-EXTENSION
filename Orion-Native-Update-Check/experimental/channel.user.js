// ==UserScript==
// @name Crystal Native Update Check (disposable)
// @namespace crystal.native.update.check.20270101
// @version 0.0.1
// @description Harmless example.com-only native update fixture.
// @match https://example.com/
// @grant GM_getValue
// @grant GM_setValue
// @run-at document-idle
// @noframes
// @updateURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Orion-Native-Update-Check/experimental/channel.user.js
// @downloadURL https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/Orion-Native-Update-Check/experimental/channel.user.js
// ==/UserScript==
(() => {
  'use strict';
  if (location.origin !== 'https://example.com' || location.pathname !== '/' || !document.body || document.getElementById('crystal-native-update-check')) return;
  const key = 'disposable-canary';
  const expected = 'crystal-test-setting';
  if (GM_getValue(key, null) === null) GM_setValue(key, expected);
  const retained = GM_getValue(key, null) === expected;
  const marker = document.createElement('p');
  marker.id = 'crystal-native-update-check';
  marker.setAttribute?.('role','status');
  marker.textContent = 'Crystal update test 0.0.1 · ' + (retained ? 'setting retained' : 'setting missing');
  marker.style.cssText = 'position:fixed;bottom:12px;left:12px;padding:10px;background:#163b2e;color:white;border-radius:8px;z-index:9999;font:16px system-ui';
  document.body.append(marker);
})();
