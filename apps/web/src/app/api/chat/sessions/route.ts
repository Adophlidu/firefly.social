import type { NextRequest } from 'next/server.js';

import { EVE_HOST, getEveProxyHeaders } from '#/helpers/eveProxy.js';

export async function GET(request: NextRequest) {
    const response = await fetch(`${EVE_HOST}/api/sessions`, {
        headers: getEveProxyHeaders(request),
        cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
    });
}
