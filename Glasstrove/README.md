# Glasstrove · TikTok beta.23

[Install pinned beta.23](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/faab8cd934783675df14ec8bd668384097f2b1c0/Glasstrove/0.1.0-beta.23/glasstrove.user.js). Replace prior version and reload.

**Right controls:** Enable Settings → Right-side touch controls, then close the main menu. Beta.22 could block its own placement checks while the settings panel occupied the target area and fail to retry. Beta.23 defers placement until the panel closes, rechecks actual hit targets, tries a measured offset and bounded alternate position, and reports detailed failures in diagnostics. Numeric speed can use a separately verified active media binding when the native account overlay is unavailable. Native account controls remain unchanged if hit verification fails. All prior toolset/menu functionality retained.

12 regression tests passed. Rendered browser fixture reproduced exact beta22 “No supported touch targets” while panel open and stale control after closing. Beta23 showed deferral; closing yielded genuine 52×52 hit-tested native More and numeric speed controls, and More opened the real fixture Not interested menu. Actual iPad installation/test not yet reported.

### Previous beta.22 (rollback)

# Glasstrove · TikTok beta.22

[Install pinned beta.22](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/074936cc8d619433b65aeae1b54507ce32a0670a/Glasstrove/0.1.0-beta.22/glasstrove.user.js). Replace earlier versions, reload TikTok.

- **Task menu:** large cards explain Transcript Vault, Find Videos, Screening Room, Profiles and Settings, with Back to tools. Advanced controls are nested instead of competing with primary actions.
- **Transcript toolset:** Save Video saves a verified link and available native cues. Queue Creator adds a verified current creator to your local queue. Vault button displays cue-bearing videos / saved video links. Download captions exports native cues only. Settings switches to Watching or Custom without discarding your custom rail.
- **Vault:** Videos, Creators, My Profile. Queue creator profiles explicitly, open them and begin Record profile while scrolling; stop and export collected link lists or available cue ZIPs. Older profile captures preserved. A saved link or creator is not a complete downloaded transcript, nor automatic whole-profile scraping.
- **Optional full-page fullscreen:** on supported browsers, tap Full screen in the menu and exit again with the same control. No native video-only fullscreen fallback, no simulated user action and no promise to hide Orion chrome.
- **Numeric speed:** real active video's adjacent preset labels at 1× are 1.5× and 0.75×. Lower/upper boundary disables target; click readback and ratechange update. Beta20 route-scoped scroll isolation retained.

**Evidence:** 11/11 regression tests. Real rendered fixture checked the Creator queue, cue count, existing beta18 Liked/Favorites, home cards/Back, nested settings, Watching and Transcript toolset switches, and supported desktop document fullscreen enter/exit. Beta21 actual numeric speed fixture passed. Device installation and iPad/Quest behavior are not reported/verified for beta.22.

### Previously released beta.21
[Install rollback beta.21](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/ca0f49366b0c27878eff6e2585b87487c6375e87/Glasstrove/0.1.0-beta.21/glasstrove.user.js)

# Glasstrove · TikTok beta.20

[Install pinned beta.20](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/1ef6e03bcff73299e7e4afd44a654542a33b3784/Glasstrove/0.1.0-beta.20/glasstrove.user.js). Disable older versions and reload the TikTok page.

**For You scroll fix:** default on, independently identifies the native snap scroller and only locks redundant outer scrolling on the recognized feed. Hides native feed scrollbar without disabling inner scrolling; oversized recognized feed/controls fitted to visible viewport. Right controls recheck geometry on bounded scroll/viewport events, stale targets fail closed. Settings → Fix extra For You scrolling toggles reversible feature. Browser fixture verified; actual iPad/Quest test pending. Other beta.19 features unchanged.

### Prior release (beta.19)

# Glasstrove · TikTok beta.19

[Install pinned beta.19](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/dd5890ddf3040a9f76c08e4be5ae18f2660db179/Glasstrove/0.1.0-beta.19/glasstrove.user.js). Replace the earlier version; do not run both.

- **Transcript Vault:** Save transcript from For You captures the verified link and available native caption cues, without adding it to the watch queue. Export TXT or ZIP; missing captions are explicitly listed. Copy earlier mixed watch-list links into the Vault only if you choose.
- **Screening Room / Find Videos:** Separate watch queue from Explore/Search, with swipe/next/previous and local removal.
- **Profiles:** Recent and pinned native profile URLs; paste a profile link, return to your own profile, or explicitly record cards while scrolling. Own Liked/Favorites/Videos and other creators' public Videos are collected separately. Stop preserves data; no full profile or full transcript guarantee. Existing beta.18 profile captures are readable from Vault.
- **Compact profile:** Optional five-column own / six-column public creator mode for supported static grids. Virtualized grids fail open; not validated against all live TikTok profile variants.
- **Touch:** Enable right-side controls in Settings; turn on Speed +/− for direct active-video rate changes. Native More and muted-only Volume/Unmute remain real. Shop hidden only when recognized, reversible.
- **Performance:** Light mode default, no automatic prefetch. Reduced redundant watch-queue filtering, preserves Discovery catalogue across tab changes, coalesces recorder mutations. Whole-device speed and native TikTok account persistence not established.

Browser fixtures verified distinct storage, ZIP manifests, prior profile data, public creator deduplication and stop, pinned/recent profile UI, six-column static fixture, Shop hiding, and active-video speed 1× → 1.25× → 1×. Actual iPad/Quest testing remains necessary.

## Previous beta.18 reference (rollback)

# Glasstrove · TikTok beta.18

