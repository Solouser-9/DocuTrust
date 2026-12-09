import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    const { token } = await params;
    const { searchParams } = new URL(request.url);
    const passcode = searchParams.get("passcode") || "";

    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        // FIX: Send the passcode as a custom header instead of a query string
        const res = await fetch(`${API_URL}/api/public/shares/${token}/view`, {
            headers: {
                "X-Share-Passcode": passcode,
                "Accept": "application/json"
            }
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => null);
            return NextResponse.json(errorData || { error: "View unavailable" }, { status: res.status });
        }

        const headers = new Headers();
        headers.set("Content-Disposition", res.headers.get("Content-Disposition") || "inline");
        headers.set("Content-Type", res.headers.get("Content-Type") || "application/octet-stream");
        if (res.headers.get("Content-Length")) {
            headers.set("Content-Length", res.headers.get("Content-Length"));
        }

        return new NextResponse(res.body, { status: 200, headers });
    } catch (error) {
        return NextResponse.json({ error: "Network error connecting to backend" }, { status: 502 });
    }
}