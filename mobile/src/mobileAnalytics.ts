import {
  Capacitor,
  registerPlugin,
} from "@capacitor/core";

import { createMobileConsentStore, type MobileConsent } from "./mobileConsentStore";

export type MobileAnalyticsConsent = MobileConsent;
const consentStore = createMobileConsentStore(() => localStorage);

export type MobileAnalyticsValue =
  | string
  | number
  | boolean;

export type MobileAnalyticsParams =
  Record<
    string,
    MobileAnalyticsValue
  >;


type AyzoAnalyticsPlugin = {
  setCollectionEnabled(
    options: {
      enabled: boolean;
    }
  ): Promise<{
    enabled: boolean;
  }>;

  setUserId(
    options: {
      userId: string;
    }
  ): Promise<void>;

  clearUserId():
    Promise<void>;

  logEvent(
    options: {
      name: string;
      params?: MobileAnalyticsParams;
    }
  ): Promise<void>;
};

const AyzoAnalytics =
  registerPlugin<
    AyzoAnalyticsPlugin
  >(
    "AyzoAnalytics"
  );

function available() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() ===
      "android"
  );
}

export function getMobileAnalyticsConsent(): MobileAnalyticsConsent {
  return consentStore.read();
}

export async function initializeMobileAnalytics() {
  if (!available()) {
    return;
  }

  const consent =
    getMobileAnalyticsConsent();

  try {
    await AyzoAnalytics
      .setCollectionEnabled({
        enabled:
          consent ===
          "granted",
      });
  } catch {
    // Analytics must never interrupt AYZO.
  }
}

export async function setMobileAnalyticsConsent(choice: Exclude<MobileAnalyticsConsent, null>) {
  const result = consentStore.write(choice);
  let nativeApplied = !available();
  if (available()) {
    try {
      await AyzoAnalytics.setCollectionEnabled({ enabled: result.effective === "granted" });
      nativeApplied = true;
      if (result.effective === "denied") await AyzoAnalytics.clearUserId();
    } catch {
      // Do not claim the native SDK changed when the plugin failed.
      nativeApplied = false;
      if (result.effective === "granted") consentStore.write("denied");
    }
  }
  return { effective: consentStore.read(), persisted: result.persisted && consentStore.read() === choice, nativeApplied };
}

async function analyticsUserId(
  userId: string
) {
  const bytes =
    new TextEncoder()
      .encode(
        "ayzo:analytics:user:v1\0" +
        userId
      );

  const digest =
    await crypto.subtle.digest(
      "SHA-256",
      bytes
    );

  return Array.from(
    new Uint8Array(
      digest
    )
  )
    .map(
      byte =>
        byte
          .toString(16)
          .padStart(
            2,
            "0"
          )
    )
    .join("");
}

export async function identifyMobileAnalyticsUser(
  userId: string
) {
  if (
    !available() ||
    getMobileAnalyticsConsent() !==
      "granted"
  ) {
    return;
  }

  try {
    const id = await analyticsUserId(userId);
    if (getMobileAnalyticsConsent() !== "granted") return;
    await AyzoAnalytics.setUserId({ userId: id });
  } catch {
    // Analytics must never interrupt AYZO.
  }
}

export async function clearMobileAnalyticsUser() {
  if (!available()) {
    return;
  }

  try {
    await AyzoAnalytics
      .clearUserId();
  } catch {
    // Analytics must never interrupt AYZO.
  }
}

export async function trackMobileEvent(
  name: string,
  params:
    MobileAnalyticsParams = {}
) {
  if (
    !available() ||
    getMobileAnalyticsConsent() !==
      "granted"
  ) {
    return;
  }

  try {
    await AyzoAnalytics
      .logEvent({
        name,
        params,
      });
  } catch {
    // Analytics must never interrupt AYZO.
  }
}
