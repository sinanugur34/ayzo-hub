// Public domain-ownership proof; never store API credentials in this variable.
export const dynamic = "force-dynamic";

export function GET() {
  const token = process.env.AYZO_OPENAI_APPS_CHALLENGE;
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
  };
  if (!token || !/^[A-Za-z0-9_-]+$/.test(token)) {
    return new Response("Not configured", { status: 404, headers });
  }
  return new Response(token, { status: 200, headers });
}
