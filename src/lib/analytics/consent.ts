export const ANALYTICS_CONSENT_KEY = "ayzo_analytics_consent";
export const ANALYTICS_SESSION_KEY = "ayzo_product_analytics_session_v1";
export const GA_ID = "G-FHVK63YV5E";
export const GA_DISABLE_KEY = `ga-disable-${GA_ID}` as const;

export type AnalyticsConsent = "granted" | "denied" | null;

type ConsentStorage = Pick<Storage, "getItem" | "setItem">;

export function readAnalyticsConsent(storage: Pick<Storage, "getItem">): AnalyticsConsent {
  try {
    const value = storage.getItem(ANALYTICS_CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function persistAnalyticsConsent(storage: ConsentStorage, value: "granted" | "denied"): boolean {
  try {
    storage.setItem(ANALYTICS_CONSENT_KEY, value);
    return readAnalyticsConsent(storage) === value;
  } catch {
    return false;
  }
}

type AnalyticsWindow = Window & Partial<Record<typeof GA_DISABLE_KEY, boolean>>;

export function setAnalyticsDisabled(disabled: boolean): void {
  if (typeof window !== "undefined") {
    (window as AnalyticsWindow)[GA_DISABLE_KEY] = disabled;
  }
}

export function isAnalyticsDisabled(): boolean {
  return typeof window === "undefined" || (window as AnalyticsWindow)[GA_DISABLE_KEY] === true;
}
