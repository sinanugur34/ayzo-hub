# Private research-to-Hub analysis handoff

This is a first-party browser-to-browser handoff, not a share link or verified on-chain finding. It avoids putting the user's research subject into URL query parameters or fragments, clipboard, analytics payloads, persistent storage, or server request logs during transfer.

## Marketing integration (not yet deployed)

Only the exact origin `https://ayzo.io` is permitted to send. The receiving Hub must be deployed first. Invoke the following from an explicit click in the marketing tool after the user chooses a network and address. Do not log the subject, add it to the link or send it to analytics. Do not use this with arbitrary external URLs.

```js
function openAyzoAnalysis(network, address) {
  const hub = "https://app.ayzo.io";
  const popup = window.open(hub + "/?source=seo&handoff=1", "_blank");
  if (!popup) {
    return false; // Show the existing manual link and paste instructions.
  }

  let sent = false;
  function cleanup() {
    clearTimeout(timeout);
    window.removeEventListener("message", receive);
  }
  function receive(event) {
    if (event.origin !== hub || event.source !== popup) return;
    if (event.data?.type === "ayzo:analysis-handoff:ready:v1" && !sent) {
      sent = true;
      popup.postMessage({
        type: "ayzo:analysis-handoff:subject:v1",
        network,
        address
      }, hub);
    }
    if (event.data?.type === "ayzo:analysis-handoff:received:v1") {
      cleanup(); // Delivered only; the user still decides whether to import.
    }
  }
  const timeout = setTimeout(cleanup, 30_000);
  window.addEventListener("message", receive);
  return true;
}
```

The handoff requires an opener relationship; do not add `noopener` to this specific trusted first-party popup. If browser policy or cross-origin opener policy severs that relationship, or the popup is blocked, manual analysis remains available. Do not weaken browser security headers to make the handoff work. All other external links should retain their existing opener protections.

The receiver validates exact origin and source, message type, supported live network and a bounded address envelope. It accepts at most one valid message per mounted opt-in page within 15 seconds of initialization. It displays a review prompt. Only Import triggers normal address detection; Analyze remains a separate explicit action. This is transport validation, not proof that the supplied address is a valid on-chain address.

## Release acceptance

- Verify popup handoff from the actual marketing domain on desktop and mobile; preserve case-sensitive addresses.
- Check that URL, referrer, analytics and browser storage contain no handoff address; no provider request before Import.
- Verify Dismiss and blocked-popup fallback; ensure a manually entered address is not overwritten without clicking Replace.
- Test unknown or development network, unrelated origins and windows, duplicate or malformed messages.
- Test normal network detection, quota enforcement and manual submission after Import; no automatic paid analysis.
- Preview environments must not be substituted into the production sender until separately authorized and tested.
- The marketing-site sender code still needs to be installed and reviewed in its own source. This repository change is the receiver and protocol only.
