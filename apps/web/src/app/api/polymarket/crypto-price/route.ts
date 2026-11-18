import { resolvePolymarketResponse } from '@dimensiondev/polymarket/resolvePolymarketResponse';
import type { CryptoPrice, PolymarketResponse } from '@dimensiondev/polymarket/types';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import urlcat from 'urlcat';
import z from 'zod/v3';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { CryptoPriceVariant, POLYMARKET_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

const ParamsSchema = z.object({
    symbol: z.string(),
    variant: z.nativeEnum(CryptoPriceVariant),
    eventStartTime: z.string(),
    endDate: z.string(),
});

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    if (request.nextUrl.searchParams.size === 0) {
        return createErrorResponseJson('Invalid Params: No parameters provided', { status: 400 });
    }

    const params = getSearchParamsWithZodSchema(request, ParamsSchema);
    const url = urlcat(POLYMARKET_API_DOMAIN, '/crypto/crypto-price', { ...params });
    const response = await fetchJson<PolymarketResponse<CryptoPrice>>(url, {
        headers: {
            referer: 'https://polymarket.com',
        },
    });
    const result = resolvePolymarketResponse(response);

    // Same answer for every viewer: let the CDN serve repeats. A completed window's prices are final.
    return createSuccessResponseJson(result, {
        headers: {
            'Cache-Control': result.completed
                ? 'public, s-maxage=86400'
                : 'public, s-maxage=30, stale-while-revalidate=30',
        },
    });
});
