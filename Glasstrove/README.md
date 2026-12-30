# Glasstrove · TikTok side console beta

[Install pinned 0.1.0-beta.5](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/93286b153bd683244b5c66a6dc4230b1e426cd2b/Glasstrove/0.1.0-beta.5/glasstrove.user.js) in a compatible userscript manager. Disable overlapping releases and reload TikTok.  

## How to use
- **Discovery:** open a recognized Explore, Search, or profile grid. Choose Collect loaded into playlist, scroll normally, and repeat. Up to 300 unique canonical loaded links; previous/next/open navigate within TikTok. Sort/filter by available duration, views, likes, creator and caption. Unknown metadata stays unknown; no full-profile or live-trend claim.
- **Library:** searchable local records, tags, collections, study and watch-later queues, optional watch history off by default, selected TXT/JSON export and bounded local import.
- **Viewing:** source-checked playback, rate, volume, seek, A–B repeat, no replay, fit, timestamps, fullscreen and PiP where supported. Speed/volume persistence is opt-in.
- **Feed:** Following link and local keyword/creator/duration/LIVE/sponsored flags. Not interested requests the verified video's native three-dot menu. A second explicit press applies only a unique visibly scoped exact native item; if ownership cannot be established use the native item manually. No automatic account changes or network blocking.
- **Settings:** choose side, width, large touch targets, starting section and whether to remember open state. Move remains available; the panel scrolls independently of the website. Disable until reload restores owned modifications where the exact media source still matches.
- **Study/Collect:** existing local notes, partial visible caption cue capture, explicit Posts/Liked/Saved collection retained.

## Evidence
30 core/library/shell tests and 11 view/feed fixtures passed. Rendered synthetic Chrome Explore fixture verified 3 unique canonical links from 4 links plus unrelated navigation, duplicate exclusion, playlist persistence, repeated collection, left/right dock and independent panel scroll. Open-state persistence verified across reload. Native feedback tested against synthetic unique and ambiguous scoped menu controls, not a logged-in TikTok session. Live TikTok and actual physical-device compatibility remain unverified. No measured site speedup or complete feed/creator coverage, audio transcription, ad blocking, automated account engagement, remote code, background network or automatic tab discarding.

Rollback: [0.1.0-beta.4](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/3302fe6fe7d09c563592677a57b8799417cd6b08/Glasstrove/0.1.0-beta.4/glasstrove.user.js). Keep older editions archived. Do not run both versions at once.

<details><summary>Previous beta.4 guide</summary>

# Glasstrove · TikTok power-user beta

[Install pinned 0.1.0-beta.4 userscript](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/3302fe6fe7d09c563592677a57b8799417cd6b08/Glasstrove/0.1.0-beta.4/glasstrove.user.js) in a compatible userscript manager such as Violentmonkey. Reload TikTok and open the Glasstrove launcher. This is a separate opt-in experiment; keep the older Forager collector as a fallback, and disable overlapping scripts during testing.

- **Move:** drag the dedicated Move button to reposition the widget, or tap it for arrow buttons. On a keyboard, focus Move and use arrow keys. When Move is open, the larger study panel temporarily hides and Done restores it. Auto selects the least-overlapping viewport position. The widget remains fixed even when content fills the screen; internal panel scrolling is isolated. Position is stored locally independently of notes. Explicit manual placement may overlap native controls; use Auto to undo.
- **Study:** identify one visible video and associate a local note with its canonical source. Keep + note saves it; Exclude locally removes it from the exported collection without modifying TikTok. Save visible cue captures only an available displayed timed caption cue, not a complete transcript. Visible Sponsored/LIVE labels are observations, not ad filtering.
- **Collect:** select the visible creator Posts, Liked or Saved tab in TikTok; Start and scroll normally to load more observed links. Pause, resume, or Stop as needed. Personal Liked/Saved may contain other creators. The selected grid is checked, tab changes stop the job, the limit is up to 300, and no-progress is not a complete-profile guarantee.
- **Discover:** review the locally collected sources, filter export scope, export links (TXT) or structured local records (JSON). It is not a live hashtag search service. Export the link packet to your separate transcript processor if desired.
- **Quiet current:** hide recognized optional content only; no network/ad-blocking claim. Disable until reload removes our UI and restores owned modifications on the same recognized source.
- Other buttons control native speed, seek, mute, pause and fullscreen when a unique source is recognized. No auto-like/follow or account actions.

Seventeen pure checks passed. Beta.4 fixes the reported beta.3 scroll-flow fallback when no collision-free placement exists. A full-viewport synthetic fixture reproduced the previous relative positioning, then verified a fixed dock, upward movement, separate `Move` panel, page scroll 1232→0 with identical manual dock coordinates, scroll within study panel 0→218 while page stayed at 0, no scroll chaining at its bottom, Auto reset. The beta.3 Move control was tested in a rendered desktop synthetic browser: directional movement, drag, stored position after page reload, Auto reset, unchanged draft and disable. Earlier beta.2 selected rendered desktop synthetic operations passed; profile Liked, pause/resume, tab change stop, Saved collection and saved-only packet were tested with synthetic fixtures. Actual TikTok and physical Android/Quest tests pending. Full audio transcription, background data collection, live trend analytics and genuine ad/request blocking are not included. Notes and links stay in manager-local storage until explicitly exported. No remote code or background requests.

Rollback: [pinned 0.1.0-beta.2](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/6c0d02f58e734b1eee6f674efba3a1281ed250f4/Glasstrove/0.1.0-beta.2/glasstrove.user.js). Do not install both simultaneously.

Prior beta.3 had a reported positioning regression on a real device; prefer beta.4 for the corrective test. Do not run both scripts at once.


</details>
