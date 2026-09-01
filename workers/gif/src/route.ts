import { createZodErrorResponseJson } from '@dimensiondev/workers-shared/helpers/createResponseJson.js';
import { withErrorHandler } from '@dimensiondev/workers-shared/middlewares/withErrorHandler.js';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

import { buildUpstreamUrl, GIF_CACHE_TTL, GIF_ENDPOINTS, GIF_STALE_TTL } from '#/provider.js';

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

/**
 * Proxies the GIF picker's requests. Two reasons this is not called from the
 * browser: the upstream credentials and options stay server-side, and the cache
 * below collapses identical requests instead of every client issuing its own.
 *
 * Note this deliberately does NOT use fetchWithContext — that forwards the
 * caller's headers upstream, which would hand a third party the viewer's Origin
 * and cookies. A GIF listing needs none of that.
 */
async function fetchUpstream(url: string, ttl: number) {
    const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cf: { cacheEverything: true, cacheTtl: ttl },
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
    );

export { GifRoute };
