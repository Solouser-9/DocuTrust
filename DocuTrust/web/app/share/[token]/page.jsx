"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import CopyHash from "@/components/CopyHash";

function SkeletonResult() {
    return (
        <div className="mt-8 rounded-card border border-line bg-paper p-6 shadow-warm sm:p-8" aria-hidden="true">
            <div className="skeleton h-8 w-2/3 rounded-md mb-4" />
            <div className="skeleton h-4 w-1/3 rounded-md mb-8" />
            <div className="space-y-3">
                <div className="skeleton h-16 w-full rounded-input" />
                <div className="skeleton h-16 w-full rounded-input" />
            </div>
            <div className="mt-8 skeleton h-12 w-full rounded-chip" />
        </div>
    );
}

export default function SharePage() {
    const params = useParams();
    const token = params?.token;
    const [state, setState] = useState({ phase: "loading" });
    const [passcode, setPasscode] = useState("");
    const [isOpening, setIsOpening] = useState(false);
    const [previewData, setPreviewData] = useState(null); // { url, contentType }

    useEffect(() => {
        document.title = "DocuTrust — Shared Document";
    }, []);

    useEffect(() => {
        if (!token) {
            setState({ phase: "error", message: "This link is missing its share token." });
            return;
        }

        let alive = true;
        setState({ phase: "loading" });

        fetch(`/api/shares/${encodeURIComponent(token)}`)
            .then(async (res) => {
                const json = await res.json().catch(() => null);
                if (!alive) return;

                if (res.ok && json && json.ok && json.data) {
                    setState({ phase: "ready", data: json.data });
                } else {
                    setState({
                        phase: "error",
                        message: json?.error?.message ?? "This share link is invalid, expired, or revoked.",
                    });
                }
            })
            .catch(() => {
                if (alive) setState({ phase: "error", message: "The share service is unavailable." });
            });

        return () => { alive = false; };
    }, [token]);

    const handleView = async () => {
        if (state.data.passcodeRequired && !passcode) {
            alert("Please enter the passcode to view.");
            return;
        }
        setIsOpening(true);
        try {
            const res = await fetch(`/api/shares/${token}/view?passcode=${encodeURIComponent(passcode)}`);
            if (!res.ok) {
                const json = await res.json().catch(() => null);
                alert(json?.error?.message || "Failed to load document.");
                return;
            }
            const contentType = res.headers.get('Content-Type') || 'application/octet-stream';
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            setPreviewData({ url, contentType });
        } catch (e) {
            alert("Network error while loading the document.");
        } finally {
            setIsOpening(false);
        }
    };

    const handleDownload = async () => {
        if (state.data.passcodeRequired && !passcode) {
            alert("Please enter the passcode to download.");
            return;
        }

        setIsOpening(true);
        try {
            const openRes = await fetch(`/api/shares/${token}/open`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ passcode })
            });
            const openJson = await openRes.json().catch(() => null);

            if (!openRes.ok || !openJson?.ok) {
                alert(openJson?.error?.message || "Failed to open link. Check your passcode.");
                setIsOpening(false);
                return;
            }

            const ticket = openJson.data?.downloadTicket;
            if (!ticket) {
                alert("A download ticket could not be generated.");
                setIsOpening(false);
                return;
            }

            window.location.href = `/api/shares/${token}/download?ticket=${ticket}`;
        } catch (e) {
            alert("Network error while opening the link.");
        } finally {
            setIsOpening(false);
        }
    };

    // View and download caps are enforced independently by the service; the UI mirrors
    // each cap against its own counter and disables the matching action when it is spent.
    const shareData = state.phase === "ready" ? state.data : null;
    const viewLimitReached = shareData != null && shareData.maxViews != null && (shareData.viewCount ?? 0) >= shareData.maxViews;
    const downloadLimitReached = shareData != null && shareData.maxDownloads != null && (shareData.downloadCount ?? 0) >= shareData.maxDownloads;

    return (
        <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-24 sm:px-6">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-seal-text transition-colors hover:text-ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                    <path d="m12 19-7-7 7-7M19 12H5" />
                </svg>
                Back to DocuTrust
            </Link>

            {state.phase === "loading" && (
                <>
                    <div className="mt-8 flex flex-col items-center gap-4 text-center">
                        <Logo size={44} />
                        <div className="skeleton h-6 w-44 rounded-md" aria-hidden="true" />
                    </div>
                    <SkeletonResult />
                </>
            )}

            {state.phase === "error" && (
                <div className="mt-8 rounded-card border border-line bg-paper p-8 text-center shadow-warm sm:p-10">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-coral/10 text-coral-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8" aria-hidden="true">
                            <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                        </svg>
                    </div>
                    <h1 className="mt-4 font-display text-xl font-bold tracking-tight">Share unavailable</h1>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">{state.message}</p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <Link href="/" className="inline-flex items-center justify-center rounded-chip bg-seal px-5 py-2.5 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-95">
                            Try another link
                        </Link>
                    </div>
                </div>
            )}

            {state.phase === "ready" && state.data && (
                <>
                    <div className="mt-8 flex flex-col items-center gap-4 text-center">
                        <Logo size={44} />
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sage-text">
                            Shared securely
                        </span>
                    </div>

                    <div className="mt-6 rounded-card border border-line bg-paper p-6 shadow-warm sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
                            <div className="min-w-0">
                                <h1 className="break-words font-display text-2xl font-bold tracking-tight">
                                    {state.data.documentTitle || state.data.title || "Shared Document"}
                                </h1>
                                <p className="mt-1 text-sm text-muted">
                                    Shared by {state.data.ownerName || "the issuer"}
                                </p>
                            </div>
                        </div>

                        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-input bg-cream/60 p-4">
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Document Type</dt>
                                <dd className="mt-1 text-sm capitalize">{state.data.docType || "—"}</dd>
                            </div>
                            <div className="rounded-input bg-cream/60 p-4">
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Access Level</dt>
                                <dd className="mt-1 text-sm font-semibold capitalize">{state.data.permission === "download" ? "View + Download" : "View Only"}</dd>
                            </div>
                            <div className="rounded-input bg-cream/60 p-4">
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Views</dt>
                                <dd className="mt-1 text-sm font-semibold">
                                    {state.data.viewCount ?? 0}
                                    {state.data.maxViews != null ? ` / ${state.data.maxViews} max` : " · no limit"}
                                </dd>
                            </div>
                            <div className="rounded-input bg-cream/60 p-4">
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Downloads</dt>
                                <dd className="mt-1 text-sm font-semibold">
                                    {state.data.permission === "download"
                                        ? `${state.data.downloadCount ?? 0}${state.data.maxDownloads != null ? ` / ${state.data.maxDownloads} max` : " · no limit"}`
                                        : "Not available"}
                                </dd>
                            </div>
                        </dl>

                        {state.data.sha256 && (
                            <div className="mt-4">
                                <CopyHash value={state.data.sha256} />
                            </div>
                        )}

                        {state.data.passcodeRequired && (
                            <div className="mt-6 border-t border-line pt-6">
                                <label htmlFor="passcode" className="block text-sm font-semibold text-ink mb-2">
                                    This share is protected. Enter the passcode.
                                </label>
                                <input
                                    id="passcode"
                                    type="password"
                                    value={passcode}
                                    onChange={(e) => setPasscode(e.target.value)}
                                    className="w-full rounded-input border border-line bg-cream px-4 py-2.5 text-ink outline-none focus:border-seal"
                                    placeholder="Enter passcode"
                                />
                            </div>
                        )}

                        <div className="mt-8 border-t border-line pt-6 flex flex-col gap-3">
                            <button
                                onClick={handleView}
                                disabled={isOpening || viewLimitReached}
                                className="flex w-full items-center justify-center gap-2 rounded-chip bg-seal px-6 py-3.5 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
                            >
                                {isOpening ? "Verifying..." : (
                                    <>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                                        </svg>
                                        View Document
                                    </>
                                )}
                            </button>

                            {state.data.permission === "download" && (
                                <button
                                    onClick={handleDownload}
                                    disabled={isOpening || downloadLimitReached}
                                    className="flex w-full items-center justify-center gap-2 rounded-chip border-2 border-seal bg-transparent px-6 py-3.5 text-sm font-bold text-seal-text transition hover:bg-seal/10 active:scale-[0.98] disabled:opacity-50"
                                >
                                    {isOpening ? (
                                        "Verifying..."
                                    ) : (
                                        <>
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                                            </svg>
                                            Download Document
                                        </>
                                    )}
                                </button>
                            )}

                            {viewLimitReached && (
                                <p className="text-center text-xs font-semibold text-coral-text">
                                    View limit reached ({state.data.viewCount ?? 0} / {state.data.maxViews}). This link can no longer be viewed.
                                </p>
                            )}

                            {state.data.permission === "download" && downloadLimitReached && (
                                <p className="text-center text-xs font-semibold text-coral-text">
                                    Download limit reached ({state.data.downloadCount ?? 0} / {state.data.maxDownloads}). This link can no longer be downloaded.
                                </p>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Fully Styled Preview Modal */}
            {previewData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-8">
                    <div className="relative flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-white/10 bg-neutral-900 px-4 py-3">
                            <h3 className="font-display font-bold text-white">
                                {state.data?.documentTitle || state.data?.title || "Document Preview"}
                            </h3>
                            <button
                                onClick={() => {
                                    URL.revokeObjectURL(previewData.url);
                                    setPreviewData(null);
                                }}
                                className="rounded-chip bg-coral px-4 py-2 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-95"
                            >
                                Close Preview
                            </button>
                        </div>

                        {previewData.contentType.startsWith('image/') ? (
                            <div className="flex flex-1 items-center justify-center bg-neutral-900 p-4 overflow-auto">
                                <img
                                    src={previewData.url}
                                    alt="Document Preview"
                                    className="max-h-full max-w-full object-contain rounded-md"
                                />
                            </div>
                        ) : (
                            <iframe
                                src={previewData.url}
                                className="h-full w-full flex-1 bg-neutral-900"
                                title="Document Viewer"
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
