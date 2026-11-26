'use client';

import { memo } from 'react';

import { TokenCard } from '#/components/EmbedCards/TokenCard.js';
import { resolveLtp1AssetAddress, resolveLtp1NativeCoinGeckoId } from '#/helpers/ltp1/assets.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { resolveLtp1EvmNativeChainId } from '#/helpers/ltp1/interop.js';
import { getCoinGeckoConstants } from '#/providers/coingecko/getCoinGeckoConstants.js';

type OnchainAssetContext = Extract<Ltp1Context, { type: 'onchain-asset' }>;

/** The CoinGecko coin id of a native asset: the chain's gas coin on EVM (BNB on 56, ETH on Base), else the registry's. */
function resolveNativeCoinGeckoId(assetId: string): string | null {
    const evmChainId = resolveLtp1EvmNativeChainId(assetId);
    if (evmChainId) return getCoinGeckoConstants(evmChainId).COIN_ID || null;
    return resolveLtp1NativeCoinGeckoId(assetId);
}

/**
 * The token embed card of post timeline cells. Contracts and SPL mints go in
 * untagged: the backend detection that picks the chain is also what enables the
 * card's Swap button. Natives have no address and resolve by their CoinGecko id
 * instead.
 */
export const TakeTokenCard = memo(function TakeTokenCard({ context }: { context: OnchainAssetContext }) {
    const coingeckoId = resolveNativeCoinGeckoId(context.asset.assetId);
    const address = resolveLtp1AssetAddress(context.asset.assetId);
    if (!coingeckoId && !address) return null;

    return (
        <div data-testid="take-card-onchain-asset">
            {coingeckoId ? <TokenCard address="" coingeckoId={coingeckoId} /> : <TokenCard address={address ?? ''} />}
        </div>
    );
});
