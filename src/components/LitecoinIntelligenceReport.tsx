"use client";

import {
  trackEvent,
} from "@/lib/analytics/client";

import AnalysisWorkspaceResearchTools from "@/components/AnalysisWorkspaceResearchTools";

import AnalysisWorkspaceDetails from "@/components/AnalysisWorkspaceDetails";

import AnalysisWorkspaceOverview from "@/components/AnalysisWorkspaceOverview";

import AnalysisLimitCard from "@/components/AnalysisLimitCard";
import LitecoinExpandedAnalysis from "@/components/LitecoinExpandedAnalysis";
import ActivityTimeline from "@/components/ActivityTimeline";
import WalletTrackRecordPanel from "@/components/WalletTrackRecord";

import {
  buildLitecoinActivityTimeline,
  buildLitecoinVisualEvidenceGraph,
  buildLitecoinWalletTrackRecord,
} from "@/lib/intelligence/litecoin/presentation";

import type {
  LitecoinIntelligence,
} from "@/lib/intelligence/litecoin/engine";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import AnalysisActions from "@/components/AnalysisActions";
import { buildHistoricalSnapshot } from "@/lib/account/historicalSnapshot";

type ModuleState = {
  status:
    | "complete"
    | "limited"
    | "unavailable";

  error:
    string | null;
};

type LitecoinSuccess = LitecoinIntelligence & { serverEvidenceReceipt?: { payload: string; mac: string } };

type LitecoinFailure = {
  ok: false;
  code?: string;
  error: string;
  network?:
    "litecoin";
};

type LitecoinResponse =
  | LitecoinSuccess
  | LitecoinFailure;

function short(
  value:
    string | null | undefined
) {
  if (!value) {
    return "Unavailable";
  }

  return (
    `${value.slice(0, 8)}` +
    "..." +
    `${value.slice(-8)}`
  );
}

function statusLabel(
  status:
    ModuleState["status"]
) {
  switch (status) {
    case "complete":
      return "VERIFIED";

    case "limited":
      return "LIMITED";

    case "unavailable":
      return "UNAVAILABLE";
  }
}

function formatTimestamp(
  value:
    string | null
) {
  if (!value) {
    return "Unavailable";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return value;
  }

  return date.toLocaleString(
    "en-US"
  );
}

function formatLitecoin(
  value:
    string | null
) {
  if (!value) {
    return "Unavailable";
  }

  try {
    const litoshi =
      BigInt(value);

    const divisor =
      100_000_000n;

    const whole =
      litoshi / divisor;

    const remainder =
      litoshi % divisor;

    if (
      remainder ===
      0n
    ) {
      return (
        `${whole.toLocaleString(
          "en-US"
        )} LTC`
      );
    }

    const fraction =
      remainder
        .toString()
        .padStart(
          8,
          "0"
        )
        .replace(
          /0+$/,
          ""
        );

    return (
      `${whole.toLocaleString(
        "en-US"
      )}.${fraction} LTC`
    );
  } catch {
    return `${value} litoshi`;
  }
}

