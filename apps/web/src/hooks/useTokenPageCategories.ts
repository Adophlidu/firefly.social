import { TOKEN_CATEGORIES } from '@dimensiondev/constants/computed';
import { NO_TRACING_COINS } from '@dimensiondev/constants/static';
import { TokenCategory } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { isTrackedChain } from '@dimensiondev/web3/chains/isTrackedChain';
import { compact } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useMemo } from 'react';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { type Ltp1ResolvedTokenAsset, resolveLtp1TokenAsset } from '#/helpers/ltp1.js';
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
 * Resolve the page's active LTP-1 asset identity (honouring the `?chainId=&address=`
 * switcher params; NO trending-contracts fallback — a wrong contract would publish
 * wrong on-chain metadata). Null ⇒ the page hides the Comments tab (cex coins,
 * contracts without known decimals).
 */
export function useLtp1TokenAsset(token?: CoinGeckoToken | null): Ltp1ResolvedTokenAsset | null {
    const search = useSearchParams();
    const paramChainId = search.get('chainId');
    const paramAddress = search.get('address');
    return useMemo(
        () =>
            resolveLtp1TokenAsset({
                token,
                chainId: paramChainId ? Number(paramChainId) : undefined,
                address: paramAddress || undefined,
            }),
        [paramAddress, paramChainId, token],
    );
}

/**
 * The token page's category list. Holders is prepended (default landing tab)
 * once the client-side holders query resolves — on SSR/first paint the list
 * starts at Transactions and flips to Holders after hydration. Comments sits
 * second (right after Holders when present) and never first, so it is never the
 * default landing tab — and only when trading-page comments are enabled and the page
 * resolves a full LTP-1 asset identity.
 */
export function useTokenPageCategories(token?: CoinGeckoToken | null) {
    const isMedium = useIsMedium();
    const target = useTokenHoldersTarget(token);
    const { isAvailable } = useTokenHolders(target);
    const ltp1Asset = useLtp1TokenAsset(token);

    return useMemo(() => {
        const tokenId = token?.id;
        const isTracingChain = token?.chainId ? isTrackedChain(token.chainId) : true;
        const isTracingPlatform = Array.isArray(token?.platform_info)
            ? token.platform_info.some((x) => isTrackedChain(x.chain_id))
            : true;
        const isNoTracing = !!tokenId && (NO_TRACING_COINS.includes(tokenId) || !isTracingChain || !isTracingPlatform);

        const base = isNoTracing
            ? [TokenCategory.Feeds]
            : compact([isAvailable ? TokenCategory.Holders : null, ...TOKEN_CATEGORIES]);
        // Holders, when present, is always first, so index 1 lands right after it.
        const withComments = [...base];
        if (FEATURE_FLAGS.comments && ltp1Asset) withComments.splice(1, 0, TokenCategory.Comments);

        return compact([...withComments, isMedium ? null : TokenCategory.About]);
    }, [isAvailable, isMedium, ltp1Asset, token]);
}
