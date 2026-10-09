import { afterEach, describe, expect, it, vi } from 'vitest';

import { type PortfolioAccount, resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import { isValidTransferPair, transferCandidates } from '#/helpers/transfer/routeMatrix.js';

/**
 * Characterization of the transfer route rules before the account-adapter refactor: every value is an explicit literal, so the derived rules
 * of the refactor must reproduce this table exactly.
 */

const ACCOUNTS: PortfolioAccount[] = ['tokens', 'predictions', 'perps'];
const BOOLS = [true, false] as const;

// [perps][`from>to`] → isValidTransferPair, which reads the Perps flag through the descriptor's isEnabled().
const VALID_PAIRS: Record<'perpsOn' | 'perpsOff', Record<string, boolean>> = {
    perpsOn: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': true,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': true,
        'perps>tokens': true,
        'perps>predictions': true,
        'perps>perps': false,
    },
    perpsOff: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': false,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': false,
        'perps>tokens': false,
        'perps>predictions': false,
        'perps>perps': false,
    },
};

describe('isValidTransferPair truth table', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    for (const perps of BOOLS) {
        it(`every ordered pair, Perps ${perps ? 'on' : 'off'}`, () => {
            vi.spyOn(getTransferAccountDescriptor('perps'), 'isEnabled').mockReturnValue(perps);
            const actual = Object.fromEntries(
                ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [`${from}>${to}`, isValidTransferPair(from, to)])),
            );
            expect(actual).toEqual(VALID_PAIRS[perps ? 'perpsOn' : 'perpsOff']);
        });
    }

    it('rejects a missing or unknown side', () => {
        expect(isValidTransferPair('tokens', null)).toBe(false);
        expect(isValidTransferPair(null, 'tokens')).toBe(false);
        expect(isValidTransferPair(undefined, undefined)).toBe(false);
        expect(isValidTransferPair('tokens', 'cards' as PortfolioAccount)).toBe(false);
        expect(isValidTransferPair('wallet' as PortfolioAccount, 'tokens')).toBe(false);
    });
});

type CandidateKey = 'null' | PortfolioAccount;

// [perps][other] → transferCandidates(other, perpsEnabled)
const CANDIDATES: Record<'perpsOn' | 'perpsOff', Record<CandidateKey, PortfolioAccount[]>> = {
    perpsOn: {
        null: ['tokens', 'predictions', 'perps'],
        tokens: ['predictions', 'perps'],
        predictions: ['tokens', 'perps'],
        perps: ['tokens', 'predictions'],
    },
    perpsOff: {
        null: ['tokens', 'predictions'],
        tokens: ['predictions'],
        predictions: ['tokens'],
        perps: ['tokens', 'predictions'],
    },
};

describe('transferCandidates truth table', () => {
    for (const perps of BOOLS) {
        it(`Perps ${perps ? 'on' : 'off'}`, () => {
            const actual = Object.fromEntries(
                (['null', ...ACCOUNTS] as CandidateKey[]).map((other) => [
                    other,
                    transferCandidates(other === 'null' ? null : other, perps),
                ]),
            );
            expect(actual).toEqual(CANDIDATES[perps ? 'perpsOn' : 'perpsOff']);
        });
    }
});

function values(input: Partial<Record<PortfolioAccount, string | undefined>>) {
    return { tokens: '0', predictions: '0', perps: '0', ...input } as Record<PortfolioAccount, string>;
}

describe('resolveTransferPair ranking', () => {
    describe('without an anchor', () => {
        it('a full tie keeps the declared order (tokens, predictions, perps) per flag', () => {
            const zero = values({});
            expect(resolveTransferPair(zero, true)).toEqual({ from: 'tokens', to: 'perps' });
            expect(resolveTransferPair(zero, false)).toEqual({ from: 'tokens', to: 'predictions' });
        });

        it('goes highest → lowest account', () => {
            const v = values({ tokens: '100', predictions: '50', perps: '10' });
            expect(resolveTransferPair(v, true)).toEqual({ from: 'tokens', to: 'perps' });
            expect(resolveTransferPair(v, false)).toEqual({ from: 'tokens', to: 'predictions' });
            expect(resolveTransferPair(values({ predictions: '100', tokens: '50', perps: '20' }), true)).toEqual({
                from: 'predictions',
                to: 'perps',
            });
            expect(resolveTransferPair(values({ perps: '100', tokens: '50', predictions: '20' }), true)).toEqual({
                from: 'perps',
                to: 'predictions',
            });
        });

        it('ignores the Perps value while the Perps flag is off', () => {
            const v = values({ perps: '500', predictions: '100', tokens: '50' });
            expect(resolveTransferPair(v, false)).toEqual({ from: 'predictions', to: 'tokens' });
        });

        it('counts missing values as 0 (a tie for lowest keeps the declared order)', () => {
            const v = values({ predictions: '5', perps: undefined });
            expect(resolveTransferPair(v, true)).toEqual({ from: 'predictions', to: 'perps' });
        });
    });

    describe('with an anchor', () => {
        it('Tokens: the lowest of the others', () => {
            const v = values({ predictions: '10', perps: '5' });
            expect(resolveTransferPair(v, true, 'tokens')).toEqual({ from: 'tokens', to: 'perps' });
            expect(resolveTransferPair(v, false, 'tokens')).toEqual({ from: 'tokens', to: 'predictions' });
        });

        it('Tokens: a tied lowest falls back to Predictions', () => {
            expect(resolveTransferPair(values({}), true, 'tokens')).toEqual({ from: 'tokens', to: 'predictions' });
            expect(resolveTransferPair(values({ predictions: '1', perps: '1' }), true, 'tokens')).toEqual({
                from: 'tokens',
                to: 'predictions',
            });
        });

        it('Predictions: the lowest of the others; a tie falls back to Tokens', () => {
            expect(resolveTransferPair(values({ tokens: '10', perps: '5' }), true, 'predictions')).toEqual({
                from: 'predictions',
                to: 'perps',
            });
            expect(resolveTransferPair(values({ tokens: '5', perps: '5' }), true, 'predictions')).toEqual({
                from: 'predictions',
                to: 'tokens',
            });
            expect(resolveTransferPair(values({ tokens: '5', perps: '1' }), false, 'predictions')).toEqual({
                from: 'predictions',
                to: 'tokens',
            });
        });

        it('Perps: the lowest of Tokens/Predictions; ignored while the Perps flag is off', () => {
            expect(resolveTransferPair(values({ tokens: '3', predictions: '7' }), true, 'perps')).toEqual({
                from: 'perps',
                to: 'tokens',
            });
            expect(resolveTransferPair(values({ tokens: '9', predictions: '7' }), true, 'perps')).toEqual({
                from: 'perps',
                to: 'predictions',
            });
            expect(resolveTransferPair(values({}), false, 'perps')).toEqual({ from: 'tokens', to: 'predictions' });
        });
    });
});
