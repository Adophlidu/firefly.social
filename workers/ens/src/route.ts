import { attemptUntil } from '@dimensiondev/utils/attemptUntil';
import { FIVE_MINUTES, ONE_HOUR } from '@dimensiondev/workers-shared/constants/duration.js';
import {
    createSuccessResponseJson,
    createZodErrorResponseJson,
} from '@dimensiondev/workers-shared/helpers/createResponseJson.js';
import { withCache } from '@dimensiondev/workers-shared/middlewares/withCache.js';
import { withErrorHandler } from '@dimensiondev/workers-shared/middlewares/withErrorHandler.js';
import { zValidator } from '@hono/zod-validator';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { z } from 'zod';

import { ChainId } from '#/enums.js';
import { FireflyDomain } from '#/providers/FireflyDomainAPI.js';

// v2 splits forward and reverse entries; v1 keys mixed them and are never read again.
const VERSION = 2;

/** Wallet Send pays the forward answer, so a sold or re-pointed name must not stay cached for long. */
const FORWARD_TTL = FIVE_MINUTES;
/** A reverse answer is only a display label. */
const REVERSE_TTL = ONE_HOUR;

function getForwardCacheKey(domain: string) {
    return `ens:${VERSION}:forward:${encodeURIComponent(domain.toLowerCase())}`;
}

function getReverseCacheKey(address: string) {
    return `ens:${VERSION}:reverse:${address.toLowerCase()}`;
}

async function lookup(domain: string, c: Context) {
    return attemptUntil(
        [FireflyDomain].map((x) => async () => [x.id, await x.lookup(ChainId.Mainnet, domain, c)] as const),
        ['', ''] as const,
        (result) => !result?.[1],
        true,
    );
}

async function reverse(address: string, c: Context) {
    return attemptUntil(
        [FireflyDomain].map((x) => async () => [x.id, await x.reverse(ChainId.Mainnet, address, c)] as const),
        ['', ''] as const,
        (result) => !result?.[1],
        true,
    );
}

const LookupSchema = z.object({
    domain: z.string().min(1, 'Missing domain').max(255, 'Domain too long'),
});

const ReverseSchema = z.object({
    address: z
        .string()
        .length(42, 'Invalid address length')
        .regex(/^0x[a-fA-F0-9]{40}$/i, 'Invalid address format'),
});

const EnsRoute = new Hono<{ Bindings: { ENS_CACHE: KVNamespace; KV: KVNamespace } }>()
    .get(
        '/lookup',
        zValidator('query', LookupSchema, (result) => {
            if (!result.success) {
                return createZodErrorResponseJson(result.error, {
                    status: 400,
                });
            }
        }),
        async (c) =>
            withErrorHandler(async () => {
                const { domain } = c.req.valid('query');
                const result = await withCache({
                    context: c,
                    ttl: FORWARD_TTL,
                    getKey: () => getForwardCacheKey(domain),
                    getCache: () => c.env.ENS_CACHE,
                    isValidCache: (result) => !!result.address,
                    compute: async () => {
                        const [provider, address] = await lookup(domain, c);
                        if (!address) return { address: null, domain };
                        return { address, domain, provider };
                    },
                });
                return createSuccessResponseJson(result);
            }),
    )
    .get(
        '/reverse',
        zValidator('query', ReverseSchema, (result) => {
            if (!result.success) {
                return createZodErrorResponseJson(result.error, {
                    status: 400,
                });
            }
        }),
        (c) =>
            withErrorHandler(async () => {
                const { address } = c.req.valid('query');
                const result = await withCache({
                    context: c,
                    ttl: REVERSE_TTL,
                    getKey: () => getReverseCacheKey(address),
                    getCache: () => c.env.ENS_CACHE,
                    isValidCache: (result) => !!result.domain,
                    compute: async () => {
                        const [provider, domain] = await reverse(address, c);
                        if (!domain) return { domain: null, address };
                        // A reverse record is a claim by the address owner; show it only when the
                        // name resolves back to the same address.
                        const [, resolved] = await lookup(domain, c);
                        if (resolved?.toLowerCase() !== address.toLowerCase()) return { domain: null, address };
                        return { address, domain, provider };
                    },
                });
                return createSuccessResponseJson(result);
            }),
    );

export { EnsRoute };
