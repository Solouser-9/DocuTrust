import { NextResponse } from "next/server";

function streamFile(res) {
    const headers = new Headers();
    headers.set("Content-Disposition", res.headers.get("Content-Disposition") || "attachment");
    headers.set("Content-Type", res.headers.get("Content-Type") || "application/octet-stream");
    if (res.headers.get("Content-Length")) {
        headers.set("Content-Length", res.headers.get("Content-Length"));
    }
    return new NextResponse(res.body, { status: 200, headers });
}

export async function GET(request, { params }) {
    const { searchParams } = new URL(request.url);
    const ticket = searchParams.get("ticket");
    const API_URL = process.env.API_URL || "https://docutrust-backend-jafu.onrender.com";

    if (!ticket) {
        return NextResponse.json({ error: "Missing download ticket" }, { status: 400 });
    }

    try {
        // 1. Try the most likely route based on the controller
        let res = await fetch(`${API_URL}/api/public/shares/download/${ticket}`);

        // 2. If that 404s, try the alternative route
        if (res.status === 404) {
            res = await fetch(`${API_URL}/api/public/download/${ticket}`);
        }

        // 3. If it still failed, pass the EXACT backend error back to the browser
        if (!res.ok) {
            const errorData = await res.json().catch(() => null);
            return NextResponse.json(
                errorData || { error: `Backend returned status ${res.status}` },
                { status: res.status }
            );
        }

        // 4. Success! Stream the file
        return streamFile(res);
    } catch (error) {
        return NextResponse.json({ error: "Network error connecting to backend" }, { status: 502 });
    }
}