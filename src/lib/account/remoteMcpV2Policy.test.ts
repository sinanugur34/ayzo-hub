import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPair, SignJWT } from "jose";
import { createRemoteMcpGrantVerifier, createRemoteMcpAnalysisPolicy, REMOTE_MCP_ANALYSIS_RESOURCE, REMOTE_MCP_ANALYSIS_PERMISSION } from "./remoteMcpV2Policy";

const issuer = "https://staging-auth.example.test/auth/v1";
const resource = REMOTE_MCP_ANALYSIS_RESOURCE;
const subject = "123e4567-e89b-42d3-a456-426614174000";
const clientId = "approved-fixture-client";
const args = { network: "ethereum", address: "0x" + "1".repeat(40), confirmQuotaUse: true };

test("OAuth grant is issuer-, resource-, client- and permission-bound", async () => {
  const keys = await generateKeyPair("ES256");
  const other = await generateKeyPair("ES256");
  const verify = createRemoteMcpGrantVerifier({ issuer, resource, allowedClientIds: [clientId], verificationKey: keys.publicKey });
  const mint = (override: Record<string, unknown> = {}, key = keys.privateKey) => new SignJWT({
    iss: issuer, aud: resource, sub: subject, iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+300,
    role: "authenticated", client_id: clientId, ayzo_permissions: [REMOTE_MCP_ANALYSIS_PERMISSION], ...override,
  }).setProtectedHeader({ alg: "ES256" }).sign(key);
  assert.deepEqual(await verify("Bearer " + await mint()), { userId: subject, clientId });
  for (const claims of [
    { iss: "https://other.example.test" }, { aud: "authenticated" }, { aud: [resource, "other"] },
    { client_id: "unapproved" }, { client_id: undefined }, { ayzo_permissions: ["openid"] },
    { role: "service_role" }, { sub: "other-user" }, { exp: 1 }, { iat: Math.floor(Date.now()/1000)-3600 },
  ]) assert.equal(await verify("Bearer " + await mint(claims)), null);
  assert.equal(await verify("Bearer " + await mint({}, other.privateKey)), null);
  assert.equal(await verify(null), null);
});

test("dispatch requires a verified grant, current account authorization and explicit quota confirmation", async () => {
  let calls = 0;
  let allowed = true;
  const policy = createRemoteMcpAnalysisPolicy({
    verifyGrant: async header => header === "Bearer fixture-token" ? { userId: subject, clientId } : null,
    authorizeCurrentAccount: async grant => grant.userId === subject && allowed,
    executeOnce: async (grant, input) => { calls++; assert.equal(grant.userId, subject); assert.deepEqual(input, { network: args.network, address: args.address }); return { coverage: "partial" }; },
  });
  assert.deepEqual(await policy(null, args), { ok: false, status: 401, code: "RESOURCE_ACCESS_TOKEN_REQUIRED" });
  for (const bad of [{ ...args, confirmQuotaUse: false }, { ...args, userId: "other-user" }, { ...args, apiKey: "secret" }, { ...args, network: "__proto__" }]) {
    const r = await policy("Bearer fixture-token", bad); assert.equal(r.ok, false);
  }
  allowed = false; assert.equal((await policy("Bearer fixture-token", args)).ok, false);
  assert.equal(calls, 0);
  allowed = true; assert.deepEqual(await policy("Bearer fixture-token", args), { ok: true, data: { coverage: "partial" } });
  assert.equal(calls, 1);
});

test("uncertain engine failures and credential echoes never retry or escape the policy", async () => {
  for (const mode of ["throw", "key", "token"]) {
    let calls = 0;
    const policy = createRemoteMcpAnalysisPolicy({
      verifyGrant: async () => ({ userId: subject, clientId }),
      authorizeCurrentAccount: async () => true,
      executeOnce: async () => {
        calls++;
        if (mode === "throw") throw Error("secret provider error");
        return { value: mode === "key" ? "ayzo_live_" + "A".repeat(43) : "fixture-token" };
      },
    });
    const result = await policy("Bearer fixture-token", args);
    assert.equal(result.ok, false); assert.equal(calls, 1);
    assert.ok(!JSON.stringify(result).includes("fixture-token"));
    assert.ok(!JSON.stringify(result).includes("secret provider error"));
  }
});
