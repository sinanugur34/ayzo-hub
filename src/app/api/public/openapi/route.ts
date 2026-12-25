import { buildPublicApiContract } from "@/lib/account/publicApiContract";

export async function GET() {
  return Response.json(buildPublicApiContract(), { headers: { "Cache-Control": "public, max-age=300" } });
}
