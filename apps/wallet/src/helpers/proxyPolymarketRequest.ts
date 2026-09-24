/**
 * The only request headers that reach Polymarket. Cookies, `Authorization` and anything else the
 * browser attaches to a same-origin call stay on our side.
 */
const FORWARDED_REQUEST_HEADERS = ['accept'] as const;

/**
 * Response headers dropped before the upstream reply is passed on: the body is re-encoded by the
 * platform, upstream cookies must not land on our origin, and upstream CORS grants would turn
 * this same-origin proxy back into an open one.
 */
const DROPPED_RESPONSE_HEADERS = [
    'content-encoding',
    'content-length',
    'set-cookie',
    'access-control-allow-origin',
    'access-control-allow-credentials',
    'access-control-allow-headers',
    'access-control-allow-methods',
    'access-control-expose-headers',
] as const;

function normalizePath(pathSegments: string | undefined) {
    if (!pathSegments) return '';
    return pathSegments
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
}

/**
 * Same-origin read proxy for a Polymarket API root. The wallet's own pages call it because the
 * browser cannot reach the API directly (CORS); nothing cross-origin does, so the reply carries no
 * CORS headers, and only GET is served: order placement is signed elsewhere and never comes here.
 */
export async function proxyPolymarketRequest(
    request: Request,
    rootUrl: string,
    splatPath: string | undefined,
): Promise<Response> {
    const upstreamUrl = new URL(`${rootUrl}/${normalizePath(splatPath)}`);
    new URL(request.url).searchParams.forEach((value, key) => {
        upstreamUrl.searchParams.append(key, value);
    });

    const upstreamHeaders = new Headers({ accept: 'application/json' });
    for (const name of FORWARDED_REQUEST_HEADERS) {
        const value = request.headers.get(name);
        if (value) upstreamHeaders.set(name, value);
    }

    const upstreamResponse = await fetch(upstreamUrl, {
        method: 'GET',
        headers: upstreamHeaders,
        cache: 'no-store',
        redirect: 'follow',
    });

    const headers = new Headers(upstreamResponse.headers);
    for (const name of DROPPED_RESPONSE_HEADERS) headers.delete(name);

    headers.set('Cache-Control', 'no-store');

    return new Response(await upstreamResponse.arrayBuffer(), {
        status: upstreamResponse.status,
        headers,
    });
}

/** Route handlers for `/api/<name>/$` that read through to `rootUrl`. */
export function createPolymarketProxyHandlers(rootUrl: string) {
    return {
        GET: ({ request, params }: { request: Request; params: { _splat?: string } }) =>
            proxyPolymarketRequest(request, rootUrl, params._splat),
    };
}
