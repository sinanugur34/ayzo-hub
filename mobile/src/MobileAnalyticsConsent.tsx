import {
  useEffect,
  useState,
} from "react";

import {
  getMobileAnalyticsConsent,
  identifyMobileAnalyticsUser,
  initializeMobileAnalytics,
  setMobileAnalyticsConsent,
  type MobileAnalyticsConsent,
} from "./mobileAnalytics";

import {
  supabase,
} from "./supabase";

export default function MobileAnalyticsConsentBanner() {
  const [
    consent,
    setConsent,
  ] =
    useState<
      MobileAnalyticsConsent
    >(
      () =>
        getMobileAnalyticsConsent()
    );

  useEffect(
    () => {
      void initializeMobileAnalytics();
    },
    []
  );

  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  if (consent !== null && !notice) {
    return null;
  }

  async function choose(
    value:
      "granted" |
      "denied"
  ) {
    if (busy) return;
    setBusy(true);
    const result = await setMobileAnalyticsConsent(value);
    setNotice(!result.nativeApplied ? "Native analytics setting could not be confirmed. Please check again in Settings." : !result.persisted ? "Preference could not be saved. Optional app events are off for this session." : "");
    if (result.effective === "granted") {
      try {
        const {
          data,
        } =
          await supabase.auth.getUser();

        if (
          data.user?.id
        ) {
          await identifyMobileAnalyticsUser(
            data.user.id
          );
        }
      } catch {
        // Analytics identity must never interrupt AYZO.
      }
    }

    setConsent(result.effective);
    setBusy(false);
  }

  return (
    <aside
      className="mobile-analytics-consent"
      aria-label="Analytics preferences"
    >
      <div>
        <strong>
          Analytics preferences
        </strong>

        <span>
          Help AYZO understand feature usage and improve the app.
          Wallet addresses and Ask AYZO question text are not sent to Analytics.
        </span>
      </div>

      {notice && <p role="status">{notice}</p>}
      <div className="mobile-analytics-consent-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void choose(
              "denied"
            )
          }
        >
          Reject
        </button>

        <button
          type="button"
          disabled={busy}
          className="primary"
          onClick={() =>
            void choose(
              "granted"
            )
          }
        >
          Accept analytics
        </button>
      </div>
    </aside>
  );
}
