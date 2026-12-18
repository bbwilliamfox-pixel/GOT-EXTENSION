# Phase II: source observations
Reviewed source excerpts 2026-12-18; exact upstream revisions and licenses not established, no upstream code copied.
- https://greasyfork.org/en/scripts/557270-ultrawide-chatgpt/code lines 1103–1153, 8628–8650, 8795–8909: generation guards reject stale callbacks; selector health counts visible candidates; observers reattach when document nodes change; distinguish own mutations from external changes. Adopt principles, not implementation.
- https://greasyfork.org/en/scripts/580633-chatgpt-fullwidth/code lines 683–707: reinsert controls after SPA changes; theme updates separated. Avoid global polling and duplicate controls.
- https://violentmonkey.github.io/guide/observing-dom/ : observe dynamic DOM, disconnect when no longer needed. Use native API rather than adding dependency.
- https://github.com/kudoai/chatgpt.js/ : archived, moved to GitLab; library integration deferred pending source and license audit.
Design decision: first build read-only candidate detection. Require exactly one visible editor, associated form, and exact semantic control identity. Never infer send from generic submit or voice button. Unknown or ambiguous states return no target. No geometry modifications or keyboard changes. 
Update manager source audit still pending. CI results not yet verified.