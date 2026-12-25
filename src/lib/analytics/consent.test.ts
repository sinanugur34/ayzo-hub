import assert from "node:assert/strict";
import test from "node:test";
import { ANALYTICS_CONSENT_KEY, readAnalyticsConsent, persistAnalyticsConsent } from "./consent";

test("no analytics consent is inferred from absent or unexpected preferences", () => {
  for (const value of [null, "", "true", "unknown"]) {
    assert.equal(readAnalyticsConsent({ getItem: () => value }), null);
  }
  assert.equal(readAnalyticsConsent({ getItem: () => { throw new Error("blocked"); } }), null);
});

test("acceptance can be withdrawn and stored preferences can be read again", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  assert.equal(persistAnalyticsConsent(storage, "granted"), true);
  assert.equal(readAnalyticsConsent(storage), "granted");
  assert.equal(persistAnalyticsConsent(storage, "denied"), true);
  assert.equal(values.get(ANALYTICS_CONSENT_KEY), "denied");
  assert.equal(readAnalyticsConsent(storage), "denied");
});

test("failed or silently ignored writes are not treated as saved consent", () => {
  assert.equal(persistAnalyticsConsent({
    getItem: () => null,
    setItem: () => { throw new Error("blocked"); },
  }, "granted"), false);
  assert.equal(persistAnalyticsConsent({
    getItem: () => null,
    setItem: () => undefined,
  }, "granted"), false);
});
