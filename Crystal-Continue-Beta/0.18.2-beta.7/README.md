# Crystal Beta 0.18.2-beta.7 — manual Continue

Opt-in build based on the public timer beta.6 (blob 90f82fe6a8b8b698cd10413f0a0a8512977fb678). The collapsed movable Crystal widget displays a new Continue button. One deliberate press submits the literal text `Continue` to the current ChatGPT conversation using its existing editor and send control. No loop starts, no repeat, no automatic send on load. Existing drafts, recognized attachments, generating responses, other active loops, detected host blocks and navigation are guarded. If the send control is unavailable, the typed Continue draft remains for manual review. No automatic retries of submission, new grants, settings migration, or background network requests.

Same userscript identity as timer beta.6; install explicitly, disable other Crystal cores, retain the prior installer for rollback. This is a candidate, not verified on a live ChatGPT composer, Violentmonkey, Android or Quest. Source syntax and 12 mocked handler behaviors passed; browser fixture was prepared but local Chromium executable unavailable. Attachment and native composer detection remain host-dependent.

Reproduce: `node --check Crystal-Beta.user.js && node test.cjs Crystal-Beta.user.js`. Browser fixture: `python browser-fixture.py Crystal-Beta.user.js` with a working Chromium and Playwright. SHA256 e4a001698d1833de4c27ef26d3491270ff098e9a8c6b9460bb49a0f3fc8b0d84.

Previous public timer beta.6: https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/e1a4cf294e2bcce2a9da419edae11dd3bf92f44f/Crystal-Timer-Beta/Crystal-Beta.user.js
