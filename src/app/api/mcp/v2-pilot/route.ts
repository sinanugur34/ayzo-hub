import { createMcpHttpKeyPilot, isMcpKeyPilotEnabled } from "@/lib/account/mcpHttpKeyPilot";
import { authenticateApiKey } from "@/lib/account/apiKeyAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const handle = createMcpHttpKeyPilot({
    enabled: isMcpKeyPilotEnabled({ VERCEL_ENV: process.env.VERCEL_ENV, AYZO_MCP_V2_KEY_PILOT_ENABLED: process.env.AYZO_MCP_V2_KEY_PILOT_ENABLED }),
    analyze: async downstream => {
      const { POST: analyze } = await import("../../v1/intelligence/route");
      return analyze(downstream);
    },
    authorizeMetadata: async incoming => {
      try {
        const limit = await checkRateLimit({ key: "mcp-key-pilot-metadata:" + getClientIp(incoming), limit: 30, windowMs: 60_000 });
        if (!limit.allowed) return 429;
        const auth = await authenticateApiKey(incoming);
        if (auth.ok) return 200;
        return auth.status === 401 || auth.status === 403 ? auth.status : 503;
      } catch { return 503; }
    },
  });
  return handle(request);
}
