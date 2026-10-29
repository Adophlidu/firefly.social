import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { getHeadersWithZodSchema } from '#/helpers/getHeadersWithZodSchema.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { getTruthSocialPostById } from '#/providers/firefly/endpoint/getTruthSocialPostById.js';
import { getWalletProfileByAddressOrEns } from '#/providers/firefly/endpoint/getWalletProfileByAddressOrEns.js';
import { getPostByShortId } from '#/providers/firefly/farcaster-hub-v3/getPostByShortId.js';
import { createFireflyRequestFetcher, type FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';

const HeadersSchema = z.object({
    authorization: z.string().min(1, 'Unauthorized').optional(),
});

const BodySchema = z.object({
    method: z.string().min(1, 'Method name is required'),
    params: z.record(z.unknown()).optional().default({}),
});

// Method-specific parameter schemas
const MethodParamSchemas = {
    getPostByShortId: z.object({
        shortId: z.string(),
        handle: z.string(),
        profileId: z.string().nullable().optional(),
    }),
    getTruthSocialPostById: z.object({
        truthId: z.string(),
    }),
    getWalletProfileByAddressOrEns: z.object({
        addressOrEns: z.string(),
        isAuthRequired: z.boolean().default(false),
    }),
};

const availableMethodsList = Object.keys(MethodParamSchemas);

async function invokeMethod(method: string, params: Record<string, unknown>, fetcher: FireflyFetcher) {
    switch (method) {
        case 'getPostByShortId': {
            const parsed = MethodParamSchemas.getPostByShortId.parse(params);
            return getPostByShortId(parsed.shortId, parsed.handle, parsed.profileId ?? undefined, fetcher);
        }
        case 'getTruthSocialPostById': {
            const parsed = MethodParamSchemas.getTruthSocialPostById.parse(params);
            return getTruthSocialPostById(parsed.truthId, fetcher);
        }
        case 'getWalletProfileByAddressOrEns': {
            const parsed = MethodParamSchemas.getWalletProfileByAddressOrEns.parse(params);
            return getWalletProfileByAddressOrEns(parsed.addressOrEns, parsed.isAuthRequired, fetcher);
        }
        default:
            throw new Error(`Unsupported RPC method: ${method}`);
    }
}

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const { method, params } = await getJsonBodyWithZodSchema(request, BodySchema);

    if (!availableMethodsList.includes(method)) {
        return createErrorResponseJson(
            `Unsupported method: ${method}. Available methods: ${availableMethodsList.join(', ')}`,
            { status: 400 },
        );
    }

    const headers = getHeadersWithZodSchema(request, HeadersSchema);
    const tokenMatch = headers.authorization ? /^Bearer ([^\s]+)$/i.exec(headers.authorization) : null;
    if (headers.authorization && !tokenMatch) {
        return createErrorResponseJson('Invalid Authorization header', { status: 400 });
    }

    // Auth is immutable request state. Never resume the module-global holder:
    // concurrent route invocations must not share or clear one another's token.
    const fetcher = createFireflyRequestFetcher(tokenMatch?.[1]);
    const result = await invokeMethod(method, params, fetcher);

    return createSuccessResponseJson({
        method,
        result,
    });
});
