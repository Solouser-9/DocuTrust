import { backendFetch } from "../../../../lib/backend";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(_req, { params }) {
  const { token } = await params;
  const res = await backendFetch(`/api/public/verify/${encodeURIComponent(token)}`);
  return new Response(res.body, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "application/json" } });
}
