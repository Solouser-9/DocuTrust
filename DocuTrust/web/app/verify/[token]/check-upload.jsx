"use client";

import { useRef, useState } from "react";

const MAX_BYTES = 25 * 1024 * 1024; // mirrors the backend 25 MB cap

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadIcon() {
  return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-muted" aria-hidden="true">
        <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
        <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
      </svg>
  );
}

function CheckCircleIcon() {
  return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
      </svg>
  );
}

function AlertIcon() {
  return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
  );
}

export default function CheckUpload({ token }) {
  const inputRef = useRef(null);
  const [lastFile, setLastFile] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | busy | match | mismatch | error
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    setPhase("idle");
    setMessage("");
    setResult(null);
    setLastFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const openPicker = () => {
    if (phase !== "busy") inputRef.current?.click();
  };

  const onKeyDown = (event) => {
    if (phase === "busy") return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  };

  const check = async (file) => {
    if (!file || phase === "busy") return;
    setLastFile(file);
    if (file.size > MAX_BYTES) {
      setMessage("Files must be 25 MB or smaller.");
      setPhase("error");
      return;
    }
    setPhase("busy");
    setMessage("");
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/verify/${encodeURIComponent(token)}/check`, {
        method: "POST",
        body,
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json && json.ok && json.data) {
        setResult(json.data);
        setPhase(json.data.match ? "match" : "mismatch");
      } else {
        setMessage(json?.error?.message ?? "The check could not be completed.");
        setPhase("error");
      }
    } catch {
      setMessage("Network error — please try again.");
      setPhase("error");
    }
  };

  const onPick = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (file) check(file);
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) check(file);
  };

  return (
      <section className="mt-8 border-t border-line pt-8">
        <h2 className="font-display text-lg font-bold tracking-tight">Check a copy you hold</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Optional: upload the copy of the document you were given. Its SHA-256 digest is computed
          server-side and compared with the sealed digest — the file itself is never stored.
        </p>

        <div
            role="button"
            tabIndex={phase === "busy" ? -1 : 0}
            aria-label="Drop or select a file to check its digest"
            aria-disabled={phase === "busy"}
            onClick={openPicker}
            onKeyDown={onKeyDown}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`mt-4 flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed px-4 py-8 text-center transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-seal/30 ${
                dragging ? "border-seal bg-cream" : "border-line bg-paper hover:border-seal"
            }`}
        >
          <input
              ref={inputRef}
              type="file"
              className="sr-only"
              onChange={onPick}
              disabled={phase === "busy"}
              aria-label="Choose a document copy to check"
          />
          {phase === "busy" ? (
              <>
            <span
                className="spin inline-block h-6 w-6 rounded-full border-2 border-line border-t-seal"
                aria-hidden="true"
            />
                <p className="text-sm font-semibold">Digesting {lastFile?.name || "your file"}…</p>
                <p className="text-xs text-muted">Uploaded once, digested, discarded — nothing is persisted.</p>
              </>
          ) : (
              <>
                <UploadIcon />
                <p className="text-sm font-semibold">
                  {lastFile ? `Re-check ${lastFile.name} · ${formatBytes(lastFile.size)}` : "Drop a file here"}
                </p>
                <p className="text-xs text-muted">
                  PDF, DOC/DOCX, or images — up to 25 MB. Digested and discarded.
                </p>
                <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openPicker();
                    }}
                    className="mt-1 inline-flex items-center justify-center rounded-chip border border-line bg-paper px-4 py-2 text-sm font-bold text-ink transition hover:border-seal hover:text-seal-text active:scale-95"
                >
                  Choose a file
                </button>
              </>
          )}
        </div>

        {phase === "match" && result ? (
            <div className="mt-4 rounded-input border border-sage/40 bg-sage/10 p-4" role="status">
              <p className="flex items-center gap-2 text-sm font-bold text-sage-text">
                <CheckCircleIcon />
                Match — this copy is identical to the sealed document.
              </p>
              <p className="mt-2 break-all font-mono text-xs text-muted">SHA-256: {result.actual}</p>
              <button
                  type="button"
                  onClick={reset}
                  className="mt-3 text-xs font-bold text-seal-text underline-offset-2 transition hover:underline"
              >
                Check another file
              </button>
            </div>
        ) : null}

        {phase === "mismatch" && result ? (
            <div className="mt-4 rounded-input border border-coral/40 bg-coral/10 p-4" role="alert">
              <p className="flex items-center gap-2 text-sm font-bold text-coral-text">
                <AlertIcon />
                No match — this copy does not match the sealed document.
              </p>
              <div className="mt-3 space-y-1.5 text-xs">
                <p className="break-all font-mono text-muted">Sealed: {result.expected ?? "—"}</p>
                <p className="break-all font-mono text-muted">Upload: {result.actual}</p>
              </div>
              <button
                  type="button"
                  onClick={reset}
                  className="mt-3 text-xs font-bold text-seal-text underline-offset-2 transition hover:underline"
              >
                Check another file
              </button>
            </div>
        ) : null}

        {phase === "error" ? (
            <div className="mt-4 rounded-input border border-coral/40 bg-coral/10 p-4" role="alert">
              <p className="flex items-center gap-2 text-sm font-bold text-coral-text">
                <AlertIcon />
                {message || "The check could not be completed."}
              </p>
              {lastFile ? <p className="mt-1 break-all text-xs text-muted">File: {lastFile.name}</p> : null}
              <button
                  type="button"
                  onClick={reset}
                  className="mt-3 text-xs font-bold text-seal-text underline-offset-2 transition hover:underline"
              >
                Try another file
              </button>
            </div>
        ) : null}
      </section>
  );
}