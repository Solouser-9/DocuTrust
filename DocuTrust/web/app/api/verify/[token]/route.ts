import { apiUrl, jsonHeaders, errorEnvelope } from "../../_lib/backend";

export const dynamic = "force-dynamic";

// Server-side proxy: GET /api/verify/:token -> backend GET /api/public/verify/:token
// (JSON mode). The browser never reaches the Java backend directly, so there is no CORS
// surface and API_URL stays server-only. Backend 404/410 envelopes are forwarded unchanged.
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let base: string;
  try {
    base = apiUrl();
  } catch {
    return errorEnvelope(500, "CONFIG_ERROR", "API_URL is not configured on this deployment.");
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${base}/api/public/verify/${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return errorEnvelope(502, "UPSTREAM_UNAVAILABLE", "Verification service is unavailable.");
  }
  const body = await upstream.text();
  return new Response(body, { status: upstream.status, headers: jsonHeaders() });
}
