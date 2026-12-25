export type RuntimeControlEvidence = {
  pattern: "no-code" | "erc1167-exact" | "eip7702-indicator" | "other-runtime" | "unavailable";
  byteLength: number | null;
  target: string | null;
  blockTag: "latest";
  coverage: "partial" | "unavailable";
};

export function observeRuntimeControls(value: unknown): RuntimeControlEvidence {
  const result: RuntimeControlEvidence = { pattern: "unavailable", byteLength: null, target: null, blockTag: "latest", coverage: "unavailable" };
  if (typeof value !== "string" || value.length > 2 + 2 * 1024 * 1024 || !/^0x(?:[0-9a-fA-F]{2})*$/.test(value)) return result;
  const code = value.slice(2).toLowerCase();
  result.byteLength = code.length / 2;
  result.coverage = "partial";
  if (!code) { result.pattern = "no-code"; return result; }
  const clone = /^363d3d373d3d3d363d73([0-9a-f]{40})5af43d82803e903d91602b57fd5bf3$/.exec(code);
  if (clone) { result.pattern = "erc1167-exact"; result.target = "0x" + clone[1]; return result; }
  const delegation = /^ef0100([0-9a-f]{40})$/.exec(code);
  if (delegation) { result.pattern = "eip7702-indicator"; result.target = "0x" + delegation[1]; return result; }
  result.pattern = "other-runtime";
  return result;
}
