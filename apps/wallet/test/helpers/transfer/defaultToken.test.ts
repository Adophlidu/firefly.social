import { describe, expect, it } from 'vitest';

import {
    isStablecoinSymbol,
    resolveTransferDefaultToken,
    type TransferTokenCandidate,
} from '#/helpers/transfer/defaultToken.js';

const eth: TransferTokenCandidate = { id: 'ETH', chainId: 1, symbol: 'ETH', usdValue: 120 };
const usdcArb: TransferTokenCandidate = {
    id: '0xaf88d065e77c8cc2239327c5edb3a432268e5831',
    chainId: 42161,
    symbol: 'USDC',
    usdValue: 90,
};
const usdcEth: TransferTokenCandidate = { id: 'USDC-ETH', chainId: 1, symbol: 'USDC', usdValue: 50 };
const usdtEth: TransferTokenCandidate = { id: 'USDT-ETH', chainId: 1, symbol: 'USDT', usdValue: 10 };

describe('isStablecoinSymbol', () => {
    it('matches the known stables case-insensitively', () => {
        expect(isStablecoinSymbol('USDC')).toBe(true);
        expect(isStablecoinSymbol('USDC.e')).toBe(true);
        expect(isStablecoinSymbol('usdt')).toBe(true);
        expect(isStablecoinSymbol('USDT0')).toBe(true);
        expect(isStablecoinSymbol('DAI')).toBe(true);
        expect(isStablecoinSymbol('ETH')).toBe(false);
    });
});

describe('resolveTransferDefaultToken', () => {
    it('returns null without candidates', () => {
        expect(resolveTransferDefaultToken({ candidates: [] })).toBeNull();
    });

    it('a locked token wins over everything else', () => {
        expect(resolveTransferDefaultToken({ candidates: [eth, usdcEth], lockedToken: usdcArb })).toBe(usdcArb);
        expect(
            resolveTransferDefaultToken({
                candidates: [eth],
                remembered: { tokenId: 'ETH', chainId: 1 },
                lockedToken: usdcArb,
            }),
        ).toBe(usdcArb);
    });

    it('keeps the remembered pick while it is still a candidate', () => {
        expect(
            resolveTransferDefaultToken({
                candidates: [eth, usdcEth],
                remembered: { tokenId: 'usdc-eth', chainId: 1 },
            }),
        ).toBe(usdcEth);
    });

    it('drops the remembered pick once it leaves the list', () => {
        expect(
            resolveTransferDefaultToken({
                candidates: [eth, usdcEth],
                remembered: { tokenId: 'gone', chainId: 1 },
            }),
        ).toBe(usdcEth);
    });

    it('prefers the highest-USD stablecoin over a richer volatile token', () => {
        expect(resolveTransferDefaultToken({ candidates: [eth, usdcEth, usdtEth] })).toBe(usdcEth);
    });

    it('treats USDT0 and USDC.e as stablecoins when ranking by USD value', () => {
        const usdt0Poly: TransferTokenCandidate = {
            id: '0xc2132d05d31c914a87c6611c10748aeb04b58e8f',
            chainId: 137,
            symbol: 'USDT0',
            usdValue: 126.18,
        };
        const smallUsdt: TransferTokenCandidate = {
            id: '0x0000000000000000000000000000000000000001',
            chainId: 137,
            symbol: 'USDT',
            usdValue: 2.4,
        };
        expect(resolveTransferDefaultToken({ candidates: [smallUsdt, usdt0Poly] })).toBe(usdt0Poly);
    });

    it('falls back to the highest-USD token without stables', () => {
        const weth = { id: 'WETH', chainId: 42161, symbol: 'WETH', usdValue: 30 };
        expect(resolveTransferDefaultToken({ candidates: [weth, eth] })).toBe(eth);
    });

    it('restricts to the preferred chain when it holds candidates', () => {
        // Token→Perps: highest-USD token on Arbitrum even when other chains are richer.
        expect(resolveTransferDefaultToken({ candidates: [eth, usdcArb], preferredChainId: 42161 })).toBe(usdcArb);
    });

    it('falls back to all candidates when the preferred chain is empty', () => {
        expect(resolveTransferDefaultToken({ candidates: [eth], preferredChainId: 42161 })).toBe(eth);
    });

    it('treats unreadable USD values as 0', () => {
        const dust = { id: 'USDT-2', chainId: 1, symbol: 'USDT', usdValue: 'n/a' };
        expect(resolveTransferDefaultToken({ candidates: [dust, usdtEth] })).toBe(usdtEth);
    });
});
