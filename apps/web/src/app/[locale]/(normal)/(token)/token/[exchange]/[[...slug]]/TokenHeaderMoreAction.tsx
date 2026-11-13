'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { useSearchParams } from 'next/navigation.js';
import { memo } from 'react';
import urlcat from 'urlcat';
import { mainnet } from 'viem/chains';

import { DETAIL_HEADER_GHOST_ACTION_CLASS_NAME } from '#/components/DetailHeader.js';
import { TokenMoreAction } from '#/components/Token/TokenMoreAction.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface TokenHeaderMoreActionProps {
    token: CoinGeckoToken;
    chainId?: number;
    address?: string;
}

/** The token page's "…" menu in the title bar, next to Ask Firefly AI. The contract comes from the URL, as in WrapTokenMarketData. */
export const TokenHeaderMoreAction = memo(function TokenHeaderMoreAction({
    token,
    chainId: queryChainId,
    address: queryAddress,
}: TokenHeaderMoreActionProps) {
    const search = useSearchParams();
    const chainId =
        (search.get('chainId') ? Number(search.get('chainId')) : undefined) || queryChainId || token.chainId;
    const address = search.get('address') || queryAddress || token.address;

    const tokenPageUrl = resolveTokenPageUrl({
        identity: token.id || address || token.symbol,
        chainId,
        address,
        isCoinId: !!token.id,
    });
    const link = useShareUrl(urlcat(SITE_URL, tokenPageUrl));
    const { register } = useShortShareUrl(link);

    return (
        <TokenMoreAction
            token={token}
            chainId={chainId || mainnet.id}
            address={address}
            link={link}
            register={register}
            buttonClassName={DETAIL_HEADER_GHOST_ACTION_CLASS_NAME}
        />
    );
});
