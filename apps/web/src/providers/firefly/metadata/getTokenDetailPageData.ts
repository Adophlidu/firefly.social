import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import type { GetTokenOptions } from '@dimensiondev/workers-token';
import { cacheLife } from 'next/cache.js';

import { getCoinTrending } from '#/providers/coingecko/getCoinTrending.js';
import { searchToken } from '#/providers/firefly/worker/searchToken.js';
import type { Trending } from '#/providers/types/Trending.js';

export interface TokenDetailPageData {
    token: NonNullable<Awaited<ReturnType<typeof searchToken>>>;
    tokenQueryOptions: GetTokenOptions;
    initialTrending?: Trending;
}

export async function getTokenDetailPageData(
    token_symbol: string | undefined,
    coingecko_id: string | undefined,
    chain_id: number | undefined,
    address: string | undefined,
): Promise<TokenDetailPageData | null> {
    'use cache';
    cacheLife({ revalidate: 300 });

    const tokenQueryOptions: GetTokenOptions = {
        token_symbol,
        coingecko_id,
        chain_id,
        address,
    };
    const token = await runInSafeAsync(() => searchToken(tokenQueryOptions));
    if (!token) return null;

    const initialTrending = token.id ? await runInSafeAsync(() => getCoinTrending(token.id!)) : undefined;

    return { token, tokenQueryOptions, initialTrending };
}
