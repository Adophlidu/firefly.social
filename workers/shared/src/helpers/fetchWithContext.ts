import type { Context } from 'hono';

import { FIREFLY_WORKER_URL } from '#/constants/metadata.js';
import { parseUrl } from '#/helpers/parseUrl.js';

const DEFAULT_UA = 'Mozilla/5.0 (compatible; Firefly/1.0)';

const VERCEL_PROTECTION_BYPASS_HEADER = 'x-vercel-protection-bypass';
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 20;

export async function fetchWithContext(
    input: RequestInfo | URL,
    init: RequestInit & {
        context: Context;
        /**
         * Keep the `User-Agent` the caller set in `init.headers` instead of
         * forcing the default Firefly UA. Only third-party HTML scrapers
         * (oembed / og) need this so crawler-gated pages return SSR markup.
         */
        keepUserAgent?: boolean;
        /** Internal: hops already followed by hand while the bypass secret was attached. */
        redirectCount?: number;
    },
) {
    const mergedHeaders = new Headers();

    // Step 1: Headers from `Request` if input is a Request
    if (input instanceof Request) {
        input.headers.forEach((value, key) => {
            mergedHeaders.set(key, value);
        });
    }

    // Step 2: Headers from context.req.raw.headers (if present)
    if (init.context?.req?.raw?.headers) {
        init.context.req.raw.headers.forEach((value, key) => {
            mergedHeaders.set(key, value);
        });
    }

    // Step 3: Headers from init.headers (takes highest precedence)
    const initHeaders = new Headers(init.headers);
    initHeaders.forEach((value, key) => {
        mergedHeaders.set(key, value);
    });

    // Step 4: Ensure Content-Type is set
    if (!mergedHeaders.has('Content-Type')) {
        mergedHeaders.set('Content-Type', 'application/json');
    }

    // Step 5: Override UA (unless the caller opted out via `keepUserAgent`)
    if (!init.keepUserAgent) {
        mergedHeaders.set('User-Agent', DEFAULT_UA);
    }

    // Step 6: Override Referer
    mergedHeaders.set('Referer', FIREFLY_WORKER_URL);

    // Step 7: The bypass secret only goes to our own hosts; any `*.vercel.app` name can be registered by anyone.
    mergedHeaders.delete(VERCEL_PROTECTION_BYPASS_HEADER);
    const url = input instanceof URL ? input : input instanceof Request ? parseUrl(input.url) : parseUrl(input);
    const bypassSecret = (init.context?.env as { VERCEL_PROTECTION_BYPASS?: string } | undefined)
        ?.VERCEL_PROTECTION_BYPASS;
    const withBypass = !!bypassSecret && !!url && isFireflyHost(url);
    if (withBypass) {
        mergedHeaders.set(VERCEL_PROTECTION_BYPASS_HEADER, bypassSecret);
    }

    // fetch keeps custom headers across cross-origin redirects, so follow them by hand
    // and let each hop decide on the secret again.
    const followManually = withBypass && (init.redirect ?? 'follow') === 'follow';
    const response = await fetch(input, {
        ...init.context?.req?.raw,
        ...init,
        headers: mergedHeaders,
        redirect: followManually ? 'manual' : init.redirect,
    });

    const location = response.headers.get('Location');
    if (!followManually || !REDIRECT_STATUSES.has(response.status) || !location) return response;
    if ((init.redirectCount ?? 0) >= MAX_REDIRECTS) throw new Error('Too many redirects');

    const method = (init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const keepMethod =
        response.status === 307 || response.status === 308 || (method !== 'POST' && response.status !== 303);
    mergedHeaders.delete(VERCEL_PROTECTION_BYPASS_HEADER);
    return fetchWithContext(new URL(location, url), {
        ...init,
        headers: mergedHeaders,
        method: keepMethod ? method : 'GET',
        body: keepMethod ? init.body : undefined,
        redirectCount: (init.redirectCount ?? 0) + 1,
    });
}

function isFireflyHost(url: URL) {
    return url.hostname === 'firefly.social' || url.hostname.endsWith('.firefly.social');
}
