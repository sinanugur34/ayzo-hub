import evidence from "@/lib/research/solana-bundle-evidence.json";

export function GET() {
  return Response.json(evidence, { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
}
