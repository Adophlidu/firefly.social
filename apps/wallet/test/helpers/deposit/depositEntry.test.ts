import { describe, expect, it } from 'vitest';

import {
    resolveDepositAccount,
    resolveDepositEntryTarget,
    resolveTokensCryptoTarget,
} from '#/helpers/deposit/depositEntry.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';

describe('resolveDepositEntryTarget', () => {
    it('tokens always starts at Select Method, even with a remembered network', () => {
        expect(resolveDepositEntryTarget('tokens', null)).toEqual({ to: '/deposit/method' });
        expect(resolveDepositEntryTarget('tokens', { chainId: 137 })).toEqual({ to: '/deposit/method' });
    });

    it('perps runs the whitelist flow like predictions (FW-8386)', () => {
        expect(resolveDepositEntryTarget('perps', null)).toEqual({ to: '/deposit/token' });
        expect(resolveDepositEntryTarget('perps', { chainId: 42161, tokenAddress: '0xUSDC' })).toEqual({
            to: '/deposit/qr',
            chainId: 42161,
            tokenAddress: '0xUSDC',
        });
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

describe('Cards deposit entry (FW-8222)', () => {
    it('cards always opens Transfer as Tokens → Cards, ignoring any memory', () => {
        const transfer = { to: '/transfer', search: { from: 'tokens', to: 'cards' } };
        expect(resolveDepositEntryTarget('cards', null)).toEqual(transfer);
        expect(resolveDepositEntryTarget('cards', { chainId: 56, tokenAddress: '0xUSDT' })).toEqual(transfer);
    });

    it('accepts account=cards in the deposit search', () => {
        expect(depositSearchSchema.parse({ account: 'cards' })).toEqual({ account: 'cards' });
        expect(depositSearchSchema.safeParse({ account: 'other' }).success).toBe(false);
    });

    it('falls back to tokens for account=cards while the Cards flag is off', () => {
        expect(resolveDepositAccount('cards', true)).toBe('cards');
        expect(resolveDepositAccount('cards', false)).toBe('tokens');
        expect(resolveDepositAccount(undefined, true)).toBe('tokens');
        expect(resolveDepositAccount('perps', false)).toBe('perps');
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
