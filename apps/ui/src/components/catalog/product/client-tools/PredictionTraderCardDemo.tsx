'use client';

import { PredictionTraderCard, type PredictionTraderCardData } from '@dimensiondev/ui/PredictionTraderCard';
import { memo } from 'react';

const ADDR = '0x1234abcd1234abcd1234abcd1234abcd1234abcd';

const POLYMARKET: PredictionTraderCardData = {
    platform: 'polymarket',
    name: 'degen.eth',
    avatar: 'https://polymarket-upload.s3.us-east-2.amazonaws.com/degen.png',
    address: '0x1234…abcd',
    pnlUsd: 48_250,
    pnlRate: 0.183,
    winRatePercent: 64.2,
    positionsTraded: 128,
    href: `https://firefly.social/polymarket/profile/${ADDR}`,
};

const POLYMARKET_DOWN: PredictionTraderCardData = {
    ...POLYMARKET,
    name: 'rekt.eth',
    pnlUsd: -12_400,
    pnlRate: -0.31,
    winRatePercent: 38,
    positionsTraded: 57,
};

export const PredictionTraderPolymarketDemo = memo(function PredictionTraderPolymarketDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionTraderCard target={{ platform: 'polymarket', address: ADDR }} data={POLYMARKET} />
        </div>
    );
});

export const PredictionTraderDownDemo = memo(function PredictionTraderDownDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionTraderCard target={{ platform: 'polymarket', address: ADDR }} data={POLYMARKET_DOWN} />
        </div>
    );
});

export const PredictionTraderPendingDemo = memo(function PredictionTraderPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <PredictionTraderCard target={{ platform: 'polymarket', address: ADDR }} data={POLYMARKET} pending />
        </div>
    );
});

export const PredictionTraderErrorDemo = memo(function PredictionTraderErrorDemo() {
    // A zero address: the profile request resolves empty and the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <PredictionTraderCard
                target={{ platform: 'polymarket', address: '0x0000000000000000000000000000000000000000' }}
            />
        </div>
    );
});
