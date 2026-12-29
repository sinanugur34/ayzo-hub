import evidence from "@/lib/research/bitcoin-block-170.json";

export function GET() {
  return Response.json(evidence, { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
}
