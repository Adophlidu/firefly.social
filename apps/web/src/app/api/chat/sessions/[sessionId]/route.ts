import type { NextRequest } from 'next/server.js';

import { EVE_HOST, getEveProxyHeaders } from '#/helpers/eveProxy.js';
import { ChatSessionId } from '#/schemas/ChatSessionId.js';

interface RouteContext {
    params: Promise<{ sessionId: string }>;
}

async function proxy(request: NextRequest, sessionId: string, method: 'PATCH' | 'DELETE') {
    const id = ChatSessionId.safeParse(sessionId);
    if (!id.success) return Response.json({ ok: false, error: 'Invalid session id' }, { status: 400 });

    const response = await fetch(`${EVE_HOST}/api/sessions/${encodeURIComponent(id.data)}`, {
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

export async function PATCH(request: NextRequest, { params }: RouteContext) {
    const { sessionId } = await params;
    return proxy(request, sessionId, 'PATCH');
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
    const { sessionId } = await params;
    return proxy(request, sessionId, 'DELETE');
}
