import {
    createErrorResponseJson,
    createZodErrorResponseJson,
} from '@dimensiondev/workers-shared/helpers/createResponseJson.js';
import { withErrorHandler } from '@dimensiondev/workers-shared/middlewares/withErrorHandler.js';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

import {
    buildGiphyRequest,
    buildUpstreamUrl,
    GIF_CACHE_TTL,
    GIF_ENDPOINTS,
    GIF_STALE_TTL,
    GIPHY_CONTENT_TYPES,
} from '#/provider.js';

const SharedSchema = {
    // Opaque upstream cursor, echoed back from a previous page.
    pos: z.string().max(256).optional(),
    // Two-letter region, used by the provider to rank results.
    locale: z
        .string()
        .regex(/^[a-z]{2}$/)
        .optional(),
};

const FeaturedSchema = z.object(SharedSchema);

const SearchSchema = z.object({
    ...SharedSchema,
    q: z.string().min(1).max(100),
});

const GiphySchema = z.object({
    // Which of the picker's four tabs is asking. Defaults to plain GIFs.
    type: z.enum(GIPHY_CONTENT_TYPES).optional(),
    // Absent (or blank) means the trending/default listing rather than a search.
    // The cap is a sanity bound, not the provider's limit: a term longer than
    // GIPHY accepts is truncated in the provider rather than rejected here, so
    // pasting a long string into the picker still returns results.
    q: z.string().max(500).optional(),
    // Kept as strings so the RPC client stays a plain query object; the provider
    // clamps them to the ranges GIPHY accepts.
    offset: z
        .string()
        .regex(/^\d{1,4}$/)
        .optional(),
    limit: z
        .string()
        .regex(/^\d{1,2}$/)
        .optional(),
});

/**
 * Proxies the GIF picker's requests. Two reasons this is not called from the
 * browser: the upstream credentials and options stay server-side, and the cache
 * below collapses identical requests instead of every client issuing its own.
 *
 * Note this deliberately does NOT use fetchWithContext — that forwards the
 * caller's headers upstream, which would hand a third party the viewer's Origin
 * and cookies. A GIF listing needs none of that.
 *
 * Only a 2xx is cached. Under cacheEverything Cloudflare will otherwise pin
 * some error responses too, so one transient upstream 403 — a key hiccup, say —
 * would be served from the edge to every user for the whole TTL, long after the
 * provider recovered. A failure is worth re-asking for; a GIF listing is not.
 */
async function fetchUpstream(url: string, ttl: number) {
    const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': ttl, '300-599': 0 } },
    });

    if (!response.ok) {
        return new Response('Unable to reach the GIF provider', {
            status: response.status,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    return new Response(response.body, {
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `public, max-age=${ttl}, stale-while-revalidate=${GIF_STALE_TTL}`,
        },
    });
}

/**
 * GIPHY powers the composer's four content tabs. The API key is a worker secret
 * (`wrangler secret put GIPHY_API_KEY --config wrangler.jsonc`, or `.dev.vars`
 * locally), which is why the browser cannot call GIPHY itself.
 */
const GiphyRoute = new Hono<{ Bindings: { GIPHY_API_KEY: string } }>().get(
    '/',
    zValidator('query', GiphySchema, (result) => {
        if (!result.success) return createZodErrorResponseJson(result.error, { status: 400 });
    }),
    async (c) =>
        withErrorHandler(async () => {
            const apiKey = c.env.GIPHY_API_KEY;
            if (!apiKey) return createErrorResponseJson('The GIPHY API key is not configured', { status: 500 });

            const { url, ttl } = buildGiphyRequest(c.req.valid('query'), apiKey);
            return fetchUpstream(url, ttl);
        }),
);

const GifRoute = new Hono()
    .get(
        '/featured',
        zValidator('query', FeaturedSchema, (result) => {
            if (!result.success) return createZodErrorResponseJson(result.error, { status: 400 });
        }),
        async (c) =>
            withErrorHandler(async () => {
                const query = c.req.valid('query');
                return fetchUpstream(buildUpstreamUrl(GIF_ENDPOINTS.featured, query), GIF_CACHE_TTL.featured);
            }),
    )
    .get(
        '/search',
        zValidator('query', SearchSchema, (result) => {
            if (!result.success) return createZodErrorResponseJson(result.error, { status: 400 });
        }),
        async (c) =>
            withErrorHandler(async () => {
                const query = c.req.valid('query');
                return fetchUpstream(buildUpstreamUrl(GIF_ENDPOINTS.search, query), GIF_CACHE_TTL.search);
            }),
    )
    // Nested under /gif because the worker's route pattern is `firefly.r2d2.to/gif*`;
    // a sibling top-level path would never reach this worker.
    .route('/giphy', GiphyRoute);

export { GifRoute };
