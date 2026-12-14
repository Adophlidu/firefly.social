import { describe, expect, it, vi } from 'vitest';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS } from '#/constants/hyperliquid.js';
import { cardsTransferAccount } from '#/helpers/transfer/accounts/cards.js';
import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    isCompositeTransferLeg,
    isDefaultTransferLeg,
    isTransferLeg,
    resolveTransferAmountMode,
    TRANSFER_ACCOUNT_DESCRIPTORS,
} from '#/helpers/transfer/accounts/registry.js';

const flags = vi.hoisted(() => ({ cards: false }));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => flags.cards }));

const ACCOUNTS: PortfolioAccount[] = ['tokens', 'predictions', 'perps', 'cards'];
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';

describe('transfer account descriptors', () => {
    it('lists every account once, in picker order', () => {
        expect(TRANSFER_ACCOUNT_DESCRIPTORS.map(({ id }) => id)).toEqual(['tokens', 'predictions', 'perps', 'cards']);
        for (const account of ACCOUNTS) expect(getTransferAccountDescriptor(account).id).toBe(account);
    });

    it('ranks the home default in the declared order, Cards second (FW-8222)', () => {
        const ranked = [...TRANSFER_ACCOUNT_DESCRIPTORS].sort((a, b) => a.defaultRank - b.defaultRank);
        expect(ranked.map(({ id }) => id)).toEqual(['tokens', 'cards', 'predictions', 'perps']);
    });

    it('makes Tokens the only hub', () => {
        expect(TRANSFER_ACCOUNT_DESCRIPTORS.filter(({ isHub }) => isHub).map(({ id }) => id)).toEqual(['tokens']);
    });

    it('carries the FW-8185 and FW-8222 minimums', () => {
        expect(Object.fromEntries(ACCOUNTS.map((id) => [id, getTransferAccountDescriptor(id).minUsd]))).toEqual({
            tokens: { asSource: 0, asDestination: 0 },
            predictions: { asSource: 3, asDestination: 3 },
            perps: { asSource: 1, asDestination: 5 },
            cards: { asSource: 1, asDestination: 1 },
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

    it('describes Cards (FW-8222): the Cards flag, USD out, token units in from any EVM token, a free fee', () => {
        expect(getTransferAccountDescriptor('cards')).toBe(cardsTransferAccount);
        flags.cards = false;
        expect(cardsTransferAccount.isEnabled()).toBe(false);
        flags.cards = true;
        expect(cardsTransferAccount.isEnabled()).toBe(true);
        expect(cardsTransferAccount).toMatchObject({
            canWithdrawToEoa: true,
            canDepositFromEoa: true,
            // D-cards-composites (deliberate change): Cards ↔ Predictions/Perps run through Tokens,
            // but the default pairs keep Cards opposite Tokens.
            joinsCompositeLegs: true,
            defaultsToHub: true,
            amountMode: { asSource: 'usd', asDestinationFromHub: 'token' },
            eoaFundingToken: { chainId: 56, address: BSC_USDT, symbol: 'USDT', decimals: 18 },
            preferredSourceChainId: 56,
            evmSourceOnly: true,
            feeKind: 'free',
        });
        // D-tokens-to-cards-token: the Tokens side picks any token, so nothing fixes it any more.
        expect(cardsTransferAccount).not.toHaveProperty('fixesSourceToken');
        for (const id of ['tokens', 'predictions', 'perps'] as const) {
            expect(getTransferAccountDescriptor(id).evmSourceOnly).toBeUndefined();
        }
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
        'perps>cards': true,
        'tokens>cards': true,
        'predictions>cards': true,
        'cards>tokens': true,
        'cards>predictions': true,
        'cards>perps': true,
        'cards>cards': false,
    };

    it('every ordered pair', () => {
        const actual = Object.fromEntries(
            ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [`${from}>${to}`, isTransferLeg(from, to)])),
        );
        expect(actual).toEqual(LEGS);
    });

    it('routes Predictions ↔ Perps directly; only the Cards pairs run through the EOA (D-cards-composites)', () => {
        const pairs = ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [from, to] as const));
        const directs = pairs.filter(([from, to]) => getDirectTransferLeg(from, to)).map((p) => p.join('>'));
        expect(directs).toEqual(['predictions>perps', 'perps>predictions']);
        expect(getDirectTransferLeg('predictions', 'perps')).toEqual({ minUsd: 2 });
        expect(getDirectTransferLeg('perps', 'predictions')).toEqual({ minUsd: 2 });
        expect(getDirectTransferLeg('predictions', null)).toBeUndefined();
        const composites = pairs.filter(([from, to]) => isCompositeTransferLeg(from, to)).map((p) => p.join('>'));
        expect(composites).toEqual(['predictions>cards', 'perps>cards', 'cards>predictions', 'cards>perps']);
        expect(isCompositeTransferLeg('predictions', null)).toBe(false);
        // A direct route is still a leg.
        expect(isTransferLeg('predictions', 'perps')).toBe(true);
        expect(isTransferLeg('perps', 'predictions')).toBe(true);
    });

    it('keeps the Cards composites out of the default pairs', () => {
        const defaults = ACCOUNTS.flatMap((from) =>
            ACCOUNTS.filter((to) => isDefaultTransferLeg(from, to)).map((to) => `${from}>${to}`),
        );
        expect(defaults).toEqual([
            'tokens>predictions',
            'tokens>perps',
            'tokens>cards',
            'predictions>tokens',
            'predictions>perps',
            'perps>tokens',
            'perps>predictions',
            'cards>tokens',
        ]);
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

    it('types token units into Cards and USD out of it', () => {
        expect(resolveTransferAmountMode('tokens', 'cards')).toBe('token');
        expect(resolveTransferAmountMode('cards', 'tokens')).toBe('usd');
        expect(resolveTransferAmountMode('cards', null)).toBe('usd');
    });
});