export default function LitecoinIntelligenceReport({
  address,
}: {
  address: string;
}) {
  const [
    data,
    setData,
  ] =
    useState<
      LitecoinSuccess | null
    >(null);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    error,
    setError,
  ] =
    useState("");

  const [
    dailyLimitReached,
    setDailyLimitReached,
  ] =
    useState(false);

  const [
    elapsedSeconds,
    setElapsedSeconds,
  ] =
    useState(0);

  useEffect(() => {
    let cancelled =
      false;

    async function load() {
      setLoading(true);
      setData(null);
      setError("");
      setDailyLimitReached(
        false
      );
      setElapsedSeconds(0);

      try {
        trackEvent(
          "analysis_started",
          {
            feature:
              "litecoin_intelligence",
            network:
              "litecoin",
          }
        );

        const response =
          await fetch(
            "/api/intelligence",
            {
              method:
                "POST",

              headers: {
                "Content-Type":
                  "application/json",

                ...(process.env.NODE_ENV !==
                "production"
                  ? {
                      "x-ayzo-test-request":
                        "smoke",
                    }
                  : {}),
              },

              body:
                JSON.stringify({
                  network:
                    "litecoin",

                  address,
                }),
            }
          );

        const result =
          (
            await response.json()
          ) as LitecoinResponse;

        window.dispatchEvent(
          new Event(
            "ayzo:quota-updated"
          )
        );

        if (cancelled) {
          return;
        }

        if (!result.ok) {
          if (
            result.code ===
              "DAILY_FREE_LIMIT" ||
            result.code ===
              "DAILY_PRO_LIMIT" ||
            result.code ===
              "DAILY_ADVANCED_LIMIT"
          ) {
            trackEvent(
              "analysis_quota_blocked",
              {
                feature:
                  "litecoin_intelligence",
                network:
                  "litecoin",
                result:
                  result.code,
              }
            );

            setDailyLimitReached(
              true
            );

            return;
          }

          trackEvent(
            "analysis_failed",
            {
              feature:
                "litecoin_intelligence",
              network:
                "litecoin",
            }
          );

          setError(
            result.error ||
              "Litecoin intelligence is temporarily unavailable."
          );

          return;
        }

        trackEvent(
          "intelligence_completed",
          {
            feature:
              "litecoin_intelligence",
            network:
              "litecoin",
          }
        );

        setData(result);
      } catch (caught) {
        if (!cancelled) {
          trackEvent(
            "analysis_failed",
            {
              feature:
                "litecoin_intelligence",
              network:
                "litecoin",
            }
          );

          setError(
            caught instanceof
              Error
              ? caught.message
              : "Litecoin intelligence is temporarily unavailable."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled =
        true;
    };
  }, [
    address,
  ]);

  useEffect(() => {
    if (!loading) {
      return;
    }

    const timer =
      window.setInterval(
        () => {
          setElapsedSeconds(
            value =>
              value + 1
          );
        },
        1000
      );

    return () => {
      window.clearInterval(
        timer
      );
    };
  }, [
    loading,
    address,
  ]);

  const activityTimeline =
    useMemo(
      () =>
        data
          ? buildLitecoinActivityTimeline(
              data
            )
          : null,
      [data]
    );

  const walletTrackRecord =
    useMemo(
      () =>
        data
          ? buildLitecoinWalletTrackRecord(
              data
            )
          : null,
      [data]
    );

  const visualEvidenceGraph =
    useMemo(
      () =>
        data
          ? buildLitecoinVisualEvidenceGraph(
              data
            )
          : null,
      [data]
    );

  const historicalSnapshot =
    useMemo(
      () =>
        data
          ? buildHistoricalSnapshot(
              "litecoin",
              data
            )
          : null,
      [data]
    );

  const askEvidencePayload =
    useMemo(
      () =>
        data
          ? {
              adapter:
                "utxo",

              network:
                "litecoin",

              coverage:
                data.coverage,

              history: {
                transactions:
                  data.history.transactions.slice(
                    0,
                    20
                  ),

                nextCursor:
                  data.history.nextCursor,
              },

              canonicalTransaction:
                data.canonicalTransaction
                  ? {
                      ...data.canonicalTransaction,

                      inputs:
                        data.canonicalTransaction.inputs.slice(
                          0,
                          20
                        ),

                      outputs:
                        data.canonicalTransaction.outputs.slice(
                          0,
                          20
                        ),
                    }
                  : null,

              canonicalTransactions:
                data.canonicalTransactions
                  .slice(
                    0,
                    5
                  )
                  .map(
                    transaction => ({
                      ...transaction,

                      inputs:
                        transaction.inputs.slice(
                          0,
                          20
                        ),

                      outputs:
                        transaction.outputs.slice(
                          0,
                          20
                        ),
                    })
                  ),

              derived:
                data.derived,

              evidenceCoverage:
                data.evidenceCoverage,

              modules:
                data.modules,

              findings:
                data.findings.slice(
                  0,
                  20
                ),

              caveats:
                data.caveats.slice(
                  0,
                  20
                ),
            }
          : undefined,
      [data]
    );

  if (loading) {
    return (
      <div className="mt-6 overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-b from-amber-500/5 to-zinc-950/70 text-left">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium tracking-[0.18em] text-amber-300">
                AYZO LITECOIN INTELLIGENCE
              </div>

              <h3 className="mt-2 text-xl font-semibold text-zinc-100">
                Verifying Litecoin evidence
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
                Reading bounded address history and verifying canonical
                Litecoin transaction evidence.
              </p>
            </div>

            <div className="rounded-full border border-zinc-800 bg-black/30 px-3 py-1.5 font-mono text-[10px] text-zinc-500">
              {elapsedSeconds}s elapsed
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (
    dailyLimitReached
  ) {
    return <AnalysisLimitCard />;
  }

  if (
    error ||
    !data
  ) {
    return (
      <div className="mt-6 rounded-3xl border border-amber-500/20 bg-amber-500/5 p-6 text-left sm:p-8">
        <div className="text-sm font-medium text-amber-300">
          Litecoin intelligence unavailable
        </div>

        <div className="mt-2 text-xs leading-5 text-zinc-500">
          {error}
        </div>
      </div>
    );
  }

  const canonical =
    data.canonicalTransaction;

  return (
    <div className="mt-6 space-y-6 text-left">
      <AnalysisWorkspaceOverview
        networkLabel="Litecoin"
        subject={address}
        coverage={data.coverage}
        findings={data.findings}
        caveats={data.caveats}
        graph={visualEvidenceGraph}
        timeline={activityTimeline}
      />

      <AnalysisWorkspaceDetails>

      <section className="overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-b from-amber-500/10 via-yellow-500/5 to-zinc-950/80">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-start">
            <div>
              <div className="text-xs font-medium tracking-[0.18em] text-amber-300">
                AYZO LITECOIN INTELLIGENCE
              </div>

              <h2 className="mt-2 text-2xl font-semibold">
                Litecoin Address
              </h2>

              <div className="mt-2 break-all font-mono text-xs text-zinc-500">
                {data.address}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-[10px] font-medium tracking-wide text-amber-300">
                LITECOIN MAINNET
              </span>

              <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[10px] font-medium tracking-wide text-violet-300">
                {data.coverage.toUpperCase()} COVERAGE
              </span>
            </div>
          </div>

          <div className="grid gap-3 py-6 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="History sampled"
              value={`${data.history.transactions.length} tx`}
            />

            <Stat
              label="Confirmed"
              value={
                canonical
                  ? canonical.confirmed
                    ? "Yes"
                    : "No"
                  : "Unavailable"
              }
            />

            <Stat
              label="Confirmations"
              value={
                canonical?.confirmations !==
                  null &&
                canonical?.confirmations !==
                  undefined
                  ? String(
                      canonical.confirmations
                    )
                  : "—"
              }
            />

            <Stat
              label="Observed outputs"
              value={
                canonical
                  ? formatLitecoin(
                      canonical.valueLitoshi
                    )
                  : "—"
              }
            />
          </div>

          <div className="grid gap-2 border-t border-zinc-900 pt-5 sm:grid-cols-2">
            <Module
              label="Address history"
              status={
                data.modules
                  .addressHistory
                  .status
              }
            />

            <Module
              label="Canonical evidence"
              status={
                data.modules
                  .canonicalTransactionEvidence
                  .status
              }
            />
          </div>
        </div>
      </section>

      {canonical && (
        <section className="rounded-3xl border border-zinc-900 bg-zinc-950/60 p-6 sm:p-8">
          <div className="text-xs font-medium tracking-[0.16em] text-zinc-500">
            CANONICAL TRANSACTION EVIDENCE
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Transaction"
              value={
                short(
                  canonical.transactionHash
                )
              }
            />

            <Stat
              label="Inputs"
              value={String(
                canonical.inputs.length
              )}
            />

            <Stat
              label="Outputs"
              value={String(
                canonical.outputs.length
              )}
            />

            <Stat
              label="Block"
              value={
                canonical.blockHeight !==
                  null
                  ? String(
                      canonical.blockHeight
                    )
                  : short(
                      canonical.blockHash
                    )
              }
            />
          </div>
        </section>
      )}

      {data.history.transactions.length >
        0 && (
        <section className="rounded-3xl border border-zinc-900 bg-zinc-950/60 p-6 sm:p-8">
          <div className="text-xs font-medium tracking-[0.16em] text-zinc-500">
            BOUNDED ADDRESS HISTORY
          </div>

          <div className="mt-5 space-y-2">
            {data.history.transactions.map(
              (
                transaction,
                index
              ) => (
                <div
                  key={
                    transaction
                      .transactionHash
                  }
                  className="grid gap-2 rounded-xl border border-zinc-900 bg-black/20 px-4 py-3 text-xs sm:grid-cols-3"
                >
                  <div className="font-mono text-zinc-300">
                    #{index + 1}{" "}
                    {short(
                      transaction
                        .transactionHash
                    )}
                  </div>

                  <div className="text-zinc-500">
                    Block:{" "}
                    {transaction.blockHeight ??
                      "Unavailable"}
                  </div>

                  <div className="text-zinc-500">
                    {formatTimestamp(
                      transaction.timestamp
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      )}

      {data.findings.length >
        0 && (
        <section className="rounded-3xl border border-zinc-900 bg-zinc-950/60 p-6 sm:p-8">
          <div className="text-xs font-medium tracking-[0.16em] text-zinc-500">
            FINDINGS
          </div>

          <div className="mt-5 space-y-3">
            {data.findings.map(
              finding => (
                <div
                  key={
                    finding.id
                  }
                  className="rounded-xl border border-zinc-900 bg-black/20 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-medium text-zinc-200">
                      {finding.title}
                    </div>

                    <span className="rounded-full border border-zinc-800 px-2 py-0.5 text-[9px] uppercase tracking-wide text-zinc-500">
                      {finding.confidence} confidence
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-5 text-zinc-500">
                    {finding.summary}
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-zinc-700">
                    {finding.caveat}
                  </p>
                </div>
              )
            )}
          </div>
        </section>
      )}

      <LitecoinExpandedAnalysis
        data={data}
      />

      {activityTimeline && (
        <ActivityTimeline
          timeline={activityTimeline}
        />
      )}

      {walletTrackRecord && (
        <WalletTrackRecordPanel
          record={walletTrackRecord}
          subjectLabel="Litecoin address"
          profileEligible={true}
        />
      )}

      </AnalysisWorkspaceDetails>
      <AnalysisWorkspaceResearchTools>
        <AnalysisActions
                network="litecoin"
                subjectType="wallet"
                subjectValue={address}
                title="Litecoin Address Analysis"
                analysisPayload={historicalSnapshot}
                serverEvidenceReceipt={data.serverEvidenceReceipt}
                askEvidencePayload={askEvidencePayload}
              />
      </AnalysisWorkspaceResearchTools>

      <section className="rounded-3xl border border-zinc-900 bg-black/20 p-5">
        <div className="text-[10px] font-medium tracking-[0.14em] text-zinc-600">
          EVIDENCE LIMITATIONS
        </div>

        <div className="mt-3 space-y-2">
          {data.caveats.map(
            caveat => (
              <p
                key={caveat}
                className="text-[10px] leading-5 text-zinc-700"
              >
                {caveat}
              </p>
            )
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-900 bg-black/20 p-4">
      <div className="text-[10px] text-zinc-600">
        {label}
      </div>

      <div className="mt-2 break-all text-sm font-medium text-zinc-200">
        {value}
      </div>
    </div>
  );
}

function Module({
  label,
  status,
}: {
  label: string;
  status:
    ModuleState["status"];
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-zinc-900 bg-black/20 px-4 py-3">
      <span className="text-xs text-zinc-500">
        {label}
      </span>

      <span className="text-[9px] font-medium tracking-wide text-zinc-400">
        {statusLabel(
          status
        )}
      </span>
    </div>
  );
}
