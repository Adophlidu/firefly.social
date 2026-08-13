import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import urlcat from 'urlcat';
import z from 'zod';

import { fetchJson } from '#/helpers/fetchJson.js';
import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { POLYMARKET_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

export const runtime = 'edge';

const POLYMARKET_HEADERS = {
    referer: 'https://polymarket.com',
} as const;

const SymbolParamsSchema = z.object({
    symbol: z.string().optional(),
    variant: z.string().optional(),
    assetType: z.string().optional(),
    currentEventStartTime: z.string().optional(),
    endDate: z.string().optional(),
    count: z.coerce.number().int().positive().max(50).optional(),
    includeOutcomesBySlug: z
        .enum(['true', 'false'])
        .transform((val) => val === 'true')
        .optional(),
    outcomesOnly: z
        .enum(['true', 'false'])
        .transform((val) => val === 'true')
        .optional(),
    pastEventSlugs: z.union([z.string(), z.array(z.string())]).optional(),
});

const PostBodySchema = SymbolParamsSchema.extend({
    pastEventSlugs: z.array(z.string()).optional(),
});

function normalizePastEventSlugs(value: string | string[] | undefined): string[] {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
}

function buildUpstreamSearchParams(input: z.infer<typeof SymbolParamsSchema>): URLSearchParams {
    const params = new URLSearchParams();
    if (input.symbol) params.set('symbol', input.symbol);
    if (input.variant) params.set('variant', input.variant);
    if (input.assetType) params.set('assetType', input.assetType);
    if (input.currentEventStartTime) params.set('currentEventStartTime', input.currentEventStartTime);
    if (input.endDate) params.set('endDate', input.endDate);
    if (input.count !== undefined) params.set('count', String(input.count));
    if (input.includeOutcomesBySlug) params.set('includeOutcomesBySlug', 'true');
    if (input.outcomesOnly) params.set('outcomesOnly', 'true');

    for (const slug of normalizePastEventSlugs(input.pastEventSlugs)) {
        params.append('pastEventSlugs', slug);
    }

    return params;
}

async function proxyPastResults(search: URLSearchParams) {
    const url = urlcat(POLYMARKET_API_DOMAIN, '/past-results', Object.fromEntries(search.entries()));
    return fetchJson(url, { headers: POLYMARKET_HEADERS });
}

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    if (request.nextUrl.searchParams.size === 0) {
        return createErrorResponseJson('Invalid Params: No parameters provided', { status: 400 });
    }

    const input = getSearchParamsWithZodSchema(request, SymbolParamsSchema);
    const search = buildUpstreamSearchParams(input);

    try {
        const data = await proxyPastResults(search);
        return createSuccessResponseJson(data);
    } catch {
        return createErrorResponseJson('Failed to fetch past results', { status: 502 });
    }
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const body = PostBodySchema.parse(await request.json());
    const search = buildUpstreamSearchParams(body);

    try {
        const data = await proxyPastResults(search);
        return createSuccessResponseJson(data);
    } catch {
        return createErrorResponseJson('Failed to fetch past results', { status: 502 });
    }
});
