import { providerUsageFetch } from "@/lib/providerUsageHttpCore";
import type {
  AnalysisDepthPlan,
} from "@/lib/analysisDepthPolicy";

import {
  getZcashAddressKind,
  normalizeZcashTransparentAddress,
} from "./address";

import {
  getZcashAnalysisPolicy,
} from "./policy";

import type {
  ZcashCanonicalTransaction,
  ZcashEvidence,
  ZcashProviderErrorCode,
  ZcashProviderResult,
  ZcashTransparentInput,
  ZcashTransparentOutput,
  ZcashTransparentTransaction,
  ZcashTransparentUtxo,
} from "./types";

const DEFAULT_URL =
  "https://api.zecblock.com/v1";

/** Address history rows ZecBlock returns per request. */
const HISTORY_PAGE_LIMIT =
  100;

const TX_HASH =
  /^[0-9a-f]{64}$/;

type JsonRecord =
  Record<string, unknown>;

type FetchLike =
  (
    input: string,
    init?: RequestInit
  ) => Promise<{
    ok: boolean;
    status: number;
    json(): Promise<unknown>;
  }>;

type Failure = {
  code: ZcashProviderErrorCode;
  error: string;
};

function record(
  value: unknown
): JsonRecord | null {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  )
    ? value as JsonRecord
    : null;
}

function integer(
  value: unknown
): number | null {
  const parsed =
    typeof value === "string" &&
    /^\d+$/.test(value)
      ? Number(value)
      : value;

  return (
    typeof parsed === "number" &&
    Number.isSafeInteger(parsed) &&
    parsed >= 0
  )
    ? parsed
    : null;
}

/** ZecBlock sends exact amounts as decimal strings of zatoshis. */
function zatoshis(
  value: unknown
): string | null {
  return (
    typeof value === "string" &&
    /^\d+$/.test(value)
  )
    ? value
    : null;
}

function txHash(
  value: unknown
): string | null {
  return (
    typeof value === "string" &&
    TX_HASH.test(value)
  )
    ? value
    : null;
}

function isoTime(
  value: unknown
): string | null {
  const seconds =
    integer(value);

  return seconds !== null
    ? new Date(
        seconds * 1000
      ).toISOString()
    : null;
}

function transparentAddress(
  value: unknown
): string | null {
  return typeof value === "string"
    ? normalizeZcashTransparentAddress(value)
    : null;
}

/** Null as soon as one row cannot be read: a dropped row would hide evidence. */
function parseAll<T>(
  value: unknown,
  parse: (row: JsonRecord) => T | null
): T[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const parsed: T[] = [];

  for (const item of value) {
    const row =
      record(item);

    const result =
      row
        ? parse(row)
        : null;

    if (result === null) {
      return null;
    }

    parsed.push(result);
  }

  return parsed;
}

function parseTransaction(
  row: JsonRecord
): ZcashTransparentTransaction | null {
  const txid =
    txHash(row.txid);

  return txid
    ? {
        txid,
        height:
          integer(row.blockHeight),
        timestamp:
          isoTime(row.blockTime),
      }
    : null;
}

function parseUtxo(
  row: JsonRecord
): ZcashTransparentUtxo | null {
  const txid =
    txHash(row.txid);

  const outputIndex =
    integer(row.vout);

  const amount =
    zatoshis(row.valueZat);

  return (
    txid &&
    outputIndex !== null &&
    amount !== null
  )
    ? {
        txid,
        height:
          integer(row.height),
        outputIndex,
        zatoshis:
          amount,
      }
    : null;
}

function parseInput(
  row: JsonRecord
): ZcashTransparentInput {
  return {
    previousTransactionHash:
      txHash(row.prev_txid),
    previousOutputIndex:
      integer(row.prev_vout),
    address:
      transparentAddress(row.address),
    valueZatoshis:
      zatoshis(row.value),
  };
}

function parseOutput(
  row: JsonRecord
): ZcashTransparentOutput {
  return {
    index:
      integer(row.vout_index),
    address:
      transparentAddress(row.address),
    valueZatoshis:
      zatoshis(row.value),
  };
}

