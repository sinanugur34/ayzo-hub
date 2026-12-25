/* global document, fetch, AbortSignal */
const network = document.getElementById("network");
const address = document.getElementById("address");
const key = document.getElementById("key");
const confirm = document.getElementById("confirm");
const analyze = document.getElementById("analyze");
const status = document.getElementById("status");
const result = document.getElementById("result");
const origin = "https://app.ayzo.io";
let loaded = false;
let busy = false;

async function boundedJson(response, max) {
  if (!response.body) throw Error("No response.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) throw Error("Response too large.");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
}
async function catalog() {
  try {
    const response = await fetch(origin + "/api/public/plans", { redirect: "error", cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw Error("Catalog unavailable.");
    const body = await boundedJson(response, 256000);
    if (!Array.isArray(body.liveNetworks) || body.liveNetworks.length !== body.liveNetworkCount || body.liveNetworks.length > 100) throw Error("Catalog unavailable.");
    for (const entry of body.liveNetworks) {
      if (typeof entry.id !== "string" || !/^[a-z0-9-]{1,32}$/.test(entry.id)) throw Error("Invalid network.");
      const option = document.createElement("option");
      option.value = entry.id;
      option.textContent = entry.id;
      network.appendChild(option);
    }
    loaded = true;
    network.disabled = false;
    analyze.disabled = false;
  } catch { status.textContent = "Catalog unavailable. Open AYZO Hub manually."; }
}
analyze.addEventListener("click", async () => {
  if (!loaded || busy || !confirm.checked || !/^ayzo_live_[A-Za-z0-9_-]{43}$/.test(key.value) || !/^[A-Za-z0-9._:+/=-]{1,200}$/.test(address.value.trim())) {
    status.textContent = "Provide a valid key/address and confirm quota use."; return;
  }
  busy = true; analyze.disabled = true; confirm.checked = false; result.textContent = "";
  const apiKey = key.value;
  const subject = address.value.trim();
  const selected = network.value;
  key.value = ""; address.value = ""; status.textContent = "Analyzing...";
  try {
    const response = await fetch(origin + "/api/v1/intelligence", {
      method: "POST", redirect: "error", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(120000),
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ network: selected, address: subject })
    });
    if (!response.ok) { status.textContent = "AYZO API HTTP " + response.status + ". No automatic retry."; return; }
    const data = await boundedJson(response, 2 * 1024 * 1024);
    if (!data || typeof data !== "object") throw Error("Unexpected response.");
    const coverage = ["full","partial","limited","unavailable"].includes(data.coverage) ? data.coverage : "not reported";
    result.textContent = JSON.stringify({network:selected,coverage,quota:data.api?.quota ?? null}, null, 2);
    status.textContent = "Analysis returned. Bounded evidence, not a safety verdict.";
  } catch { status.textContent = "Outcome unavailable. Quota may have been used; do not retry automatically."; }
  finally { busy = false; analyze.disabled = false; }
});
void catalog();
