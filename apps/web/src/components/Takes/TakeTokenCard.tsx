'use client';

import { memo } from 'react';

import { TokenCard } from '#/components/EmbedCards/TokenCard.js';
import { resolveLtp1NativeCoinGeckoId } from '#/helpers/ltp1.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { resolveLtp1AssetAddress } from '#/helpers/ltp1Takes.js';

type OnchainAssetContext = Extract<Ltp1Context, { type: 'onchain-asset' }>;

/**
 * The token embed card of post timeline cells. Contracts and SPL mints go in
 * untagged: the backend detection that picks the chain is also what enables the
 * card's Swap button. Natives (ETH, BTC, SOL) have no address and resolve by
 * their CoinGecko id instead.
 */
export const TakeTokenCard = memo(function TakeTokenCard({ context }: { context: OnchainAssetContext }) {
    const coingeckoId = resolveLtp1NativeCoinGeckoId(context.asset.assetId);
    const address = resolveLtp1AssetAddress(context.asset.assetId);
    if (!coingeckoId && !address) return null;

    return (
        <div data-testid="take-card-onchain-asset">
            {coingeckoId ? <TokenCard address="" coingeckoId={coingeckoId} /> : <TokenCard address={address ?? ''} />}
        </div>
    );
});
