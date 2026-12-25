"use client";

import { readServerEvidenceReceipt } from "@/lib/account/receiptTransport";
import {
  trackEvent,
} from "@/lib/analytics/client";

import AnalysisWorkspaceResearchTools from "@/components/AnalysisWorkspaceResearchTools";

import AnalysisWorkspaceDetails from "@/components/AnalysisWorkspaceDetails";

import AnalysisWorkspaceOverview from "@/components/AnalysisWorkspaceOverview";

import AnalysisLimitCard from "@/components/AnalysisLimitCard";
import ActivityTimeline from "@/components/ActivityTimeline";
import TronExpandedAnalysis from "@/components/TronExpandedAnalysis";
import WalletTrackRecordPanel from "@/components/WalletTrackRecord";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import AnalysisActions from "@/components/AnalysisActions";

import {
  buildHistoricalSnapshot,
} from "@/lib/account/historicalSnapshot";

import {
  buildTronActivityTimeline,
  buildTronVisualEvidenceGraph,
  buildTronWalletTrackRecord,
} from "@/lib/intelligence/tron/presentation";

import type {
  TronIntelligence,
  TronIntelligenceModuleState,
} from "@/lib/intelligence/tron/engine";

type TronSuccess =
  TronIntelligence;

type TronFailure = {
  ok: false;
  code?: string;
  error: string;
  network?: "tron";
};

type TronResponse =
  | TronSuccess
  | TronFailure;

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
    TronIntelligenceModuleState["status"]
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

function formatTrx(
  sun:
    string | null
) {
  if (sun === null) {
    return "Unavailable";
  }

  try {
    const value =
      BigInt(sun);

    const whole =
      value /
      1_000_000n;

    const remainder =
      value %
      1_000_000n;

    if (
      remainder ===
      0n
    ) {
      return (
        `${whole.toLocaleString(
          "en-US"
        )} TRX`
      );
    }

    const fraction =
      remainder
        .toString()
        .padStart(
          6,
          "0"
        )
        .replace(
          /0+$/,
          ""
        );

    return (
      `${whole.toLocaleString(
        "en-US"
      )}.${fraction} TRX`
    );
  } catch {
    return `${sun} SUN`;
  }
}

function EvidenceCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-black/20 p-4">
      <div className="text-[10px] font-medium tracking-[0.14em] text-zinc-600">
        {label}
      </div>

      <div className="mt-2 break-all text-sm font-medium text-zinc-200">
        {value}
      </div>
    </div>
  );
}

