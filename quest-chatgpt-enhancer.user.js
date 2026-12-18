// ==UserScript==
// @name         Quest ChatGPT Enhancer
// @namespace    https://github.com/bbwilliamfox-pixel/GOT-EXTENSION
// @version      0.7.2
// @description  Recovery release; native ChatGPT interface preserved.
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
(()=>{'use strict';if(window.top!==window.self)return;GM_registerMenuCommand('QE 0.7.2 — native recovery',()=>alert('QE 0.7.2: native layout and keyboard untouched. Enhanced controls temporarily disabled.'));})();
