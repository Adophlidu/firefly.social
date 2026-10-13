import { describe, expect, it } from 'vitest';

import {
    PERPS_DEPOSIT_TRANSFER_SEARCH,
    resolveDepositEntryTarget,
    resolveTokensCryptoTarget,
} from '#/helpers/deposit/depositEntry.js';

describe('resolveDepositEntryTarget', () => {
    it('tokens always starts at Select Method, even with a remembered network', () => {
        expect(resolveDepositEntryTarget('tokens', null)).toEqual({ to: '/deposit/method' });
        expect(resolveDepositEntryTarget('tokens', { chainId: 137 })).toEqual({ to: '/deposit/method' });
    });

    it('perps lands on the Tokens → Perps transfer, remembered pick or not (FW-8271)', () => {
        expect(resolveDepositEntryTarget('perps', null)).toEqual({
            to: '/transfer',
            search: PERPS_DEPOSIT_TRANSFER_SEARCH,
        });
        expect(resolveDepositEntryTarget('perps', { chainId: 42161 })).toEqual({
            to: '/transfer',
            search: PERPS_DEPOSIT_TRANSFER_SEARCH,
        });
        expect(PERPS_DEPOSIT_TRANSFER_SEARCH).toEqual({ from: 'tokens', to: 'perps' });
    });

    it('predictions reuses a remembered token+network straight to the QR', () => {
        expect(resolveDepositEntryTarget('predictions', { chainId: 137, tokenAddress: '0xUSDC' })).toEqual({
            to: '/deposit/qr',
            chainId: 137,
            tokenAddress: '0xUSDC',
        });
    });

    it('predictions without a memory starts at Select Token', () => {
        expect(resolveDepositEntryTarget('predictions', null)).toEqual({ to: '/deposit/token' });
    });
});

describe('resolveTokensCryptoTarget', () => {
    it('a remembered network skips Select Network, landing directly on its QR', () => {
        expect(resolveTokensCryptoTarget({ chainId: 101 })).toEqual({ to: '/deposit/qr', chainId: 101 });
    });

    it('without a remembered network the crypto row opens Select Network', () => {
        expect(resolveTokensCryptoTarget(null)).toEqual({ to: '/deposit/network' });
    });
});
