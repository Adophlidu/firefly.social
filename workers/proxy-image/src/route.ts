import { createZodErrorResponseJson } from '@dimensiondev/workers-shared/helpers/createResponseJson.js';
import { fetchWithContext } from '@dimensiondev/workers-shared/helpers/fetchWithContext.js';
import { parseProxyImageContentType } from '@dimensiondev/workers-shared/helpers/parseProxyImageContentType.js';
import { withErrorHandler } from '@dimensiondev/workers-shared/middlewares/withErrorHandler.js';
import { HttpUrl } from '@dimensiondev/workers-shared/schemas/HttpSchema.js';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

const Schema = z.object({
    url: HttpUrl,
});

const ProxyImageRoute = new Hono().get(
    '/',
    zValidator('query', Schema, (result) => {
        if (!result.success) {
            return createZodErrorResponseJson(result.error, {
                status: 400,
            });
        }
    }),
    async (c) =>
        withErrorHandler(async () => {
            const { url } = c.req.valid('query');
            const response = await fetchWithContext(url, {
                context: c,
            });
            if (!response.ok) {
                return new Response('Unable to access the image', {
                    status: response.status,
                    headers: { 'Content-Type': 'application/json' },
                });
            }

            const contentType = parseProxyImageContentType(response.headers.get('content-type'));
            if (!contentType) {
                await response.body?.cancel();
                return new Response('Not a supported image', {
                    status: 415,
                    headers: { 'Content-Type': 'application/json' },
                });
            }

            return new Response(response.body, {
                headers: {
                    'Content-Type': contentType,
                    'Cache-Control': response.headers.get('cache-control') || 'public, max-age=31536000',
                    // The bytes come from any host: never sniff them, and never let them run as a page.
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': 'sandbox',
                    'Content-Disposition': 'attachment',
                },
            });
        }),
);

export { ProxyImageRoute };
