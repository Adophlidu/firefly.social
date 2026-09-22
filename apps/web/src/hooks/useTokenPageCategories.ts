import { TOKEN_CATEGORIES } from '@dimensiondev/constants/computed';
import { NO_TRACING_COINS } from '@dimensiondev/constants/static';
import { TokenCategory } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { isTrackedChain } from '@dimensiondev/web3/chains/isTrackedChain';
import { compact } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useMemo } from 'react';

import { resolveTokenHoldersTarget } from '#/helpers/resolveTokenHoldersTarget.js';
import { useCoinTrending } from '#/hooks/useCoinTrending.js';
import { useTokenHolders } from '#/hooks/useTokenHolders.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

/**
 * Resolve the `{chainId, address}` the holders endpoint should be queried with,
 * honouring the `?chainId=&address=` search params set by the contract switcher.
 * Tokens without a resolvable pair of their own (cex coins) fall back to the
 * trending contracts.
 */
export function useTokenHoldersTarget(token?: CoinGeckoToken | null) {
    const search = useSearchParams();
    const paramChainId = search.get('chainId');
    const paramAddress = search.get('address');
    const { data: trending } = useCoinTrending(token?.id ?? null);
    return resolveTokenHoldersTarget({
        token,
        chainId: paramChainId ? Number(paramChainId) : undefined,
        address: paramAddress || undefined,
        contracts: trending?.contracts,
    });
}

/**
 * The token page's category list. Holders is prepended (default landing tab)
 * once the client-side holders query resolves — on SSR/first paint the list
 * starts at Transactions and flips to Holders after hydration.
 */
export function useTokenPageCategories(token?: CoinGeckoToken | null) {
    const isMedium = useIsMedium();
    const target = useTokenHoldersTarget(token);
    const { isAvailable } = useTokenHolders(target);

    return useMemo(() => {
        const tokenId = token?.id;
        const isTracingChain = token?.chainId ? isTrackedChain(token.chainId) : true;
        const isTracingPlatform = Array.isArray(token?.platform_info)
            ? token.platform_info.some((x) => isTrackedChain(x.chain_id))
            : true;
        const isNoTracing = !!tokenId && (NO_TRACING_COINS.includes(tokenId) || !isTracingChain || !isTracingPlatform);

        return compact([
            ...(isNoTracing
                ? [TokenCategory.Feeds]
                : [isAvailable ? TokenCategory.Holders : null, ...TOKEN_CATEGORIES]),
            isMedium ? null : TokenCategory.About,
        ]);
    }, [isAvailable, isMedium, token]);
}
