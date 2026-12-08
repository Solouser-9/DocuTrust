import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    const { token } = await params;
    const { searchParams } = new URL(request.url);
    const passcode = searchParams.get("passcode") || "";   // ← forward passcode

    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        const res = await fetch(`${API_URL}/api/public/shares/${token}/download`, {
            headers: {
                ...(passcode ? { "X-Share-Passcode": passcode } : {}),
            },
        });

        if (!res.ok) {
            return NextResponse.json({ error: "Download unavailable" }, { status: res.status });
        }

        const headers = new Headers();
        headers.set("Content-Disposition", res.headers.get("Content-Disposition") || "attachment");
        headers.set("Content-Type", res.headers.get("Content-Type") || "application/octet-stream");
        if (res.headers.get("Content-Length")) {
            headers.set("Content-Length", res.headers.get("Content-Length"));
        }

        return new NextResponse(res.body, { status: 200, headers });
    } catch (error) {
        return NextResponse.json({ error: "Network error" }, { status: 502 });
    }
}