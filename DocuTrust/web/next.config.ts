import type { NextConfig } from "next";

// The browser never talks to the Java backend: every request is proxied by the
// route handlers under app/api, which read the server-only API_URL env var.
const nextConfig: NextConfig = {};

export default nextConfig;
