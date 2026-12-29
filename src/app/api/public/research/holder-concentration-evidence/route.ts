import evidence from "@/lib/research/holder-concentration-evidence.json";

export function GET() {
  return Response.json(evidence, { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
}