function parseCanonical(
  data: JsonRecord,
  txid: string
): ZcashCanonicalTransaction | null {
  const inputs =
    parseAll(
      data.inputs,
      parseInput
    );

  const outputs =
    parseAll(
      data.outputs,
      parseOutput
    );

  /* A transaction from an orphaned block is not canonical evidence. */
  if (
    txHash(data.txid) !== txid ||
    data.isCanonical !== true ||
    !inputs ||
    !outputs
  ) {
    return null;
  }

  return {
    txid,
    height:
      integer(data.blockHeight),
    timestamp:
      isoTime(data.blockTime),
    coinbase:
      typeof data.isCoinbase === "boolean"
        ? data.isCoinbase
        : null,
    inputs,
    outputs,
  };
}

function mapStatus(
  status: number
): ZcashProviderErrorCode {
  if (status === 400) {
    return "INVALID_ADDRESS";
  }

  if (status === 404) {
    return "NOT_FOUND";
  }

  if (
    status === 402 ||
    status === 429
  ) {
    return "RATE_LIMITED";
  }

  return "UPSTREAM_ERROR";
}

/**
 * Transparent address evidence from ZecBlock's public API. No key is needed,
 * but keyless clients share one site-wide allowance, so this is a fallback.
 * UTXOs are confirmed outputs only.
 */
export async function getZcashZecblockEvidence(
  {
    address,
    analysisPlan,
  }: {
    address: string;
    analysisPlan: AnalysisDepthPlan;
  },
  deps: {
    fetchImpl?: FetchLike;
    baseUrl?: string;
    timeoutMs?: number;
  } = {}
): Promise<
  ZcashProviderResult<ZcashEvidence>
