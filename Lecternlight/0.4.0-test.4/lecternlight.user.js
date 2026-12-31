// ==UserScript==
// @name         Lecternlight — private watch recommendation experiment
// @namespace    fox.crystal.lecternlight.experimental
// @version      0.4.0-test.4
// @match        https://www.youtube.com/*
// @match        https://youtube.com/*
// @run-at       document-start
// @inject-into  page
// @grant        none
// @noframes
// ==/UserScript==
(() => {
  'use strict';
  const W = window;
  if (W.top !== W || !['www.youtube.com','youtube.com'].includes(location.hostname)) return;
  const marker = Symbol.for('crystal.lecternlight.data-budget.0.4');
  if (W[marker]) return;
  Object.defineProperty(W, marker, {value:true});
  const LIMIT = 9;
  const ENABLE_PRECONNECT = false; // opt-in only: benefit unverified
  const ENABLE_PARSE_FALLBACK = false; // opt-in only: global hook and route ambiguity
  // Optional connection hint: only an exact CDN origin already supplied by
  // the native player for the currently selected video. No speculative media.
  const hinted = new Set();
  function warm(data) {
    try {
      if (location.pathname !== '/watch' || data?.playabilityStatus?.status !== 'OK' ||
          data?.videoDetails?.videoId !== new URL(location.href).searchParams.get('v')) return;
      const streams = data.streamingData;
      const formats = [...(streams?.formats || []), ...(streams?.adaptiveFormats || [])];
      const raw = formats.find(f => typeof f?.url === 'string')?.url;
      if (!raw || !W.document?.head) return;
      const u = new URL(raw);
      if (u.protocol !== 'https:' || !u.hostname.endsWith('.googlevideo.com') || u.port || u.username || u.password) return;
      if (hinted.has(u.origin) || hinted.size >= 4) return;
      if ([...document.querySelectorAll('link[rel="preconnect"]')].some(l => l.href === u.origin + '/')) return;
      const link = document.createElement('link');
      link.rel = 'preconnect'; link.href = u.origin; link.crossOrigin = 'anonymous';
      document.head.appendChild(link); hinted.add(u.origin);
    } catch (_) {}
  }
  // A bounded hint, not a replacement for native media selection.
  function player(data) { if (ENABLE_PRECONNECT) warm(data); return data; }
  const isVideo = x => Boolean(x?.videoRenderer?.videoId ||
    (x?.lockupViewModel?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO' && x.lockupViewModel.contentId));
  const isCard = x => isVideo(x?.richItemRenderer?.content);
  // A hard cap, not a pagination emulator. Leave unknown shelves and metadata alone.
  function home(data) {
    const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs;
    if (!Array.isArray(tabs)) return;
    const selected = tabs.filter(x => x?.tabRenderer?.selected === true);
    if (selected.length !== 1) return;
    const grid = selected[0].tabRenderer.content?.richGridRenderer;
    if (!Array.isArray(grid?.contents)) return;
    if (grid.contents.filter(isCard).length < LIMIT) return;
    // Do not remove unknown shelves; preserve native layout and metadata.
    let count = 0;
    grid.contents = grid.contents.filter(x => {
      if (x?.continuationItemRenderer) return false;
      return !isCard(x) || ++count <= LIMIT;
    });
  }
  // Scope only the desktop watch-next feed. Primary results, current playlist,
  // description, comments, live chat and native media remain untouched.
  const REC_TYPES = new Set(['compactVideoRenderer','compactAutoplayRenderer',
    'compactRadioRenderer','compactPlaylistRenderer','videoRenderer',
    'relatedChipCloudRenderer','continuationItemRenderer','continuationItemViewModel']);
  const REC_LOCKUPS = new Set(['LOCKUP_CONTENT_TYPE_VIDEO','LOCKUP_CONTENT_TYPE_PLAYLIST',
    'LOCKUP_CONTENT_TYPE_SHORT','LOCKUP_CONTENT_TYPE_MOVIE']);
  function knownRecommendation(x) {
    if (!x || typeof x !== 'object') return false;
    if (Object.keys(x).some(k => REC_TYPES.has(k))) return true;
    return REC_LOCKUPS.has(x.lockupViewModel?.contentType);
  }
  function pruneList(items, depth = 0) {
    if (!Array.isArray(items)) return items;
    return items.filter(x => {
      if (knownRecommendation(x)) return false;
      if (knownRecommendation(x?.richItemRenderer?.content)) return false;
      // Source-backed ItemSection wrapper inside this exact secondary feed.
      const section = x?.itemSectionRenderer;
      if (section && Array.isArray(section.contents) && depth < 3) {
        const before = section.contents.length;
        section.contents = pruneList(section.contents, depth + 1);
        if (section.targetId === 'watch-next-feed' || section.sectionIdentifier === 'watch-next-feed' ||
            section.contents.length !== before) delete section.continuations;
      }
      return true; // unknown structures pass through
    });
  }
  function watch(data) {
    try {
      const secondary = data?.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults;
      if (Array.isArray(secondary?.results)) {
        secondary.results = pruneList(secondary.results);
        delete secondary.continuations;
      }
      // Only the explicitly identified recommendation target; never comment,
      // playlist, or ambiguous continuation responses.
      for (const name of ['onResponseReceivedEndpoints','onResponseReceivedActions','onResponseReceivedCommands']) {
        const actions = data?.[name];
        if (!Array.isArray(actions)) continue;
        for (const node of actions) {
          for (const key of ['appendContinuationItemsAction','reloadContinuationItemsCommand']) {
            const action = node?.[key];
            if ((action?.targetId === 'watch-next-feed' || action?.target === 'watch-next-feed') &&
                Array.isArray(action.continuationItems)) action.continuationItems = [];
          }
        }
      }
    } catch (_) { /* immutable/unrecognized native data passes through */ }
    return data;
  }
  function edit(data, route) {
    try { if (route === '/') home(data); else if (route === '/watch') watch(data); }
    catch (_) { /* unknown or immutable data: preserve native behavior */ }
    return data;
  }
  // Initial page assignment. Do not replace existing accessor/non-configurable property.
  try {
    const d = Object.getOwnPropertyDescriptor(W,'ytInitialData');
    if (!d || ('value' in d && d.configurable && d.writable)) {
      let value = edit(d?.value, location.pathname);
      Object.defineProperty(W,'ytInitialData', {configurable:true, enumerable:d?.enumerable ?? true,
        get(){return value;}, set(next){value=edit(next,location.pathname);}});
    }
  } catch (_) {}
  let navigationEpoch = 0;
  W.addEventListener?.('yt-navigate-start', () => { navigationEpoch++; }, true);
  // Handle JSON decoding without cloning or reserializing network responses.
  // Capture the route at invocation; if navigation changed, leave result unchanged.
  try {
    const original = Response.prototype.json;
    Response.prototype.json = new Proxy(original,{apply(target, receiver, args){
      const result = Reflect.apply(target,receiver,args);
      let url; try {url = new URL(receiver.url);} catch (_) {return result;}
      const route = location.pathname;
      const href = location.href;
      const epoch = navigationEpoch;
      if (ENABLE_PRECONNECT && url.origin === location.origin && route === '/watch' && url.pathname === '/youtubei/v1/player')
        return result.then(data => navigationEpoch === epoch && location.href === href ? player(data) : data);
      if (url.origin !== location.origin) return result;
      // A next response may begin before the URL changes from Home to Watch.
      // Exact watch data/target identity is stronger than the old location gate.
      if (url.pathname === '/youtubei/v1/next') return result.then(watch);
      if (route === '/' && url.pathname === '/youtubei/v1/browse')
        return result.then(data => navigationEpoch === epoch && location.href === href && location.pathname === route ? edit(data,route) : data);
      return result;
    }});
  } catch (_) {}
  // Some native paths consume response text through JSON.parse. Fast string/route guard.
  try {
    if (ENABLE_PARSE_FALLBACK) JSON.parse = new Proxy(JSON.parse,{apply(target, receiver, args){
      const data = Reflect.apply(target,receiver,args);
      const text = args[0], route = location.pathname;
      if (typeof text !== 'string' || args.length > 1 && typeof args[1] === 'function') return data;
      if (route === '/' && text.includes('"twoColumnBrowseResultsRenderer"') && text.includes('"richGridRenderer"')) return edit(data,route);
      if (route === '/watch' && text.includes('"streamingData"') && text.includes('"videoDetails"')) player(data);
      if (route === '/watch' && text.includes('"twoColumnWatchNextResults"') && text.includes('"secondaryResults"')) return edit(data,route);
      return data;
    }});
  } catch (_) {}
})();
