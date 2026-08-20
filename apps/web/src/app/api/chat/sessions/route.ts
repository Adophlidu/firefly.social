import type { NextRequest } from 'next/server.js';

// Same eve-framework backend apps/chat talks to directly (see apps/chat/src/constants.ts).
// This route exists purely to dodge browser CORS: server-to-server fetches aren't subject
// to it, so proxying through apps/web's own origin needs zero backend allowlist changes,
// unlike a direct browser->EVE_HOST call from this app's origin.
const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

function forwardedAuthHeader(request: NextRequest): HeadersInit {
    const authorization = request.headers.get('authorization');
    return authorization ? { Authorization: authorization } : {};
}

export async function GET(request: NextRequest) {
    const response = await fetch(`${EVE_HOST}/api/sessions`, {
        headers: forwardedAuthHeader(request),
        cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
    });
}