> {
  const started =
    Date.now();

  const fail = (
    failure: Failure
  ): ZcashProviderResult<ZcashEvidence> => ({
    ok: false,
    providerId:
      "zcash-zecblock",
    latencyMs:
      Date.now() - started,
    ...failure,
  });

  const normalized =
    normalizeZcashTransparentAddress(address);

  const kind =
    normalized
      ? getZcashAddressKind(normalized)
      : null;

  if (
    !normalized ||
    (
      kind !== "transparent-p2pkh" &&
      kind !== "transparent-p2sh"
    )
  ) {
    return fail({
      code:
        "INVALID_ADDRESS",
      error:
        "Invalid Zcash transparent mainnet address.",
    });
  }

  const base =
    (
      deps.baseUrl ??
      (
        process.env
          .ZCASH_ZECBLOCK_URL
          ?.trim() ||
        DEFAULT_URL
      )
    ).replace(/\/+$/, "");

  const fetchImpl =
    deps.fetchImpl ?? fetch;

  const timeoutMs =
    deps.timeoutMs ?? 12_000;

  const policy =
    getZcashAnalysisPolicy(analysisPlan);

  let requestsUsed = 0;

  /** The response's `data` object; every v1 success has one. */
  const request = async (
    path: string
  ): Promise<
    | { ok: true; data: JsonRecord }
    | { ok: false; failure: Failure }
  > => {
    if (
      requestsUsed >=
        policy.providerRequestBudget
    ) {
      return {
        ok: false,
        failure: {
          code:
            "UPSTREAM_ERROR",
          error:
            "ZecBlock Zcash request budget exhausted.",
        },
      };
    }

    requestsUsed += 1;

    const controller =
      new AbortController();

    const timer =
      setTimeout(
        () => controller.abort(),
        timeoutMs
      );

    try {
      const url =
        `${base}${path}`;

      const response =
        await providerUsageFetch(
          {
            provider: "zecblock",
            operation: "zcash.zecblock",
          },
          url,
          () => fetchImpl(
            url,
            {
              method: "GET",
              headers: {
                Accept:
                  "application/json",
                "User-Agent":
                  "AYZO/1.0 (+https://ayzo.io)",
              },
              cache: "no-store",
              signal:
                controller.signal,
            }
          )
        );

      if (!response.ok) {
        return {
          ok: false,
          failure: {
            code:
              mapStatus(response.status),
            error:
              `ZecBlock Zcash HTTP ${response.status}.`,
          },
        };
      }

      const data =
        record(
          record(
            await response.json()
          )?.data
        );

      return data
        ? { ok: true, data }
        : {
            ok: false,
            failure: {
              code:
                "MALFORMED_RESPONSE",
              error:
                "ZecBlock Zcash response was malformed.",
            },
          };
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        error.name === "AbortError";

      return {
        ok: false,
        failure: timedOut
          ? {
              code:
                "TIMEOUT",
              error:
                "ZecBlock Zcash request timed out.",
            }
          : {
              code:
                "UPSTREAM_ERROR",
              error:
                "ZecBlock Zcash request failed.",
            },
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const addressPath =
    `/addresses/${encodeURIComponent(normalized)}`;

  const pageLimit =
    Math.min(
      policy.historyLimit,
      HISTORY_PAGE_LIMIT
    );

  const transactions:
    ZcashTransparentTransaction[] = [];

  let state:
    JsonRecord | null = null;

  let cursor:
    string | null = null;

  for (
    let page = 1;
    transactions.length <
      policy.historyLimit;
    page += 1
  ) {
    const query =
      new URLSearchParams({
        limit:
          String(pageLimit),
      });

    if (cursor) {
      query.set("page", String(page));
      query.set("cursor", cursor);
    }

    const result =
      await request(
        `${addressPath}?${query}`
      );

    if (!result.ok) {
      return fail(result.failure);
    }

    const rows =
      parseAll(
        result.data.transactions,
        parseTransaction
      );

    if (
      result.data.address !== normalized ||
      !rows
    ) {
      return fail({
        code:
          "MALFORMED_RESPONSE",
        error:
          "ZecBlock Zcash address response did not contain address evidence.",
      });
    }

    state ??= result.data;
    transactions.push(...rows);

    const pagination =
      record(result.data.pagination);

    cursor =
      pagination?.hasNext === true &&
      typeof pagination.nextCursor === "string"
        ? pagination.nextCursor
        : null;

    if (
      !cursor ||
      rows.length === 0
    ) {
      break;
    }
  }

  transactions.splice(
    policy.historyLimit
  );

  const utxoResult =
    await request(
      `${addressPath}/utxos?limit=${policy.utxoLimit}`
    );

  /*
   * An unavailable UTXO index is a provider
   * failure, never an address without UTXOs.
   */
  if (!utxoResult.ok) {
    return fail(utxoResult.failure);
  }

  const utxos =
    parseAll(
      utxoResult.data.utxos,
      parseUtxo
    );

  const utxoCount =
    integer(
      utxoResult.data.totalCount
    );

  if (
    utxoResult.data.address !== normalized ||
    !utxos ||
    utxoCount === null
  ) {
    return fail({
      code:
        "MALFORMED_RESPONSE",
      error:
        "ZecBlock Zcash UTXO evidence was malformed.",
    });
  }

  const targets =
    transactions.slice(
      0,
      policy.canonicalSampleLimit
    );

  const canonicalTransactions:
    ZcashCanonicalTransaction[] = [];

  for (const { txid } of targets) {
    const result =
      await request(
        `/transactions/${txid}`
      );

    const parsed =
      result.ok
        ? parseCanonical(
            result.data,
            txid
          )
        : null;

    if (parsed) {
      canonicalTransactions.push(parsed);
    }
  }

  const transactionCount =
    integer(state?.txCount);

  return {
    ok: true,
    providerId:
      "zcash-zecblock",
    latencyMs:
      Date.now() - started,
    data: {
      network: "zcash",
      address: normalized,
      addressKind: kind,
      analysisPlan,
      balanceZatoshis:
        zatoshis(state?.balance),
      totalReceivedZatoshis:
        zatoshis(state?.totalReceived),
      totalSpentZatoshis:
        zatoshis(state?.totalSent),
      transactions,
      utxos,
      canonicalTransactions,
      coverage: {
        plan: analysisPlan,
        historyLimit:
          policy.historyLimit,
        canonicalSampleLimit:
          policy.canonicalSampleLimit,
        utxoLimit:
          policy.utxoLimit,
        providerRequestBudget:
          policy.providerRequestBudget,
        providerRequestsUsed:
          requestsUsed,
        historyHasMore:
          transactionCount !== null
            ? transactionCount >
              transactions.length
            : cursor !== null,
        utxosHaveMore:
          utxoCount > utxos.length,
        canonicalRequested:
          targets.length,
        canonicalVerified:
          canonicalTransactions.length,
        canonicalUnavailable:
          targets.length -
          canonicalTransactions.length,
      },
    },
  };
}
