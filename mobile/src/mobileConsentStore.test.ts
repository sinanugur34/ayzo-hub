import assert from "node:assert/strict";
import test from "node:test";
import { createMobileConsentStore, MOBILE_CONSENT_KEY } from "./mobileConsentStore";

test("blocked storage never grants optional analytics", () => {
  const store = createMobileConsentStore(() => { throw Error("blocked"); });
  assert.equal(store.read(), null);
  assert.deepEqual(store.write("granted"), { effective: "denied", persisted: false });
  assert.equal(store.read(), "denied");
});

test("withdrawal stops session analytics even if the old grant remains stored", () => {
  const store = createMobileConsentStore(() => ({
    getItem: () => "granted",
    setItem: () => { throw Error("read-only"); },
  }));
  assert.equal(store.read(), "granted");
  assert.deepEqual(store.write("denied"), { effective: "denied", persisted: false });
  assert.equal(store.read(), "denied");
});

test("successful preference changes read back exact storage", () => {
  const values = new Map<string, string>();
  const store = createMobileConsentStore(() => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  }));
  assert.deepEqual(store.write("granted"), { effective: "granted", persisted: true });
  assert.equal(values.get(MOBILE_CONSENT_KEY), "granted");
  assert.deepEqual(store.write("denied"), { effective: "denied", persisted: true });
});
