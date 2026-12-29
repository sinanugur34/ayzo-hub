import evidence from "@/lib/research/role-and-bridge-evidence.json";
export function GET() { return Response.json(evidence, { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } }); }
