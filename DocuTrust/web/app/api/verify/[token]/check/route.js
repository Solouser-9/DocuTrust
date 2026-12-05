import { backendFetch } from "../../../../../lib/backend";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function POST(req, { params }) {
  const { token } = await params;
  const form = await req.formData();
  const res = await backendFetch(`/api/public/verify/${encodeURIComponent(token)}/check`, { method: "POST", body: form });
  return new Response(res.body, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "application/json" } });
}
