import assert from "node:assert/strict";
import test from "node:test";

import {
  getZcashZecblockEvidence,
} from "./zecblock";

/*
 * Answers of api.zecblock.com on 2026-12-23 for a
 * public founders' reward address, trimmed to the
 * fields the provider reads.
 */
const ADDRESS =
  "t3Vz22vK5z2LcKEdg16Yv4FFneEL1zg9ojd";

const ACCOUNT = {
  "address": "t3Vz22vK5z2LcKEdg16Yv4FFneEL1zg9ojd",
  "balance": "7886358",
  "totalReceived": "1960047823858",
  "totalSent": "1960039937500",
  "txCount": 18259,
  "transactions": [
    {
      "txid": "5dcef5cbabc7e527004b533fe91ad67c47ffc6eeea9391b5d321daf0469f90f7",
      "blockHeight": 3526456,
      "blockTime": "1792655846",
      "netChange": 3000
    },
    {
      "txid": "b138c395dd721c9cee3d5676cfe41dd343aec5e6d2514cbb03b018e1babcc368",
      "blockHeight": 3333643,
      "blockTime": "1778125350",
      "netChange": 10000
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 16,
    "total": 18259,
    "hasNext": false,
    "nextCursor": null
  }
};

const UTXOS = {
  "address": "t3Vz22vK5z2LcKEdg16Yv4FFneEL1zg9ojd",
  "basis": "confirmed",
  "snapshotHeight": 3706051,
  "snapshotHash": "00000000002a3a4251da70f46dbb3893ee3d382d10303dc61e546ac525fab8cb",
  "totalCount": 3,
  "totalValueZat": "7886358",
  "utxos": [
    {
      "txid": "5dcef5cbabc7e527004b533fe91ad67c47ffc6eeea9391b5d321daf0469f90f7",
      "vout": 0,
      "valueZat": "3000",
      "height": 3526456,
      "confirmations": 179596,
      "coinbase": false,
      "scriptPubKey": "a9147d46a730d31f97b1930d3368a967c309bd4d136a87",
      "scriptPubKeySource": "stored"
    },
    {
      "txid": "6482a18a61cea7da8abb7ac8c44939b701889343afac7130fec4898ad1b29307",
      "vout": 1,
      "valueZat": "7873358",
      "height": 293299,
      "confirmations": 3412753,
      "coinbase": false,
      "scriptPubKey": "a9147d46a730d31f97b1930d3368a967c309bd4d136a87",
      "scriptPubKeySource": "derived"
    },
    {
      "txid": "b138c395dd721c9cee3d5676cfe41dd343aec5e6d2514cbb03b018e1babcc368",
      "vout": 0,
      "valueZat": "10000",
      "height": 3333643,
      "confirmations": 372409,
      "coinbase": false,
      "scriptPubKey": "a9147d46a730d31f97b1930d3368a967c309bd4d136a87",
      "scriptPubKeySource": "derived"
    }
  ],
  "pagination": {
    "limit": 1000,
    "hasNext": false,
    "nextCursor": null
  }
};

const TRANSACTION = {
  "txid": "5dcef5cbabc7e527004b533fe91ad67c47ffc6eeea9391b5d321daf0469f90f7",
  "blockHeight": "3526456",
  "blockTime": "1792655846",
  "isCanonical": true,
  "isCoinbase": false,
  "inputs": [
    {
      "prev_txid": "4bf18486cd7f1b7d100c6944013c87c64b336376dd266ffe6619a2d611a79285",
      "prev_vout": 1,
      "address": "t1YYThndYLxCTxV9tuT8QtqgstHFXBut7dA",
      "value": "89214",
      "vout_index": 0
    }
  ],
  "outputs": [
    {
      "address": "t3Vz22vK5z2LcKEdg16Yv4FFneEL1zg9ojd",
      "value": "3000",
      "vout_index": 0,
      "spent": false
    },
    {
      "address": "t1YYThndYLxCTxV9tuT8QtqgstHFXBut7dA",
      "value": "76214",
      "vout_index": 1,
      "spent": true
    }
  ]
};

type Answer = {
  status?: number;
  data?: unknown;
};

function api(
  answer: (url: URL) => Answer
) {
  const requested: URL[] = [];

  return {
    requested,
    deps: {
      baseUrl: "https://example.test/v1/",
      timeoutMs: 2_000,
      fetchImpl: async (input: string) => {
        const url = new URL(input);
        requested.push(url);

        const { status = 200, data } = answer(url);
        return new Response(
          JSON.stringify(status === 200 ? { data } : { status }),
          { status }
        );
      },
    },
  };
}

function healthy(url: URL): Answer {
  if (url.pathname === `/v1/addresses/${ADDRESS}`) {
    return { data: ACCOUNT };
  }

  if (url.pathname === `/v1/addresses/${ADDRESS}/utxos`) {
    return { data: UTXOS };
  }

  return url.pathname === `/v1/transactions/${TRANSACTION.txid}`
    ? { data: TRANSACTION }
    : { status: 404 };
}

const INPUT = {
  address: ADDRESS,
  analysisPlan: "free" as const,
};

test("normalizes ZecBlock address, UTXO and canonical evidence", async () => {
  const { deps, requested } = api(healthy);
  const result = await getZcashZecblockEvidence(INPUT, deps);

  assert.ok(result.ok);
  assert.equal(result.providerId, "zcash-zecblock");

  const { data } = result;
  assert.equal(data.addressKind, "transparent-p2sh");
  assert.equal(data.balanceZatoshis, "7886358");
  assert.equal(data.totalReceivedZatoshis, "1960047823858");
  assert.equal(data.totalSpentZatoshis, "1960039937500");
  assert.deepEqual(data.transactions[0], {
    txid: "5dcef5cbabc7e527004b533fe91ad67c47ffc6eeea9391b5d321daf0469f90f7",
    height: 3526456,
    timestamp: "2026-10-22T07:57:26.000Z",
  });
  assert.equal(data.utxos.length, 3);
  assert.deepEqual(data.utxos[0], {
    txid: "5dcef5cbabc7e527004b533fe91ad67c47ffc6eeea9391b5d321daf0469f90f7",
    height: 3526456,
    outputIndex: 0,
    zatoshis: "3000",
  });

  const [canonical] = data.canonicalTransactions;
  assert.equal(canonical.height, 3526456);
  assert.equal(canonical.coinbase, false);
  assert.deepEqual(canonical.inputs[0], {
    previousTransactionHash: "4bf18486cd7f1b7d100c6944013c87c64b336376dd266ffe6619a2d611a79285",
    previousOutputIndex: 1,
    address: "t1YYThndYLxCTxV9tuT8QtqgstHFXBut7dA",
    valueZatoshis: "89214",
  });
  assert.ok(
    canonical.outputs.some(
      output =>
        output.address === ADDRESS &&
        output.valueZatoshis === "3000"
    )
  );

  /* The second sampled transaction is a 404 in this fixture. */
  assert.equal(data.coverage.canonicalVerified, 1);
  assert.equal(data.coverage.canonicalUnavailable, 1);
  assert.equal(data.coverage.historyHasMore, true);
  assert.equal(data.coverage.utxosHaveMore, false);
  assert.equal(data.coverage.providerRequestsUsed, 4);
  assert.equal(requested[0].searchParams.get("limit"), "16");
  assert.equal(requested[1].searchParams.get("limit"), "24");
});

test("an unavailable UTXO index is a failure, not an address without UTXOs", async () => {
  const { deps } = api(url =>
    url.pathname.endsWith("/utxos")
      ? { status: 503 }
      : healthy(url)
  );

  const result = await getZcashZecblockEvidence(INPUT, deps);
  assert.ok(!result.ok);
  assert.equal(result.code, "UPSTREAM_ERROR");
});

test("a row that cannot be read fails the evidence", async () => {
  const { deps } = api(url =>
    url.pathname.endsWith("/utxos")
      ? {
          data: {
            ...UTXOS,
            utxos: [{ ...UTXOS.utxos[0], valueZat: 0.00003 }],
          },
        }
      : healthy(url)
  );

  const result = await getZcashZecblockEvidence(INPUT, deps);
  assert.ok(!result.ok);
  assert.equal(result.code, "MALFORMED_RESPONSE");
});

test("does not count an orphaned transaction as canonical", async () => {
  const { deps } = api(url =>
    url.pathname.startsWith("/v1/transactions/")
      ? { data: { ...TRANSACTION, isCanonical: false } }
      : healthy(url)
  );

  const result = await getZcashZecblockEvidence(INPUT, deps);
  assert.ok(result.ok);
  assert.equal(result.data.coverage.canonicalVerified, 0);
  assert.equal(result.data.coverage.canonicalUnavailable, 2);
});

test("follows history pages within the plan's limit and request budget", async () => {
  const rows = (start: number) =>
    Array.from({ length: 100 }, (_, index) => ({
      ...ACCOUNT.transactions[0],
      txid: (start + index).toString(16).padStart(64, "0"),
    }));

  const { deps, requested } = api(url => {
    if (url.pathname !== `/v1/addresses/${ADDRESS}`) {
      return url.pathname.endsWith("/utxos") ? { data: UTXOS } : { status: 404 };
    }

    const second = url.searchParams.get("cursor") === "next";
    return {
      data: {
        ...ACCOUNT,
        transactions: rows(second ? 100 : 0),
        pagination: { hasNext: true, nextCursor: second ? "third" : "next" },
      },
    };
  });

  const result = await getZcashZecblockEvidence(
    { ...INPUT, analysisPlan: "advanced" },
    deps
  );

  assert.ok(result.ok);
  assert.equal(result.data.transactions.length, 180);
  assert.equal(new Set(result.data.transactions.map(({ txid }) => txid)).size, 180);
  assert.equal(requested[1].searchParams.get("page"), "2");
  assert.ok(requested.length <= result.data.coverage.providerRequestBudget);
});

test("maps rate limits and rejects shielded addresses without a request", async () => {
  const limited = api(() => ({ status: 429 }));
  const result = await getZcashZecblockEvidence(INPUT, limited.deps);
  assert.ok(!result.ok);
  assert.equal(result.code, "RATE_LIMITED");

  const shielded = await getZcashZecblockEvidence(
    { ...INPUT, address: "zs1" + "q".repeat(75) },
    limited.deps
  );
  assert.ok(!shielded.ok);
  assert.equal(shielded.code, "INVALID_ADDRESS");
  assert.equal(limited.requested.length, 1);
});
