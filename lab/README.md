# Engineering laboratory
Stable main stays at recovery 0.7.2. No experimental automatic updates.
Research: Zeller and Hildebrandt, Simplifying and Isolating Failure-Inducing Input (2002), https://www.st.cs.uni-saarland.de/publications/details/zeller-tse-2002/ : minimize reproducible failures, vary one factor, distinguish unresolved outcomes. 
Reference audit queue (not yet audited): https://gitlab.com/kudoai/chatgpt-js ; https://github.com/adamlui/chatgpt-widescreen ; https://github.com/sukhoi191/chatgpt-cleanup ; https://github.com/jsmlabs/UltraWide-ChatGPT ; https://github.com/violentmonkey/violentmonkey . Record exact revisions and licenses before reuse.
Browser references: https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport ; https://playwright.dev/docs/browsers .
Acceptance gates: native keyboard and controls unchanged; no synthetic clicks; no form resizing; unknown DOM fails closed; duplicate execution harmless; navigation and zoom tested; no chat text in diagnostics. Firefox fixtures are not Quest device certification. Do not weaken tests to pass. No promotion without review and device verification.
Known failures: detached top buttons, collapsed composer, missing keyboard, failed send, uncertain automatic update. Causes not established by screenshot alone.
