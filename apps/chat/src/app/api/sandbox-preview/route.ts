import {
    isAllowedSandboxPreviewUrl,
    isDirectoryListingHtml,
    isSandboxPreviewGone,
    sandboxPreviewContentType,
    sandboxPreviewFileName,
    sandboxPreviewKind,
} from '#/lib/sandboxPreview.js';

const MAX_REDIRECTS = 5;
/** A listing's `<title>` sits in the first few hundred bytes; never read a whole page. */
const LISTING_SNIFF_BYTES = 4096;

/**
 * Only same-origin page fetches may use this proxy. Missing Sec-Fetch-Site means a
 * non-browser client (curl / scripts) and would otherwise turn us into an open
 * `*.vercel.run` proxy; cross-site and same-site are hotlinks or lures.
 */
function isTrustedSameOriginRequest(request: Request): boolean {
    return request.headers.get('sec-fetch-site') === 'same-origin';
}

export async function GET(request: Request) {
    if (!isTrustedSameOriginRequest(request)) return Response.json({ expired: false }, { status: 403 });

    const params = new URL(request.url).searchParams;
    const url = params.get('url');
    if (!url || !isAllowedSandboxPreviewUrl(url)) {
        return Response.json({ expired: false }, { status: 400 });
    }

    if (params.get('download') === '1') return proxy(url, 'attachment');
    if (params.get('listing') === '1') return Response.json({ listing: await sniffDirectoryListing(url) });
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
        const response = await fetchFollowingAllowedRedirects(url, AbortSignal.timeout(15_000));
        if (!response) return Response.json({ expired: false }, { status: 400 });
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

async function sniffDirectoryListing(url: string): Promise<boolean> {
    try {
        const response = await fetchFollowingAllowedRedirects(url, AbortSignal.timeout(8000));
        if (!response?.ok || !response.body) {
            await response?.body?.cancel();
            return false;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let head = '';
        while (head.length < LISTING_SNIFF_BYTES) {
            const { done, value } = await reader.read();
            if (done) break;
            head += decoder.decode(value, { stream: true });
        }

        await reader.cancel();
        return isDirectoryListingHtml(head);
    } catch {
        return false;
    }
}

/** Follows redirects by hand so no request ever leaves for a host outside the allowlist. */
async function fetchFollowingAllowedRedirects(url: string, signal: AbortSignal): Promise<Response | null> {
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        const response = await fetch(current, { redirect: 'manual', signal });
        const location = response.status >= 300 && response.status < 400 ? response.headers.get('location') : null;
        if (!location) return response;

        await response.body?.cancel();
        const next = URL.canParse(location, current) ? new URL(location, current).href : null;
        if (!next || !isAllowedSandboxPreviewUrl(next)) return null;
        current = next;
    }

    return null;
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
