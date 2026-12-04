import { apiUrl, jsonHeaders, errorEnvelope } from "../../../_lib/backend";

export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024; // mirrors the backend 25 MB cap

// Server-side proxy: POST /api/verify/:token/check -> backend
// POST /api/public/verify/:token/check. The browser posts multipart form-data with a
// "file" field; we re-forward it to the backend and pass the JSON envelope through.
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let base: string;
  try {
    base = apiUrl();
  } catch {
    return errorEnvelope(500, "CONFIG_ERROR", "API_URL is not configured on this deployment.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorEnvelope(400, "VALIDATION_ERROR", "Expected a multipart form with a \"file\" field.");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return errorEnvelope(400, "VALIDATION_ERROR", "Attach the document copy as the \"file\" field.");
  }
  if (file.size > MAX_BYTES) {
    return errorEnvelope(413, "FILE_TOO_LARGE", "Files must be 25 MB or smaller.");
  }

  let upstream: Response;
  try {
    const body = new FormData();
    body.append("file", file, file.name || "document");
    upstream = await fetch(`${base}/api/public/verify/${encodeURIComponent(token)}/check`, {
      method: "POST",
      body,
    });
  } catch {
    return errorEnvelope(502, "UPSTREAM_UNAVAILABLE", "Verification service is unavailable.");
  }
  const text = await upstream.text();
  return new Response(text, { status: upstream.status, headers: jsonHeaders() });
}
