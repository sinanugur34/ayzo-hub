import { buildCoverageEvidence } from "@/lib/coverageEvidence";

export async function GET() {
  return Response.json(buildCoverageEvidence(), {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
