import { EMPTY_LIST } from '@dimensiondev/constants';
import { COINGECKO_SOL_COIN_ID } from '@dimensiondev/constants/static';
import type { TokenCategory } from '@dimensiondev/enums';
import { solana } from '@dimensiondev/web3/chains/sol';
import { ETH_NATIVE_TOKEN_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { isValidAddress, isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { first, sortBy } from 'lodash-es';
import { use } from 'react';

import type { TokenPageProps } from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/types.js';
import { resolveCoinGeckoCoinChainId } from '#/helpers/resolveCoingeckoCoinChainId.js';
import { useCoinTrending } from '#/hooks/useCoinTrending.js';
import { useTokenInfo } from '#/hooks/useTokenInfo.js';
import { useTokenPageCategories } from '#/hooks/useTokenPageCategories.js';

export function useTokenPageParams({ params, searchParams }: TokenPageProps) {
    const { exchange, slug = EMPTY_LIST } = use(params);

    const isCex = exchange === 'cex';
    const isDex = exchange === 'dex';
    const {
        chainId: paramChainId,
        trader,
        traderName,
        address: paramAddress,
        category: current,
        isCoinId,
    } = use(searchParams);
    const addressSlug = slug[1];
    const chainIdSlug = isDex ? +slug[0] : undefined;
    const isSolAddress = isValidAddressSolana(addressSlug);
    const isAddress = isValidAddressEthereum(addressSlug) || isSolAddress;

    // Legacy route /token/[symbol or address]: resolve the same lookup as the layout
    // (resolveTokenDetailQueryOptions), otherwise only chain_id is sent and the worker
    // answers with that chain's native token while the main column shows not-found.
    const isLegacy = !isCex && !isDex;
    const legacySymbol = decodeURIComponent(exchange).replace(/^\$/, '');
    const isLegacyAddress = isLegacy && (isValidAddressEthereum(legacySymbol) || isValidAddressSolana(legacySymbol));
    const legacyTokenSymbol = isLegacyAddress || isCoinId === 'true' ? undefined : legacySymbol;

    const chainId = paramChainId ? +paramChainId : isSolAddress ? solana.id : chainIdSlug;
    const { data: token, isPending: isTokenPending } = useTokenInfo({
        token_symbol: isLegacy ? legacyTokenSymbol : isAddress ? undefined : slug[1],
        coingecko_id: isCex ? slug[0] : undefined,
        chain_id: chainId,
        address: paramAddress || (isAddress ? addressSlug : isLegacyAddress ? legacySymbol : undefined),
    });
    const tokenId = token?.id;
    const coinChainId = tokenId ? resolveCoinGeckoCoinChainId(tokenId) : undefined;
    const { data: trending, isLoading } = useCoinTrending(tokenId);
    const firstContract = first(sortBy(trending?.contracts, (x) => (isValidAddress(x.address) ? 0 : 1)));

    const address =
        paramAddress ?? (isAddress ? addressSlug : coinChainId ? undefined : firstContract?.address) ?? token?.address;
    const tokenAddress =
        tokenId === COINGECKO_SOL_COIN_ID ? SOL_NATIVE_TOKEN_ADDRESS : address || ETH_NATIVE_TOKEN_ADDRESS;

    const updatedChainId =
        token?.chainId ?? chainId ?? trending?.coin.chainId ?? (coinChainId ? coinChainId : firstContract?.chainId);
    const categories = useTokenPageCategories(token);

    const category = current && categories.includes(current as TokenCategory) ? current : categories[0];

    return {
        addressSlug,
        category,
        coinChainId,
        isCex,
        isDex,
        isPending: isLoading,
        isTokenPending,
        slug,
        token,
        tokenAddress,
        tokenId,
        trader,
        traderName,
        updatedChainId,
    };
}
