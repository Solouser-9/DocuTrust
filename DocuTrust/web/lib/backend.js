const RETRY_STATUS = new Set([502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const base = () => (process.env.API_URL || "").replace(/\/+$/, "");
const unavailable = () =>
  Response.json({ ok: false, error: { code: "UNAVAILABLE", message: "Verification service is unavailable." } }, { status: 503 });

export async function backendFetch(path, init = {}, budgetMs = 55000) {
  const root = base();
  if (!root) return unavailable();
  const deadline = Date.now() + budgetMs;
  let delay = 800;
  while (Date.now() < deadline) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), Math.min(9000, Math.max(1000, deadline - Date.now())));
    try {
      const res = await fetch(root + path, { ...init, signal: ctl.signal, cache: "no-store" });
      clearTimeout(timer);
      if (RETRY_STATUS.has(res.status) && Date.now() < deadline) { await sleep(delay); delay = Math.min(delay * 2, 8000); continue; }
      return res;
    } catch {
      clearTimeout(timer);
      if (Date.now() >= deadline) break;
      await sleep(delay); delay = Math.min(delay * 2, 8000);
    }
  }
  return unavailable();
}
