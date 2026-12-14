import type { PageIndicator } from '@dimensiondev/utils/pageable';

import { getTopHolders } from '#/providers/prediction/polymarket/getTopHolders.js';

interface Options {
    id: string;
    indicator: PageIndicator;
    outcome: string;
    limit?: number;
    signal?: AbortSignal;
}

export async function getPolymarketBetsTopHolders(options: Options) {
    const allHolders = await getTopHolders({
        ids: [options.id],
        limit: options.limit,
        signal: options.signal,
    });
    return allHolders;
}
