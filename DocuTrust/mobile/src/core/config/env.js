// Central runtime configuration. Override with EXPO_PUBLIC_API_URL when pointing at a
// remote vault server (e.g. emulator uses 10.0.2.2 instead of localhost).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

// The public-facing web app URL for verification and shares.
export const WEB_APP_URL = 'https://docutrust-verify.vercel.app';

export const APP_NAME = 'DocuTrust';
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

// Both verify and share links now point to the beautiful Vercel UI
export const publicVerifyUrl = (token) => `${WEB_APP_URL}/verify/${token}`;
export const publicShareUrl = (token) => `${WEB_APP_URL}/share/${token}`;