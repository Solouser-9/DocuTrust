// Shared by the route handlers under app/api. Resolves the Java backend base URL
// from the server-only API_URL env var — this value is never shipped to the browser.
export function apiUrl(): string {
  const raw = process.env.API_URL?.trim();
  if (!raw) throw new Error("API_URL is not configured");
  return raw.replace(/\/+$/, "");
}

export function jsonHeaders(): HeadersInit {
  return { "content-type": "application/json; charset=utf-8" };
}

// Mirrors the backend error envelope: {ok:false, error:{code,message}}.
export function errorEnvelope(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ ok: false, error: { code, message } }), {
    status,
    headers: jsonHeaders(),
  });
}
