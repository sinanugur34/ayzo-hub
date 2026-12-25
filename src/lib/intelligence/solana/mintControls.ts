import { isAddress } from "@solana/kit";

export const LEGACY_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

type Observation = { extension: string; label: string; fields: { name: string; value: string }[] };
export type MintControls = {
  program: "legacy-token" | "token-2022" | "unknown";
  coverage: "partial" | "unavailable" | "not-applicable";
  rpcSlot: number | null;
  observations: Observation[];
  unassessedExtensions: string[];
  limitation: string;
};

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function authority(value: unknown): string {
  return value === null ? "None reported" : typeof value === "string" && isAddress(value) ? value : "Unavailable";
}
function unsigned(value: unknown): string {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? String(value)
    : typeof value === "string" && /^\d{1,20}$/.test(value) ? value : "Unavailable";
}
function booleanText(value: unknown): string {
  return value === true ? "True" : value === false ? "False" : "Unavailable";
}
function feeFields(value: unknown, label: string) {
  const state = record(value);
  const bps = unsigned(state?.transferFeeBasisPoints);
  return [
    { name: label + " epoch", value: unsigned(state?.epoch) },
    { name: label + " basis points", value: bps !== "Unavailable" && Number(bps) <= 10000 ? bps : "Unavailable" },
    { name: label + " maximum raw fee", value: unsigned(state?.maximumFee) },
  ];
}

/** Only parse the existing getAccountInfo jsonParsed mint response; no extra RPC calls. */
export function observeMintControls(owner: unknown, info: unknown, slot: unknown): MintControls {
  const rpcSlot = typeof slot === "number" && Number.isSafeInteger(slot) && slot >= 0 ? slot : null;
  const program = owner === TOKEN_2022_PROGRAM ? "token-2022" : owner === LEGACY_TOKEN_PROGRAM ? "legacy-token" : "unknown";
  const result: MintControls = { program, coverage: "unavailable", rpcSlot, observations: [], unassessedExtensions: [],
    limitation: "RPC-parsed mint state only. This is not a simulation, complete control audit, or safety verdict." };
  if (program === "legacy-token") {
    result.coverage = "not-applicable";
    return result;
  }
  const extensions = record(info)?.extensions;
  if (program !== "token-2022" || !Array.isArray(extensions)) return result;
  result.coverage = "partial";
  const seen = new Set<string>();
  const add = (extension: string, label: string, fields: Observation["fields"]) => {
    result.observations.push({ extension, label, fields });
  };
  for (const item of extensions.slice(0, 64)) {
    const entry = record(item);
    const extension = entry?.extension;
    if (typeof extension !== "string" || !/^[A-Za-z][A-Za-z0-9]{0,63}$/.test(extension)) {
      result.unassessedExtensions.push("unparseable");
      continue;
    }
    if (seen.has(extension)) {
      result.unassessedExtensions.push("duplicate:" + extension);
      continue;
    }
    seen.add(extension);
    const state = record(entry?.state);
    const field = (name: string, value: string) => ({ name, value });
    switch (extension) {
      case "permanentDelegate":
        add(extension, "Permanent delegate configuration", [field("Delegate", authority(state?.delegate))]); break;
      case "transferHook":
        add(extension, "Transfer hook configuration", [field("Hook program", authority(state?.programId)), field("Update authority", authority(state?.authority))]); break;
      case "transferFeeConfig":
        add(extension, "Transfer fee configuration", [
          field("Fee config authority", authority(state?.transferFeeConfigAuthority)),
          field("Withdraw withheld authority", authority(state?.withdrawWithheldAuthority)),
          ...feeFields(state?.olderTransferFee, "Older fee"), ...feeFields(state?.newerTransferFee, "Newer fee"),
        ]); break;
      case "defaultAccountState": {
        const accountState = state?.accountState;
        add(extension, "Default account state", [field("State", accountState === "frozen" || accountState === "initialized" || accountState === "uninitialized" ? accountState : "Unavailable")]); break;
      }
      case "mintCloseAuthority":
        add(extension, "Mint close configuration", [field("Close authority", authority(state?.closeAuthority))]); break;
      case "nonTransferable":
        add(extension, "Non-transferable extension reported", []); break;
      case "pausable":
        add(extension, "Pause configuration", [field("Authority", authority(state?.authority)), field("Paused", booleanText(state?.paused))]); break;
      default: result.unassessedExtensions.push(extension);
    }
  }
  if (extensions.length > 64) result.unassessedExtensions.push("additional-extensions-omitted");
  return result;
}
