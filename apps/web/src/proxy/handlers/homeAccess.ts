import type { NextRequest, NextResponse } from 'next/server.js';

// The Following feed used to server-redirect signed-out document navigations
// to /signup. It now stays on /following/posts and shows NotLoginFallback
// client-side (same as the other Following tabs). Keep this hook so the proxy
// composition stays stable; return undefined to let the request through.
export function handleHomeAccess(_request: NextRequest): NextResponse | undefined {
    return;
}
