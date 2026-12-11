import { fetchPerpsCard } from '@dimensiondev/ui/perpsCardFetch';
import { useQuery } from '@tanstack/react-query';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { STALE_TIMES } from '#/constants/query.js';
import { isTokenPerpsMarket } from '#/helpers/perps/isTokenPerpsMarket.js';
import { resolveTokenPerpsCoin } from '#/helpers/perps/resolveTokenPerpsCoin.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

/**
 * The Hyperliquid coin a token detail page may link to, or undefined while unknown or when the
 * token has no market of its own (see isTokenPerpsMarket for why a symbol match is not enough).
 */
export function useTokenPerpsCoin(token: CoinGeckoToken | null | undefined) {
    const { coin, units } = resolveTokenPerpsCoin(token?.symbol ?? '');
    // The rank and CoinGecko checks need no market data, so most token pages never ask Hyperliquid.
    const isCandidate = FEATURE_FLAGS.perpetuals && !!token && isTokenPerpsMarket(token, token.price);
    const { data: market } = useQuery({
        queryKey: ['token-perps-market', coin],
        queryFn: ({ signal }) => fetchPerpsCard({ coin }, signal),
        enabled: isCandidate,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    // A k market is priced per `units` tokens; compare per token.
    const markPriceUsd = market?.markPriceUsd === undefined ? undefined : market.markPriceUsd / units;
    return isCandidate && isTokenPerpsMarket(token, markPriceUsd) ? coin : undefined;
}
