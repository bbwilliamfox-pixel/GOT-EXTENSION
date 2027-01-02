# Crystal Disposable Update Widget Lab — experimental only

This is a separate modified Violentmonkey MV2 browser extension, not a `.user.js` file and not an importable Violentmonkey backup. Do not overwrite or remove your existing manager. It is scoped to example.com and the fixed public disposable test update channel. It prepackages a harmless 0.0.1 marker; the widget button uses the native updater to fetch the exact approved 0.0.3 package and retains the synthetic setting. No account data, arbitrary remote commands, broad host scope, or production release. Desktop Firefox MV2 with a local synthetic TLS fixture passed the native button test; physical Orion import and execution have not been verified.

Download the ZIP and use Orion's browser-level Extensions → + → file-based installation. It cannot install into Violentmonkey. Disable the previous disposable test userscript only to avoid duplicate markers; leave normal scripts untouched. After installation, open https://example.com/ and press Update Crystal test. If Orion rejects the package, stop. 

Upstream: https://github.com/violentmonkey/violentmonkey/tree/26ed29bfe11fbd918aa4e286e1303b8f6f91b7e9 (MIT license included in ZIP). ZIP SHA-256: baa4e4b1533f4d49a28ce66a24229f1892b866730fb7ee73e972c43ca54fe5b6.
