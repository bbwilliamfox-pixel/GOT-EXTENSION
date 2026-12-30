// ==UserScript==
// @name         Lecternlight
// @namespace    fox.crystal.lecternlight
// @version      0.2.0-beta.1
// @description  Lightweight native YouTube startup and viewing. No dashboard, background polling or account access.
// @match        https://www.youtube.com/*
// @match        https://youtube.com/*
// @run-at       document-start
// @noframes
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  if (window.top !== window || !['www.youtube.com','youtube.com'].includes(location.hostname)) return;
  if (typeof CSS === 'undefined' || !CSS.supports('content-visibility','auto') || !CSS.supports('contain-intrinsic-block-size','auto 140px')) return;
  const id = 'lecternlight-startup-v1';
  function install() {
    if (!document.documentElement || document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      /* Defer layout/paint of distant feed cards, never the navigation or player. */
      ytd-browse[page-subtype="home"]:not([hidden]) ytd-rich-grid-renderer #contents > ytd-rich-item-renderer {
        content-visibility:auto;
        contain-intrinsic-block-size:auto 280px;
      }
      /* Defer individual comment rows; retain headers, sorting and reply controls. */
      ytd-watch-flexy[video-id]:not([hidden]) ytd-comments#comments > ytd-item-section-renderer#sections > #contents > ytd-comment-thread-renderer {
        content-visibility:auto;
        contain-intrinsic-block-size:auto 140px;
      }
      /* Only secondary video cards; keep the native player's whole subtree untouched. */
      ytd-watch-flexy[video-id]:not([hidden]) ytd-watch-next-secondary-results-renderer #items > ytd-compact-video-renderer {
        content-visibility:auto;
        contain-intrinsic-block-size:auto 100px;
      }
    `;
    document.documentElement.appendChild(style);
  }
  if (document.documentElement) install();
  else document.addEventListener('DOMContentLoaded', install, {once:true});
})();
