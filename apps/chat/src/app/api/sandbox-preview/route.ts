import { isAllowedSandboxPreviewUrl, isSandboxPreviewGone } from '#/lib/sandboxPreview.js';

export async function GET(request: Request) {
    const url = new URL(request.url).searchParams.get('url');
    if (!url || !isAllowedSandboxPreviewUrl(url)) {
        return Response.json({ expired: false }, { status: 400 });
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

async function probe(url: string) {
    const init = { redirect: 'manual' as const, signal: AbortSignal.timeout(8000) };
    const head = await fetch(url, { ...init, method: 'HEAD' });
    if (head.status === 405 || head.status === 501) {
        await head.body?.cancel();
        return fetch(url, { ...init, method: 'GET' });
    }
    return head;
}
