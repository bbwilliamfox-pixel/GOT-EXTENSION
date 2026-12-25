# Crystal Mailbox beta.9 (device test candidate)

[Install beta.9](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/dfeef178153abc3091ffd60047fe551d7485f0ee/Crystal-Mailbox-Beta/0.18.2-beta.9/Crystal-Beta.user.js) · [Return to beta.8](https://raw.githubusercontent.com/bbwilliamfox-pixel/GOT-EXTENSION/6742c4d48959a9bd6e09a85aecac50b80e1a5345/Crystal-Mailbox-Beta/0.18.2-beta.8/Crystal-Beta.user.js)

Requires a compatible userscript manager on chatgpt.com and an already configured compatible private mailbox Worker. This is not a general hosted mailbox service. No owner URL or access key is included. Browser simulation and live unauthenticated portal checks passed; the actual Android userscript environment remains unverified.

1. Disable beta.8 without deleting it. Install beta.9 as a separate script, then enable and reload ChatGPT.
2. Open Crystal Mailbox, enter the exact HTTPS origin of your own Worker, and use Pair device. Compare the displayed fingerprint at the mailbox's owner portal. Sign in there with your mailbox-specific key, approve the matching device, return to the widget, and select Check sign-in.
3. Send and Receive are manual. Reopen ChatGPT and confirm the widget still works. Never enter the GitHub token in the widget. For sensitive messages use the separate secure portal. Do not sync the device credential into untrusted browser profiles.
4. Use Sign out to revoke access, or revoke the fingerprint from the owner portal. Browser storage or credential expiry may necessitate a new setup. If the candidate fails, disable it, reenable beta.8 and reload; the original separate portal remains available.

No automatic polling, AI replies, injection of mailbox content into prompts, or changes to the previously working release. The release is explicitly a device-test candidate.
