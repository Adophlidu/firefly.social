import {
    isAllowedSandboxPreviewUrl,
    isSandboxPreviewGone,
    sandboxPreviewContentType,
    sandboxPreviewFileName,
    sandboxPreviewKind,
} from '#/lib/sandboxPreview.js';

export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const url = params.get('url');
    if (!url || !isAllowedSandboxPreviewUrl(url)) {
        return Response.json({ expired: false }, { status: 400 });
    }

    if (params.get('download') === '1') return proxy(url, 'attachment');
    if (params.get('inline') === '1') {
        // Inline responses render on our origin, so only PDFs (forced type, no scripts) qualify.
        if (sandboxPreviewKind(url) !== 'pdf') return Response.json({ expired: false }, { status: 400 });
        return proxy(url, 'inline');
    }

    try {
        const response = await probe(url);
        const expired = isSandboxPreviewGone(response.status, response.headers.get('x-vercel-error'));
        await response.body?.cancel();
        return Response.json({ expired });
    } catch {
        return Response.json({ expired: false });
    }
}

async function proxy(url: string, disposition: 'attachment' | 'inline') {
    try {
        const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15_000) });
        if (response.url && !isAllowedSandboxPreviewUrl(response.url)) {
            await response.body?.cancel();
            return Response.json({ expired: false }, { status: 400 });
        }
        if (isSandboxPreviewGone(response.status, response.headers.get('x-vercel-error'))) {
            await response.body?.cancel();
            return Response.json({ expired: true }, { status: 410 });
        }
        if (!response.ok) {
            await response.body?.cancel();
            return Response.json({ expired: false }, { status: 502 });
        }

        const fileName = sandboxPreviewFileName(url);
        return new Response(response.body, {
            headers: {
                'Content-Type': sandboxPreviewContentType(url, response.headers.get('content-type')),
                'Content-Disposition': `${disposition}; filename="${fileName}"`,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
                // Chrome's PDF viewer does not render under a CSP sandbox; downloads never render.
                ...(disposition === 'attachment' ? { 'Content-Security-Policy': 'sandbox' } : {}),
            },
        });
    } catch {
        return Response.json({ expired: false }, { status: 502 });
    }
}

async function probe(url: string) {
    const init = { redirect: 'manual' as const, signal: AbortSignal.timeout(8000) };
    const head = await fetch(url, { ...init, method: 'HEAD' });
    if (head.status === 405 || head.status === 501) {
        await head.body?.cancel();
        return fetch(url, { ...init, method: 'GET' });
    }
    return head;
}
