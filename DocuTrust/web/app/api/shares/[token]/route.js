import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    // FIX: Await the params for Next.js 15/16
    const { token } = await params;
    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        const res = await fetch(`${API_URL}/api/public/shares/${token}`, {
            headers: { Accept: "application/json" },
            next: { revalidate: 0 }, // Disabling cache so we always get fresh data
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