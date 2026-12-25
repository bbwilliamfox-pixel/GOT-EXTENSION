# Crystal Beta Mailbox 0.18.2-beta.8

[Install pinned beta.8](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/6742c4d48959a9bd6e09a85aecac50b80e1a5345/Crystal-Mailbox-Beta/0.18.2-beta.8/Crystal-Beta.user.js)

This generic, opt-in shortcut extends the previously published beta.7 Crystal widget. It does not create a mailbox server, read conversations automatically, or contain a configured mailbox address, personal access key, or GitHub token.

1. In your userscript manager (e.g. Violentmonkey), disable the existing Crystal core without deleting it. Keep only one Crystal core enabled.
2. Open the pinned installer above and confirm installation. The new script has separate identity; old settings stay with the old script.
3. Refresh ChatGPT. Select **Mailbox**, enter your own configured HTTPS Worker address (for example `https://your-worker.your-account.workers.dev/`), then select Mailbox again to open it. Only a bare HTTPS `workers.dev` origin is accepted; never enter a key, password, path, query or fragment in this prompt.
4. Use your secure portal's own separate login to send or receive explicitly. To change or clear the address, use Violentmonkey menu **Configure Mailbox address**. Leave blank to clear.
5. Roll back by disabling this new script and restoring your original Crystal beta.7. The prior pinned installer remains [available here](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/9b829526b3f45d9b3a979f65825d725fe79c6f2d/Crystal-Continue-Beta/0.18.2-beta.7/Crystal-Beta.user.js).

## Permissions and verification
No new permissions, no cross-origin extension API. The only matched origin is chatgpt.com; existing GM grants unchanged. Configuration saves only the non-secret address in the userscript manager; the new link opens a separate tab with no opener or referrer. No auto-send, auto-check or automatic response was added. The address is visible in the link's destination on the device; it is not a credential and must not contain secrets. The link is not an authentication mechanism.

Five synthetic configuration/security tests and a real browser mock passed; physical Android/Quest install and actual userscript-manager behavior remain unverified. Use the pinned commit above rather than a changing branch. Official [Violentmonkey metadata](https://violentmonkey.github.io/api/metadata-block/) and [script creation](https://violentmonkey.github.io/guide/creating-a-userscript/) guidance.
