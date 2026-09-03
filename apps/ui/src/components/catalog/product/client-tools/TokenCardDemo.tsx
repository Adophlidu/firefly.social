'use client';

import { TokenCard, type TokenCardData } from '@dimensiondev/ui/TokenCard';
import { memo } from 'react';

const ETH_DATA: TokenCardData = {
    name: 'Ethereum',
    symbol: 'ETH',
    logo: 'https://coin-images.coingecko.com/coins/images/279/small/ethereum.png',
    priceUsd: 3421.55,
    changePercent24h: 2.14,
    marketCapUsd: 411_000_000_000,
    volume24hUsd: 12_400_000_000,
    fdvUsd: 411_000_000_000,
    rank: 2,
    href: 'https://firefly.social/token/cex/ethereum',
};

export const TokenCardDemo = memo(function TokenCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} />
        </div>
    );
});

export const TokenCardStaticDemo = memo(function TokenCardStaticDemo() {
    return (
        <div className="w-full max-w-lg">
            <TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} data={ETH_DATA} />
        </div>
    );
});

export const TokenCardDexDemo = memo(function TokenCardDexDemo() {
    return (
        <div className="w-full max-w-lg">
            <TokenCard target={{ kind: 'dex', chainId: 8453, address: '0x4200000000000000000000000000000000000006' }} />
        </div>
    );
});

export const TokenCardPendingDemo = memo(function TokenCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <TokenCard target={{ kind: 'cex', coingeckoId: 'ethereum' }} data={ETH_DATA} pending />
        </div>
    );
});

export const TokenCardErrorDemo = memo(function TokenCardErrorDemo() {
    // An unsupported CoinGecko id: the token request resolves empty and the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <TokenCard target={{ kind: 'cex', coingeckoId: 'unsupported-token-demo' }} />
        </div>
    );
});
