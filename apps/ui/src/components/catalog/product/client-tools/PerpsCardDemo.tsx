'use client';

import { PerpsCard, type PerpsCardData } from '@dimensiondev/ui/PerpsCard';
import { memo } from 'react';

const BTC_DATA: PerpsCardData = {
    coin: 'BTC',
    name: 'BTC',
    maxLeverage: 40,
    markPriceUsd: 84_010,
    changePercent24h: 1.17,
    fundingPercent: 0.0006,
    openInterestUsd: 3_220_000_000,
    volume24hUsd: 1_577_000_000,
    href: 'https://firefly.social/perpetuals/BTC',
};

export const PerpsCardDemo = memo(function PerpsCardDemo() {
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'BTC' }} />
        </div>
    );
});

export const PerpsCardBuilderDexDemo = memo(function PerpsCardBuilderDexDemo() {
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'xyz:TSLA' }} />
        </div>
    );
});

export const PerpsCardStaticDemo = memo(function PerpsCardStaticDemo() {
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'BTC' }} data={BTC_DATA} />
        </div>
    );
});

export const PerpsCardTradeDemo = memo(function PerpsCardTradeDemo() {
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'BTC' }} data={BTC_DATA} onTrade={() => {}} />
        </div>
    );
});

export const PerpsCardPendingDemo = memo(function PerpsCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'BTC' }} data={BTC_DATA} pending />
        </div>
    );
});

export const PerpsCardErrorDemo = memo(function PerpsCardErrorDemo() {
    // An unlisted market: Hyperliquid's universe has no such coin, so the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <PerpsCard target={{ coin: 'NOTAMARKET' }} />
        </div>
    );
});
