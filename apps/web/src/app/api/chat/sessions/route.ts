import type { NextRequest } from 'next/server.js';

import { EVE_HOST, getEveProxyHeaders } from '#/helpers/eveProxy.js';

export async function GET(request: NextRequest) {
    // Forward `?archived=true` so the host can load the archived-history list.
    const query = request.nextUrl.search;
    const response = await fetch(`${EVE_HOST}/api/sessions${query}`, {
        headers: getEveProxyHeaders(request),
        cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
    });
}
