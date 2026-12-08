import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    const { token } = await params;
    const { searchParams } = new URL(request.url);
    const passcode = searchParams.get("passcode") || "";   // ← forward passcode

    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        const res = await fetch(`${API_URL}/api/public/shares/${token}`, {
            headers: {
                Accept: "application/json",
                // The backend expects the passcode in a header (commonly `X-Share-Passcode`).
                // Adjust the header name to match what your backend actually uses.
                ...(passcode ? { "X-Share-Passcode": passcode } : {}),
            },
            next: { revalidate: 0 },
        });

        const data = await res.json().catch(() => null);
        return NextResponse.json(data, { status: res.status });
    } catch (error) {
        return NextResponse.json(
            { ok: false, error: { message: "The share service is unavailable." } },
            { status: 502 }
        );
    }
}