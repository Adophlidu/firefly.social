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

/**
 * Settings' "Archive all" (`{ isArchived: true }`) and "Delete all"; the agent answers `{ count }`.
 * The query is forwarded as-is: the agent refuses both without `?all=true`, so a single-thread
 * call that lost its id (`/api/chat/sessions/`) cannot reach every thread.
 */
async function proxyAll(request: NextRequest, method: 'PATCH' | 'DELETE') {
    const response = await fetch(`${EVE_HOST}/api/sessions${request.nextUrl.search}`, {
        method,
        headers: {
            ...getEveProxyHeaders(request),
            ...(method === 'PATCH' ? { 'Content-Type': 'application/json' } : {}),
        },
        body: method === 'PATCH' ? await request.text() : undefined,
        cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
    });
}

export async function PATCH(request: NextRequest) {
    return proxyAll(request, 'PATCH');
}

export async function DELETE(request: NextRequest) {
    return proxyAll(request, 'DELETE');
}
