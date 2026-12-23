# Quest ChatGPT Enhancer

A lightweight [Violentmonkey](https://addons.mozilla.org/firefox/addon/violentmonkey/) userscript for ChatGPT on Fennec/Firefox running on Meta Quest.

## Install once

1. Install Violentmonkey in Fennec.
2. Open the [userscript installation link](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/main/quest-chatgpt-enhancer.user.js).
3. Confirm installation in Violentmonkey and reload ChatGPT.

If the raw URL displays text rather than offering installation, open the Violentmonkey dashboard and import the URL.

## Features (v0.1.0)

- Enlarge recognizably labeled ChatGPT **dictation** microphone buttons to **92 CSS pixels**, excluding buttons explicitly labeled Voice Mode.
- Customize size (44–120 px) through Violentmonkey's script menu.
- Optional **experimental** keyboard suppression (OFF by default): blur focused composer text fields upon microphone pointer-down without cancelling microphone activation. The Quest virtual keyboard may still appear because operating system behavior cannot be controlled by a userscript.
- No external runtime requests or telemetry. Settings stored in Violentmonkey.
- Only runs on `https://chatgpt.com/*`.

## Updating and recovery

Violentmonkey uses `@updateURL` and `@downloadURL` to check for version changes. Future releases increment `@version`. The automatic update schedule is determined by Violentmonkey; reload ChatGPT after an update. For immediate manual updating, revisit the installation link.

If something breaks, disable the script in Violentmonkey; no browser settings are permanently changed. GitHub history retains earlier versions.

## Limitations and privacy

**Not tested on Quest hardware.** ChatGPT interface changes may alter its button labels or focus behavior, requiring a new script version. Keyboard suppression is an unverified experiment and starts OFF to avoid breaking dictation. The script examines button labels and focus state to identify dictation controls but does not read or transmit conversation text.

## Crystal browser extension (separate product)

The Crystal browser extension uses the product name **Crystal**; distinguish builds by version. Crystal 0.18.1 is the existing stable source under `Crystal-Companion/`; its metadata and install URL remain unchanged. Crystal 0.18.1.3 (Committees and My Notebook) and Crystal 0.18.2-beta.1 (research-loop beta) are experimental candidates maintained separately, not updates to this repository's installed scripts. [Crystal Beta 0.18.2-beta.2 manual installer](Crystal-Beta/README.md) is available separately, without replacing the stable or Quest scripts. Do not replace an installed build or assume its saved settings migrate on a userscript name change. The Quest ChatGPT Enhancer documented above is unaffected.

**[Crystal public test builds and install instructions](Crystal-Test-Builds.md)** — timer, keyboard, recovery, hover, and previous cores.
