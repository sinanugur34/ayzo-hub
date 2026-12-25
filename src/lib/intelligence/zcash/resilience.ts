import {
  getZcashNownodesEvidence,
} from "./nownodes";

import {
  getZcashBlockchairEvidence,
} from "./provider";

import type {
  ZcashEvidence,
  ZcashProviderResult,
} from "./types";

import {
  getZcashZecblockEvidence,
} from "./zecblock";

type Loader =
  (
    input:
      Parameters<
        typeof getZcashBlockchairEvidence
      >[0]
  ) => Promise<
    ZcashProviderResult<
      ZcashEvidence
    >
  >;

export async function getZcashResilientEvidence(
  input:
    Parameters<
      typeof getZcashBlockchairEvidence
    >[0],
  deps: {
    primary?:
      Loader;

    fallback?:
      Loader;

    keylessFallback?:
      Loader;
  } = {}
): Promise<
  ZcashProviderResult<
    ZcashEvidence
  >
> {
  const primary =
    await (
      deps.primary ??
      getZcashBlockchairEvidence
    )(
      input
    );

  if (
    primary.ok
  ) {
    return primary;
  }

  /*
   * Validation and canonical absence are not
   * transport failures and must not silently
   * switch providers.
   */
  if (
    primary.code ===
      "INVALID_ADDRESS" ||
    primary.code ===
      "INVALID_TRANSACTION_HASH" ||
    primary.code ===
      "NOT_FOUND"
  ) {
    return primary;
  }

  const fallback =
    await (
      deps.fallback ??
      getZcashNownodesEvidence
    )(
      input
    );

  if (
    fallback.ok
  ) {
    return fallback;
  }

  /*
   * NOWNodes answers only when its API key is
   * configured. ZecBlock needs none.
   */
  const keylessFallback =
    await (
      deps.keylessFallback ??
      getZcashZecblockEvidence
    )(
      input
    );

  return keylessFallback.ok
    ? keylessFallback
    : primary;
}
