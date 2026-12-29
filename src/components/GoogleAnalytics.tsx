"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics/client";
import { classifyAiReferral } from "@/lib/analytics/aiReferral";
import {
  ANALYTICS_CONSENT_KEY,
  ANALYTICS_SESSION_KEY,
  GA_ID,
  readAnalyticsConsent,
  persistAnalyticsConsent,
  setAnalyticsDisabled,
  type AnalyticsConsent,
} from "@/lib/analytics/consent";

function currentConsent(): AnalyticsConsent {
  try {
    return readAnalyticsConsent(window.localStorage);
  } catch {
    return null;
  }
}

function stopAnalytics() {
  // Disable already loaded GA code as well as future first-party events.
  setAnalyticsDisabled(true);
  try {
    window.sessionStorage.removeItem(ANALYTICS_SESSION_KEY);
  } catch {
    // Storage restrictions must never prevent withdrawal.
  }
}

export default function GoogleAnalytics() {
  const path = usePathname();
  return path === "/evidence-share" ? null : <ConsentAnalytics />;
}

function ConsentAnalytics() {
  const [consent, setConsent] = useState<AnalyticsConsent>(null);
  const [ready, setReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const saved = currentConsent();
    setAnalyticsDisabled(saved !== "granted");
    const timer = window.setTimeout(() => {
      setConsent(saved);
      setReady(true);
      if (saved === "granted") {
        trackEvent("product_session_started", { surface: "web", source: classifyAiReferral(document.referrer) });
      }
    }, 0);

    function syncConsent(event: StorageEvent) {
      if (event.key !== ANALYTICS_CONSENT_KEY && event.key !== null) return;
      window.clearTimeout(timer);
      const next = currentConsent();
      if (next !== "granted") stopAnalytics();
      else setAnalyticsDisabled(false);
      setConsent(next);
      setReady(true);
    }
    window.addEventListener("storage", syncConsent);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", syncConsent);
    };
  }, []);

  function chooseConsent(value: "granted" | "denied") {
    // On withdrawal, stop now even if persistence fails.
    if (value === "denied") stopAnalytics();
    let saved = false;
    try {
      saved = persistAnalyticsConsent(window.localStorage, value);
    } catch {
      // Access to localStorage itself can throw.
    }

    if (value === "granted" && !saved) {
      stopAnalytics();
      setConsent("denied");
      setNotice("Analytics remains off because your browser could not save the preference.");
      return;
    }

    setConsent(value);
    setAnalyticsDisabled(value !== "granted");
    setSettingsOpen(false);
    setNotice(saved ? "" : "Analytics is off for this page. Your browser could not save the preference; check it again on your next visit.");

    if (value === "granted") {
      trackEvent("product_session_started", { surface: "web", source: classifyAiReferral(document.referrer) });
    }
  }

  return (
    <>
      {consent === "granted" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ayzo-ga4" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}');
            `}
          </Script>
        </>
      )}

      {ready && (
        <div className="mx-auto w-full max-w-6xl px-6 pb-5 text-center text-xs text-zinc-500">
          <button type="button" onClick={() => setSettingsOpen(true)} className="underline underline-offset-4 hover:text-zinc-300">
            Analytics preferences
          </button>
          {notice && <p role="status" className="mt-2">{notice}</p>}
        </div>
      )}

      {ready && (consent === null || settingsOpen) && (
        <aside aria-label="Analytics preferences" className="fixed bottom-4 left-4 right-4 z-[9999] mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950/95 p-5 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-zinc-100">Analytics preferences</div>
              <p className="mt-1 text-xs leading-5 text-zinc-400">
                Optional Google Analytics and AYZO product analytics help us understand feature usage. You can change your choice at any time.
              </p>
              <p className="mt-1 text-xs text-zinc-400">Current setting: {consent === "granted" ? "Accepted" : consent === "denied" ? "Off" : "Not selected"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => chooseConsent("denied")} className="rounded-full border border-zinc-800 px-4 py-2 text-xs text-zinc-300 hover:bg-zinc-900">
                {consent === "granted" ? "Withdraw analytics consent" : "Reject"}
              </button>
              <button type="button" onClick={() => chooseConsent("granted")} className="rounded-full bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500">
                Accept analytics
              </button>
              {settingsOpen && (
                <button type="button" onClick={() => setSettingsOpen(false)} className="rounded-full px-3 py-2 text-xs text-zinc-400">Close</button>
              )}
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
