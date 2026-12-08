import { NextResponse } from "next/server";

export async function GET(request, { params }) {
    const token = params.token;
    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        const res = await fetch(`${API_URL}/api/public/shares/${token}`, {
            headers: { Accept: "application/json" },
            next: { revalidate: 60 },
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