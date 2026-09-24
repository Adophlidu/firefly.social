import type { NextRequest } from 'next/server.js';

import { ChatSessionId } from '#/schemas/ChatSessionId.js';

// Same eve-framework backend apps/chat talks to directly (see apps/chat/src/constants.ts).
// This route exists purely to dodge browser CORS: server-to-server fetches aren't subject
// to it, so proxying through apps/web's own origin needs zero backend allowlist changes,
// unlike a direct browser->EVE_HOST call from this app's origin.
const EVE_HOST = process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land';

interface RouteContext {
    params: Promise<{ sessionId: string }>;
}

function forwardedAuthHeader(request: NextRequest): HeadersInit {
    const authorization = request.headers.get('authorization');
    return authorization ? { Authorization: authorization } : {};
}

async function proxy(request: NextRequest, sessionId: string, method: 'PATCH' | 'DELETE') {
    const id = ChatSessionId.safeParse(sessionId);
    if (!id.success) return Response.json({ ok: false, error: 'Invalid session id' }, { status: 400 });

    const response = await fetch(`${EVE_HOST}/api/sessions/${encodeURIComponent(id.data)}`, {
        method,
        headers: {
            ...forwardedAuthHeader(request),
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
