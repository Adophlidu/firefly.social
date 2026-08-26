import { FIVE_MINUTES, ONE_DAY } from '@dimensiondev/workers-shared/constants/duration.js';
import { withCache } from '@dimensiondev/workers-shared/middlewares/withCache.js';
import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

import { searchToken } from '#/searchToken.js';
import { searchTokens } from '#/searchTokens.js';

// cache version
// v3: /search responses carry live market data (price, 24h change) — they were
// previously pinned in KV for a year, serving months-old prices. Bump to abandon
// every stale entry, and keep the TTL short enough that prices stay near-live.
const SINGLE_VERSION = 3;
const BULK_VERSION = 3;

const coerceBoolean = z.coerce.boolean();
const SearchQuerySchema = z.object({
    coingecko_id: z.string().nullable().optional(),
    network: z.string().optional(),
    chain_id: z.coerce.number().optional(),
    address: z.string().optional(),
    token_symbol: z.string().optional(),
    localization: coerceBoolean.optional(),
    tickers: coerceBoolean.optional(),
    market_data: coerceBoolean.optional(),
    community_data: coerceBoolean.optional(),
    developer_data: coerceBoolean.optional(),
    sparkline: coerceBoolean.optional(),
});

const SearchBulkQuerySchema = z.object({
    keyword: z.string(),
    fuzzy: coerceBoolean.optional(),
});

function getSearchCacheKey(queries: z.infer<typeof SearchQuerySchema>) {
    return `token:${SINGLE_VERSION}:${Object.entries(queries)
        .map(([k, v]) => `${k}=${v}`)
        .join('_')}`;
}

function getSearchBulkCacheKey(keyword: string, fuzzy: boolean) {
    return `token-bulk:${BULK_VERSION}:${keyword}:${fuzzy}`;
}

const TokenRoute = new Hono<{ Bindings: { TOKEN_CACHE: KVNamespace; KV: KVNamespace } }>()
    .get(
        '/search',
        zValidator('query', SearchQuerySchema, (result, c) => {
            if (!result.success) {
                return c.json({ success: false, error: { code: 40001, message: result.error.message } }, 400);
            }
            return;
        }),
        async (c) => {
            const { ...queries } = c.req.valid('query');
            const cacheKey = getSearchCacheKey(queries);
            const token = await withCache({
                context: c,
                ttl: FIVE_MINUTES,
                getKey: () => cacheKey,
                getCache: () => c.env.TOKEN_CACHE,
                isValidCache: (result) => result !== null,
                compute: async () => searchToken(queries, c),
            });
            return c.json({ success: true, data: token });
        },
    )
    .get(
        '/search-bulk',
        zValidator('query', SearchBulkQuerySchema, (result, c) => {
            if (!result.success) {
                return c.json({ success: false, error: { code: 40001, message: result.error.message } }, 400);
            }
            return;
        }),
        async (c) => {
            const { keyword, fuzzy = true } = c.req.valid('query');
            const tokens = await withCache({
                context: c,
                ttl: ONE_DAY,
                getKey: () => getSearchBulkCacheKey(keyword, fuzzy),
                getCache: () => c.env.TOKEN_CACHE,
                compute: async () => searchTokens(keyword, fuzzy, c),
            });
            return c.json({ success: true, data: tokens });
        },
    );

export { TokenRoute };
