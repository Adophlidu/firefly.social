import { describe, expect, it } from 'vitest';

import { orderSwapSupportedChains } from '#/hooks/swap/useSwapSupportedChains.js';

const ETH = { chainId: 1, chainName: 'Ethereum' };
const BSC = { chainId: 56, chainName: 'BNB Smart Chain' };
const SOL = { chainId: 101, chainName: 'Solana' };
const POLYGON = { chainId: 137, chainName: 'Polygon' };
const OPTIMISM = { chainId: 10, chainName: 'Optimism' };
const BASE = { chainId: 8453, chainName: 'Base' };
const ARBITRUM = { chainId: 42161, chainName: 'Arbitrum' };
const AVALANCHE = { chainId: 43114, chainName: 'Avalanche' };
const BLAST = { chainId: 81457, chainName: 'Blast' };
const LINEA = { chainId: 59144, chainName: 'Linea' };
const SCROLL = { chainId: 534352, chainName: 'Scroll' };
const ROBINHOOD = { chainId: 4663, chainName: 'Robinhood' };

describe('orderSwapSupportedChains', () => {
    it('sorts into the chain-filter order regardless of backend order', () => {
        const chains = [ETH, BSC, SOL, POLYGON, OPTIMISM, BASE, ARBITRUM, AVALANCHE, BLAST, LINEA, SCROLL, ROBINHOOD];
        expect(orderSwapSupportedChains(chains).map((chain) => chain.chainId)).toEqual([
            1, 101, 4663, 56, 8453, 42161, 10, 137, 43114, 81457, 59144, 534352,
        ]);
    });

    it('keeps unknown chains in backend order at the tail', () => {
        const chains = [BLAST, ETH, LINEA, SOL, ROBINHOOD];
        expect(orderSwapSupportedChains(chains).map((chain) => chain.chainId)).toEqual([1, 101, 4663, 81457, 59144]);
    });

    it('orders known chains even when most are missing', () => {
        const chains = [ROBINHOOD, ETH, BASE];
        expect(orderSwapSupportedChains(chains).map((chain) => chain.chainId)).toEqual([1, 4663, 8453]);
    });

    it('handles an empty list', () => {
        expect(orderSwapSupportedChains([])).toEqual([]);
    });
});
