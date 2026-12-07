import { attemptUntil } from '@dimensiondev/utils/attemptUntil';
import { FIVE_MINUTES, ONE_HOUR } from '@dimensiondev/workers-shared/constants/duration.js';
import {
    createErrorResponseJson,
    createSuccessResponseJson,
    createZodErrorResponseJson,
} from '@dimensiondev/workers-shared/helpers/createResponseJson.js';
import { withCache } from '@dimensiondev/workers-shared/middlewares/withCache.js';
import { withErrorHandler } from '@dimensiondev/workers-shared/middlewares/withErrorHandler.js';
import { zValidator } from '@hono/zod-validator';
import type { Context } from 'hono';
import { Hono } from 'hono';
import { normalize } from 'viem/ens';
import { z } from 'zod';

import { ChainId } from '#/enums.js';
import { EthereumRpc } from '#/providers/EthereumRpc.js';
import { FireflyDomain } from '#/providers/FireflyDomainAPI.js';

// v2 splits forward and reverse entries; v1 keys mixed them and are never read again.
const VERSION = 2;

/** Short, because names get sold and re-pointed. The index can lag too, so payments should use `/lookup/realtime`. */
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

const RealtimeLookupSchema = z.object({
    domain: LookupSchema.shape.domain.transform((domain, context) => {
        try {
            return normalize(domain);
        } catch {
            context.addIssue({ code: 'custom', message: 'Invalid domain' });
            return z.NEVER;
        }
    }),
});

const ReverseSchema = z.object({
    address: z
        .string()
        .length(42, 'Invalid address length')
        .regex(/^0x[a-fA-F0-9]{40}$/i, 'Invalid address format'),
});

const EnsRoute = new Hono<{
    Bindings: {
        ENS_CACHE: KVNamespace;
        KV: KVNamespace;
        ETHEREUM_RPC_URL?: string;
        REALTIME_RATE_LIMITER: RateLimit;
    };
}>()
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
    // For payments: never cached, and never falls back to the Firefly index, so a failure is an error
    // rather than an old address.
    .get(
        '/lookup/realtime',
        // Every request costs an RPC call, so stop scripts before they reach the node.
        async (c, next) => {
            const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
            const { success } = await c.env.REALTIME_RATE_LIMITER.limit({ key: ip });
            if (!success) return createErrorResponseJson('Too many requests', { status: 429 });
            await next();
        },
        zValidator('query', RealtimeLookupSchema, (result) => {
            if (!result.success) {
                return createZodErrorResponseJson(result.error, {
                    status: 400,
                });
            }
        }),
        async (c) => {
            const response = await withErrorHandler(async () => {
                const { domain } = c.req.valid('query');
                const address = await EthereumRpc.lookup(domain, c.env.ETHEREUM_RPC_URL);
                if (!address) return createSuccessResponseJson({ address: null, domain });
                return createSuccessResponseJson({ address, domain, provider: EthereumRpc.id });
            });
            response.headers.set('cache-control', 'no-store');
            return response;
        },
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
