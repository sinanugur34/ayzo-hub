export type MobileConsent = "granted" | "denied" | null;
export const MOBILE_CONSENT_KEY = "ayzo:mobile:analytics-consent:v1";

export function createMobileConsentStore(storage: () => Pick<Storage, "getItem" | "setItem">) {
  let sessionOverride: MobileConsent = null;
  function read(): MobileConsent {
    if (sessionOverride !== null) return sessionOverride;
    try {
      const value = storage().getItem(MOBILE_CONSENT_KEY);
      return value === "granted" || value === "denied" ? value : null;
    } catch { return null; }
  }
  function write(choice: Exclude<MobileConsent, null>) {
    // Stop optional JS events immediately, even if a previously stored grant cannot be removed.
    sessionOverride = "denied";
    let persisted = false;
    try {
      const target = storage();
      target.setItem(MOBILE_CONSENT_KEY, choice);
      persisted = target.getItem(MOBILE_CONSENT_KEY) === choice;
    } catch { /* Storage may be blocked. */ }
    const effective = choice === "granted" && persisted ? "granted" : "denied";
    sessionOverride = effective;
    return { effective, persisted } as const;
  }
  return { read, write };
}
