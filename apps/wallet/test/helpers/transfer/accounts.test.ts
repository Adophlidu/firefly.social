import { describe, expect, it } from 'vitest';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
    isTransferLeg,
    resolveTransferAmountMode,
    TRANSFER_ACCOUNT_DESCRIPTORS,
} from '#/helpers/transfer/accounts/registry.js';

const ACCOUNTS: PortfolioAccount[] = ['tokens', 'predictions', 'perps'];

describe('transfer account descriptors', () => {
    it('lists every account once, in picker order', () => {
        expect(TRANSFER_ACCOUNT_DESCRIPTORS.map(({ id }) => id)).toEqual(['tokens', 'predictions', 'perps']);
        for (const account of ACCOUNTS) expect(getTransferAccountDescriptor(account).id).toBe(account);
    });

    it('ranks the home default in the declared order', () => {
        const ranked = [...TRANSFER_ACCOUNT_DESCRIPTORS].sort((a, b) => a.defaultRank - b.defaultRank);
        expect(ranked.map(({ id }) => id)).toEqual(['tokens', 'predictions', 'perps']);
    });

    it('makes Tokens the only hub', () => {
        expect(TRANSFER_ACCOUNT_DESCRIPTORS.filter(({ isHub }) => isHub).map(({ id }) => id)).toEqual(['tokens']);
    });

    it('carries the FW-8185 minimums', () => {
        expect(Object.fromEntries(ACCOUNTS.map((id) => [id, getTransferAccountDescriptor(id).minUsd]))).toEqual({
            tokens: { asSource: 0, asDestination: 0 },
            predictions: { asSource: 3, asDestination: 3 },
            perps: { asSource: 1, asDestination: 5 },
        });
    });

    it('types a Tokens → X amount in token units; the other sources type USD', () => {
        expect(getTransferAccountDescriptor('tokens').amountMode.asSource).toBe('token');
        for (const id of ['predictions', 'perps'] as const) {
            expect(getTransferAccountDescriptor(id).amountMode.asSource).toBe('usd');
            expect(getTransferAccountDescriptor(id).amountMode.asDestinationFromHub).toBe('token');
        }
    });

    it('funds the Predictions ↔ Perps composites with Arbitrum USDC', () => {
        for (const id of ['predictions', 'perps'] as const) {
            expect(getTransferAccountDescriptor(id).eoaFundingToken).toMatchObject({
                chainId: ARBITRUM_CHAIN_ID,
                address: ARBITRUM_USDC_ADDRESS,
                decimals: 6,
            });
        }
        expect(getTransferAccountDescriptor('perps').preferredSourceChainId).toBe(ARBITRUM_CHAIN_ID);
        expect(getTransferAccountDescriptor('predictions').preferredSourceChainId).toBeUndefined();
    });

    it('enables Tokens and Predictions unconditionally', () => {
        expect(getTransferAccountDescriptor('tokens').isEnabled()).toBe(true);
        expect(getTransferAccountDescriptor('predictions').isEnabled()).toBe(true);
    });
});

describe('isTransferLeg (capabilities only, no flags)', () => {
    const LEGS: Record<string, boolean> = {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': true,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': true,
        'perps>tokens': true,
        'perps>predictions': true,
        'perps>perps': false,
    };

    it('every ordered pair', () => {
        const actual = Object.fromEntries(
            ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [`${from}>${to}`, isTransferLeg(from, to)])),
        );
        expect(actual).toEqual(LEGS);
    });

    it('routes Predictions ↔ Perps directly, so no pair runs through the EOA', () => {
        const pairs = ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [from, to] as const));
        const directs = pairs.filter(([from, to]) => getDirectTransferLeg(from, to)).map((p) => p.join('>'));
        expect(directs).toEqual(['predictions>perps', 'perps>predictions']);
        expect(getDirectTransferLeg('predictions', 'perps')).toEqual({ minUsd: 2 });
        expect(getDirectTransferLeg('perps', 'predictions')).toEqual({ minUsd: 2 });
        expect(getDirectTransferLeg('predictions', null)).toBeUndefined();
        expect(pairs.filter(([from, to]) => isCompositeTransferLeg(from, to))).toEqual([]);
        // A direct route is still a leg.
        expect(isTransferLeg('predictions', 'perps')).toBe(true);
        expect(isTransferLeg('perps', 'predictions')).toBe(true);
    });
});

describe('resolveTransferAmountMode', () => {
    it('types token units out of Tokens and USD out of the other accounts', () => {
        expect(resolveTransferAmountMode('tokens', null)).toBe('token');
        expect(resolveTransferAmountMode('tokens', 'predictions')).toBe('token');
        expect(resolveTransferAmountMode('tokens', 'perps')).toBe('token');
        for (const from of ['predictions', 'perps'] as const) {
            expect(resolveTransferAmountMode(from, null)).toBe('usd');
            expect(resolveTransferAmountMode(from, 'tokens')).toBe('usd');
        }
        expect(resolveTransferAmountMode('predictions', 'perps')).toBe('usd');
    });
});
