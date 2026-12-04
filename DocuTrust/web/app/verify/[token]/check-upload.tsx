"use client";

import { useState } from "react";

type CheckData = { match: boolean; expected: string | null; actual: string };

export default function CheckUpload({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckData | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset so selecting the same file again re-runs the check.
    e.target.value = "";
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", file);
      // The browser only ever talks to our route handler, which forwards the upload
      // to the Java backend using the server-only API_URL env var.
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}/check`, {
        method: "POST",
        body,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: CheckData;
        error?: { message?: string };
      };
      if (res.ok && json.ok && json.data) {
        setResult(json.data);
      } else {
        setError(json.error?.message ?? "The check could not be completed.");
      }
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 border-t border-slate-100 pt-6">
      <h2 className="text-sm font-semibold">Upload a copy to check</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Optional: upload the copy of the document you were given. Its SHA-256 digest is
        computed server-side and compared with the sealed digest — the file itself is never
        stored.
      </p>

      <label
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
          busy ? "border-slate-200 bg-slate-50" : "border-slate-300 hover:border-primary hover:bg-slate-50"
        }`}
      >
        <input type="file" className="sr-only" onChange={onChange} disabled={busy} />
        <span className="text-sm font-medium text-slate-600">
          {busy ? "Checking your copy…" : "Choose a file (max 25 MB)"}
        </span>
        <span className="text-xs text-slate-400">
          Uploaded once, digested, discarded — nothing is persisted.
        </span>
      </label>

      {error ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-red-50 p-4 text-sm text-danger">{error}</p>
      ) : null}

      {result ? (
        result.match ? (
          <div className="mt-4 rounded-xl border border-success/30 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-success">
              Match — this copy is identical to the sealed document.
            </p>
            <p className="mt-2 break-all font-mono text-xs text-slate-500">SHA-256: {result.actual}</p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-danger/30 bg-red-50 p-4">
            <p className="text-sm font-semibold text-danger">
              No match — this copy does not match the sealed document.
            </p>
            <div className="mt-3 space-y-2 text-xs">
              <p className="break-all font-mono text-slate-500">Sealed: {result.expected ?? "—"}</p>
              <p className="break-all font-mono text-slate-500">Upload: {result.actual}</p>
            </div>
          </div>
        )
      ) : null}
    </section>
  );
}
