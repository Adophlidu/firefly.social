import { skipToken, useQuery } from '@tanstack/react-query';

import { getTokenPrice } from '#/providers/coingecko/getTokenPrice.js';

export function useTokenPrice(coinId: string | null | undefined) {
    return useQuery({
        queryKey: ['coingecko', 'coin-price', coinId],
        queryFn: coinId ? () => getTokenPrice(coinId) : skipToken,
        // The proxy resolves unpriced coins as HTTP 200 with an empty body; stop polling then.
        refetchInterval: (query) => (query.state.data === undefined ? false : 30_000),
        // The poll retries on its own cadence; retries would multiply outage error reports.
        retry: false,
    });
}
