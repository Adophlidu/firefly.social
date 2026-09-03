'use client';

import { TransactionCard, type TransactionCardData } from '@dimensiondev/ui/TransactionCard';
import { memo } from 'react';

const HASH = '0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b';

const SWAP: TransactionCardData = {
    fromToken: {
        symbol: 'ETH',
        logo: 'https://coin-images.coingecko.com/coins/images/279/small/ethereum.png',
        amount: '0.01',
        amountUsd: 24.02,
    },
    toToken: {
        symbol: 'AZTEC',
        logo: 'https://coin-images.coingecko.com/coins/images/70681/small/aztec.png',
        amount: '1,276.31',
        amountUsd: 16.22,
    },
    dexName: 'Uniswap',
    dexLogo: 'https://media.firefly.land/swap/Uniswap.png',
    timestamp: 1783868075 * 1000,
    status: 'success',
    href: `https://firefly.social/tx/1/${HASH}`,
};

const FAILED: TransactionCardData = {
    ...SWAP,
    fromToken: { symbol: 'USDC', amount: '2,500' },
    toToken: { symbol: 'PEPE', amount: '41,000,000' },
    dexName: '1inch',
    dexLogo: undefined,
    status: 'failed',
};

export const TransactionSwapDemo = memo(function TransactionSwapDemo() {
    return (
        <div className="w-full max-w-lg">
            <TransactionCard target={{ chainId: 1, hash: HASH }} data={SWAP} />
        </div>
    );
});

export const TransactionFailedDemo = memo(function TransactionFailedDemo() {
    return (
        <div className="w-full max-w-lg">
            <TransactionCard target={{ chainId: 1, hash: HASH }} data={FAILED} />
        </div>
    );
});

export const TransactionPendingDemo = memo(function TransactionPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <TransactionCard target={{ chainId: 1, hash: HASH }} data={SWAP} pending />
        </div>
    );
});

export const TransactionErrorDemo = memo(function TransactionErrorDemo() {
    // An unknown hash returns no swap → the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <TransactionCard
                target={{ chainId: 1, hash: '0x0000000000000000000000000000000000000000000000000000000000000000' }}
            />
        </div>
    );
});
