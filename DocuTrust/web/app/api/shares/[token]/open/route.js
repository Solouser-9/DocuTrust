import { NextResponse } from "next/server";

export async function POST(request, { params }) {
    const { token } = await params;
    const body = await request.json().catch(() => ({})); // Grab the passcode from the client

    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    try {
        // Forward the POST request to the backend open endpoint
        const res = await fetch(`${API_URL}/api/public/shares/${token}/open`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(body),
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