[Install pinned 0.1.0-beta.18](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/610beabe35eb8e4bcaab3cea5dce31fe07c531c3/Glasstrove/0.1.0-beta.18/glasstrove.user.js) in a compatible userscript manager. Disable older versions and reload TikTok.

- **Compact quick rail:** choose controls and labels or icons in Settings. Defaults: Add to playlist, Download captions, Playlist, Settings. Add the current verified native feed post without duplicate links.
- **Profile recorder:** own-profile Record profile → scroll Videos, Liked or Favorites → Stop; Profile links exports per-tab TXT or caption ZIP, up to 900 unique URLs. No automatic transcription or network requests.\n- **Right-side touch controls:** Settings → Right-side touch controls; optional genuine 52 px native More and muted-only Volume/Unmute, and optional Captions, Speed, Playback. No simulated mouse clicks, and native Not interested remains menu-provided. Originating TikTok controls restored when switched off; real device test pending.\n- **Caption export:** adding a verified current post also stores available native text-track cues automatically. Export playlist ZIP contains one TXT per post with captured cues, all links and a manifest identifying missing captions. Optional individual TXT and combined saved-caption text remain. Completeness is not guaranteed; no speech recognition service invoked.
- **Discovery:** explicitly collect loaded Explore/Search cards, scroll and repeat; up to 300 verified canonical links. No automated scrolling, hidden requests or complete-profile claim.
- **Embedded playlist:** one official embedded player at a time, swipe/wheel/Previous/Next, optional finite auto-next. Remove deletes only the exact locally queued link and advances; last item closes. Native account actions are not simulated in the embed. Open original to visit the actual TikTok post.
- **Native Discovery queue:** select the mode in Settings and Start / resume Discovery queue. Exact canonical www.tiktok.com posts open in the same browser tab, with optional swipe/wheel or manual arrows and local Remove. Browser and TikTok determine desktop/mobile presentation; request desktop website in the browser if needed. Navigation may reload the page.
- **Genuine controls:** Heart and Not interested on native pages reveal the original native button, temporarily moving it beside the rail when location and hit testing prove it is usable, otherwise outlining it in place. Tap that real button yourself. A changed icon is not proof of saved account feedback. No automatic liking.
- **Resources:** lightweight capture mode is the default; automatic viewport fit, detail focus and distant-media observers are dormant, and idle scroll/viewport work is reduced. Explore preview pause remains available. Settings → Enable enhanced mode (reload) restores optional layout and media controls. Existing playlist data retained. No measured total CPU, network, battery or ad-blocking guarantee.
- **Library/Study/Viewing:** local records, tags, notes, selection, queues, TXT/JSON and history opt-in. Settings has redacted structural diagnostic. No hidden endpoint or new permission.

**Evidence:** beta.18 fixture verified 5 Liked + 5 Favorites unique links across virtualized cards, stop, valid ZIP and TXT; actual native More, menu-item and Unmute clicks on fixture, 52 px target and restore. Beta.17 repaired detached overlay identity, including transparent player, five cases passed. Actual Quest touch and account persistence not measured. beta.16 compared a closed-console synthetic feed with 30 identical scroll/viewport/media-event groups: 150 DOM selector calls in beta.15 versus 0 in lightweight beta.16. Caption capture, real ZIP integrity and mode switching verified in a rendered fixture. Device CPU or TikTok speed not measured. beta.15 verified a rendered fixture that automatically captured two cues on Add, then exported an actual ZIP with two links, one caption file and one missing-caption entry; ZIP integrity verified. Beta.14 pure tests and rendered fixture verify one-tap collection, duplicate refusal, individual caption TXT and queue caption TXT. Earlier regression checks passed; rendered fixtures demonstrate actual trusted native-button events rather than simulated reactions, and playlist removal advances a single embed then closes on the last item. Actual iPad/Quest account persistence, native queue swipe compatibility and total device performance remain unverified. Official player: https://developers.tiktok.com/docs/en/embed-player .

Rollback: [beta.17](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/2611f5d8be447a03c77ccb20cbfbc1e37b400f0f/Glasstrove/0.1.0-beta.17/glasstrove.user.js) · [beta.16](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/f6d46e7fea4f1ff9db429f84fafe53220fe29f82/Glasstrove/0.1.0-beta.16/glasstrove.user.js) · [beta.15](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/fe2768fbb8402b5eacf59cf29b125d794aa43322/Glasstrove/0.1.0-beta.15/glasstrove.user.js) · [beta.14](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/0d42497ec2e67901f7defe83b1b2d97e9edc64f0/Glasstrove/0.1.0-beta.14/glasstrove.user.js) · [beta.13](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/59a9b292bd694ece4575a26c4512af21045fbc76/Glasstrove/0.1.0-beta.13/glasstrove.user.js) · [beta.12](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/9a004fa0668588027c728b0cde65b09507d5a0c2/Glasstrove/0.1.0-beta.12/glasstrove.user.js) · [beta.10](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/87d181ffc3ba327c551bd34c9223ab59efad9f8b/Glasstrove/0.1.0-beta.10/glasstrove.user.js) · [beta.9](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/59f0b198c37b7056e4816ec643d9cffbf4e75b18/Glasstrove/0.1.0-beta.9/glasstrove.user.js) · [beta.8](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/db1e50e8ab60be787d80741a8078045eb054023c/Glasstrove/0.1.0-beta.8/glasstrove.user.js) · [beta.7](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/368227ef9674f1e20e666d9e3c330fd9a5e6a71a/Glasstrove/0.1.0-beta.7/glasstrove.user.js). Use only one version at a time.