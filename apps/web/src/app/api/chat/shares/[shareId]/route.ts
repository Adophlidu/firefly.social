import type { NextRequest } from 'next/server.js';

import { EVE_HOST, getEveProxyHeaders } from '#/helpers/eveProxy.js';
import { ChatShareId } from '#/schemas/ChatShareId.js';

interface RouteContext {
    params: Promise<{ shareId: string }>;
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
    const id = ChatShareId.safeParse((await params).shareId);
    if (!id.success) return Response.json({ ok: false, error: 'Invalid share id' }, { status: 400 });

    const response = await fetch(`${EVE_HOST}/api/shares/${encodeURIComponent(id.data)}`, {
        method: 'DELETE',
        headers: getEveProxyHeaders(request),
        cache: 'no-store',
    });

    return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') ?? 'application/json' },
    });
}
