import { createInterface } from "node:readline";
import { createLocalMcpAdapter } from "../src/lib/account/localMcpAdapter";

const adapter = createLocalMcpAdapter({ apiKey: process.env.AYZO_API_KEY });
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });

async function main() {
  // Sequential processing bounds concurrency and avoids automatic retries.
  for await (const line of lines) {
    let response: unknown;
    if (Buffer.byteLength(line, "utf8") > 16 * 1024) {
      response = { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } };
    } else {
      try { response = await adapter(JSON.parse(line)); }
      catch { response = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid request" } }; }
    }
    if (response !== undefined) process.stdout.write(JSON.stringify(response) + "\n");
  }
}

void main().catch(() => { process.exitCode = 1; });
