"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

// Accept a full verify link (.../verify/<token> or .../api/public/verify/<token>)
// or a bare token. Anything else is passed through untouched - the verify page
// renders its "not available" state for unknown values.
function extractToken(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/verify\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : trimmed;
}

export default function LandingPage() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const token = useMemo(() => extractToken(value), [value]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10 text-text">
      <div className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/60 sm:p-10">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
            D
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight">DocuTrust</h1>
            <p className="text-sm text-slate-500">Public document verification</p>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-600">
          Paste the verification link or token that came with your document. DocuTrust shows the
          sealed metadata and lets you check whether a copy you hold is byte-identical to the
          version the issuer approved.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (token) router.push(`/verify/${encodeURIComponent(token)}`);
          }}
          className="mt-6 space-y-4"
        >
          <label htmlFor="token" className="block text-sm font-medium">
            Verification link or token
          </label>
          <input
            id="token"
            name="token"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="https://example.com/verify/<token>  or  <token>"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25"
          />
          <button
            type="submit"
            disabled={!token}
            className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Verify document
          </button>
        </form>

        <p className="mt-6 text-xs leading-relaxed text-slate-400">
          Documents stay encrypted in the issuer vault. Verification compares integrity
          metadata only - no document contents are ever exposed or stored.
        </p>
      </div>
    </main>
  );
}