export default function TronIntelligenceReport({
  address,
}: {
  address: string;
}) {
  const [
    data,
    setData,
  ] =
    useState<
      TronSuccess | null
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
              "tron_intelligence",
            network:
              "tron",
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
                    "tron",
                  address,
                }),
            }
          );

        const result =
          (
            await response.json()
          ) as TronResponse;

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
                  "tron_intelligence",
                network:
                  "tron",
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
                "tron_intelligence",
              network:
                "tron",
            }
          );

          setError(
            result.error ||
              "TRON intelligence is temporarily unavailable."
          );

          return;
        }

        trackEvent(
          "intelligence_completed",
          {
            feature:
              "tron_intelligence",
            network:
              "tron",
          }
        );

        setData(
          result
        );
      } catch (caught) {
        if (!cancelled) {
          trackEvent(
            "analysis_failed",
            {
              feature:
                "tron_intelligence",
              network:
                "tron",
            }
          );

          setError(
            caught instanceof
              Error
              ? caught.message
              : "TRON intelligence is temporarily unavailable."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(
            false
          );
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
          ? buildTronActivityTimeline(
              data
            )
          : null,
      [data]
    );

  const walletTrackRecord =
    useMemo(
      () =>
        data
          ? buildTronWalletTrackRecord(
              data
            )
          : null,
      [data]
    );

  const visualEvidenceGraph =
    useMemo(
      () =>
        data
          ? buildTronVisualEvidenceGraph(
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
              "tron",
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
                "tron",

              network:
                "tron",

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
                      transactionHash:
                        data.canonicalTransaction.transactionHash,

                      blockHeight:
                        data.canonicalTransaction.blockHeight,

                      timestamp:
                        data.canonicalTransaction.timestamp,

                      confirmed:
                        data.canonicalTransaction.confirmed,

                      executionResult:
                        data.canonicalTransaction.executionResult,

                      feeSun:
                        data.canonicalTransaction.feeSun,

                      energyUsage:
                        data.canonicalTransaction.energyUsage,

                      energyUsageTotal:
                        data.canonicalTransaction.energyUsageTotal,

                      netUsage:
                        data.canonicalTransaction.netUsage,

                      signatureCount:
                        data.canonicalTransaction.signatureCount,

                      contract:
                        data.canonicalTransaction.contract,
                    }
                  : null,

              canonicalTransactions:
                data.canonicalTransactions
                  .slice(
                    0,
                    5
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
      <div className="mt-6 overflow-hidden rounded-3xl border border-red-500/20 bg-gradient-to-b from-red-500/5 to-zinc-950/70 text-left">
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium tracking-[0.18em] text-red-300">
                AYZO TRON INTELLIGENCE
              </div>

              <h3 className="mt-2 text-xl font-semibold text-zinc-100">
                Verifying TRON evidence
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
                Reading bounded confirmed history and verifying solidified
                canonical transaction evidence.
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
      <div className="mt-6 rounded-3xl border border-red-500/20 bg-red-500/5 p-6 text-left sm:p-8">
        <div className="text-xs font-medium tracking-[0.18em] text-red-300">
          TRON INTELLIGENCE
        </div>

        <h3 className="mt-2 text-xl font-semibold text-white">
          Analysis unavailable
        </h3>

        <p className="mt-2 text-sm leading-6 text-zinc-500">
          {error ||
            "TRON intelligence is temporarily unavailable."}
        </p>
      </div>
    );
  }

  const canonical =
    data.canonicalTransaction;

  const newestHistory =
    data.history
      .transactions[0];

  return (
    <div className="mt-6 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950/70 text-left">
      <AnalysisWorkspaceOverview
        networkLabel="TRON"
        subject={address}
        coverage={data.coverage}
        findings={data.findings}
        caveats={data.caveats}
        graph={visualEvidenceGraph}
        timeline={activityTimeline}
      />

      <AnalysisWorkspaceDetails>

      <div className="border-b border-zinc-900 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium tracking-[0.18em] text-red-300">
              AYZO TRON INTELLIGENCE
            </div>

            <h3 className="mt-2 text-2xl font-semibold text-white">
              Evidence report
            </h3>

            <p className="mt-2 break-all font-mono text-xs text-zinc-500">
              {address}
            </p>
          </div>

          <div className="rounded-full border border-zinc-800 bg-black/30 px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-zinc-400">
            {data.coverage.toUpperCase()} COVERAGE
          </div>
        </div>
      </div>

      <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
        <EvidenceCard
          label="ADDRESS HISTORY"
          value={
            statusLabel(
              data.modules
                .addressHistory
                .status
            )
          }
        />

        <EvidenceCard
          label="CANONICAL EVIDENCE"
          value={
            statusLabel(
              data.modules
                .canonicalTransactionEvidence
                .status
            )
          }
        />

        <EvidenceCard
          label="OBSERVED TRANSACTIONS"
          value={
            String(
              data.history
                .transactions
                .length
            )
          }
        />

        <EvidenceCard
          label="LATEST OBSERVED TX"
          value={
            short(
              newestHistory
                ?.transactionHash
            )
          }
        />

        <EvidenceCard
          label="BLOCK"
          value={
            canonical
              ?.blockHeight !==
              null &&
            canonical
              ?.blockHeight !==
              undefined
              ? canonical
                  .blockHeight
                  .toLocaleString(
                    "en-US"
                  )
              : "Unavailable"
          }
        />

        <EvidenceCard
          label="TIMESTAMP"
          value={
            formatTimestamp(
              canonical
                ?.timestamp ??
                newestHistory
                  ?.timestamp ??
                null
            )
          }
        />

        <EvidenceCard
          label="EXECUTION"
          value={
            canonical
              ?.executionResult ??
            "Unavailable"
          }
        />

        <EvidenceCard
          label="TRANSACTION FEE"
          value={
            formatTrx(
              canonical
                ?.feeSun ??
                null
            )
          }
        />

        <EvidenceCard
          label="ENERGY USAGE"
          value={
            canonical
              ?.energyUsageTotal !==
              null &&
            canonical
              ?.energyUsageTotal !==
              undefined
              ? canonical
                  .energyUsageTotal
                  .toLocaleString(
                    "en-US"
                  )
              : "Unavailable"
          }
        />

        <EvidenceCard
          label="NET USAGE"
          value={
            canonical
              ?.netUsage !==
              null &&
            canonical
              ?.netUsage !==
              undefined
              ? canonical
                  .netUsage
                  .toLocaleString(
                    "en-US"
                  )
              : "Unavailable"
          }
        />

        <EvidenceCard
          label="CONTRACT TYPE"
          value={
            canonical
              ?.contract
              ?.type ??
            "Unavailable"
          }
        />

        <EvidenceCard
          label="SIGNATURES"
          value={
            canonical
              ? String(
                  canonical
                    .signatureCount
                )
              : "Unavailable"
          }
        />
      </div>

      {data.findings.length >
        0 && (
        <div className="border-t border-zinc-900 p-6 sm:p-8">
          <div className="text-xs font-medium tracking-[0.18em] text-zinc-500">
            FINDINGS
          </div>

          <div className="mt-4 space-y-3">
            {data.findings.map(
              finding => (
                <div
                  key={
                    finding.id
                  }
                  className="rounded-2xl border border-zinc-800 bg-black/20 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-medium text-zinc-200">
                      {
                        finding.title
                      }
                    </div>

                    <span className="text-[10px] uppercase tracking-[0.12em] text-zinc-600">
                      {
                        finding.confidence
                      }{" "}
                      confidence
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-6 text-zinc-500">
                    {
                      finding.summary
                    }
                  </p>

                  <p className="mt-2 text-xs leading-5 text-zinc-600">
                    {
                      finding.caveat
                    }
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      )}

      <div className="border-t border-zinc-900 p-6 sm:p-8">
        <TronExpandedAnalysis
          data={data}
        />
      </div>

      {activityTimeline && (
        <ActivityTimeline
          timeline={activityTimeline}
        />
      )}

      {walletTrackRecord && (
        <WalletTrackRecordPanel
          record={walletTrackRecord}
          subjectLabel="TRON address"
          profileEligible={true}
        />
      )}

      </AnalysisWorkspaceDetails>
      <div className="border-t border-zinc-900 p-6 sm:p-8">
        <AnalysisWorkspaceResearchTools>
        <AnalysisActions
            serverEvidenceReceipt={readServerEvidenceReceipt(data)}
                  network="tron"
                  subjectType="wallet"
                  subjectValue={address}
                  title="TRON Address Analysis"
                  analysisPayload={historicalSnapshot}
                  askEvidencePayload={askEvidencePayload}
                />
      </AnalysisWorkspaceResearchTools>
      </div>

      {data.caveats.length >
        0 && (
        <div className="border-t border-zinc-900 p-6 sm:p-8">
          <div className="text-xs font-medium tracking-[0.18em] text-zinc-500">
            EVIDENCE CAVEATS
          </div>

          <div className="mt-3 space-y-2">
            {data.caveats.map(
              caveat => (
                <p
                  key={
                    caveat
                  }
                  className="text-xs leading-5 text-zinc-600"
                >
                  {caveat}
                </p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
