import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type PortfolioAccount, resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import { anchoredTransferCandidates, isValidTransferPair, transferCandidates } from '#/helpers/transfer/routeMatrix.js';

/**
 * Characterization of the transfer route rules before the account-adapter refactor: every value is an explicit literal, so the derived rules
 * of the refactor must reproduce this table exactly.
 */

const ACCOUNTS: PortfolioAccount[] = ['tokens', 'predictions', 'perps', 'cards'];
const BOOLS = [true, false] as const;
type FlagKey = 'perpsOn' | 'perpsOff' | 'perpsOnCardsOn' | 'perpsOffCardsOn';

function flagKey(perps: boolean, cards: boolean): FlagKey {
    return `perps${perps ? 'On' : 'Off'}${cards ? 'CardsOn' : ''}` as FlagKey;
}

const flags = vi.hoisted(() => ({ cards: false }));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => flags.cards }));

beforeEach(() => {
    flags.cards = false;
});

// [perps, cards][`from>to`] → isValidTransferPair, which reads the Perps and Cards flags through the
// descriptors' isEnabled(). Cards (FW-8222) pairs with Tokens, and since D-cards-composites with
// Predictions and Perps through Tokens (a deliberate change from the Tokens-only table).
const VALID_PAIRS: Record<FlagKey, Record<string, boolean>> = {
    perpsOn: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': true,
        'tokens>cards': false,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': true,
        'predictions>cards': false,
        'perps>tokens': true,
        'perps>predictions': true,
        'perps>perps': false,
        'perps>cards': false,
        'cards>tokens': false,
        'cards>predictions': false,
        'cards>perps': false,
        'cards>cards': false,
    },
    perpsOff: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': false,
        'tokens>cards': false,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': false,
        'predictions>cards': false,
        'perps>tokens': false,
        'perps>predictions': false,
        'perps>perps': false,
        'perps>cards': false,
        'cards>tokens': false,
        'cards>predictions': false,
        'cards>perps': false,
        'cards>cards': false,
    },
    perpsOnCardsOn: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': true,
        'tokens>cards': true,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': true,
        'predictions>cards': true,
        'perps>tokens': true,
        'perps>predictions': true,
        'perps>perps': false,
        'perps>cards': true,
        'cards>tokens': true,
        'cards>predictions': true,
        'cards>perps': true,
        'cards>cards': false,
    },
    perpsOffCardsOn: {
        'tokens>tokens': false,
        'tokens>predictions': true,
        'tokens>perps': false,
        'tokens>cards': true,
        'predictions>tokens': true,
        'predictions>predictions': false,
        'predictions>perps': false,
        'predictions>cards': true,
        'perps>tokens': false,
        'perps>predictions': false,
        'perps>perps': false,
        'perps>cards': false,
        'cards>tokens': true,
        'cards>predictions': true,
        'cards>perps': false,
        'cards>cards': false,
    },
};

describe('isValidTransferPair truth table', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    for (const cards of BOOLS) {
        for (const perps of BOOLS) {
            it(`every ordered pair, Perps ${perps ? 'on' : 'off'}, Cards ${cards ? 'on' : 'off'}`, () => {
                vi.spyOn(getTransferAccountDescriptor('perps'), 'isEnabled').mockReturnValue(perps);
                flags.cards = cards;
                const actual = Object.fromEntries(
                    ACCOUNTS.flatMap((from) => ACCOUNTS.map((to) => [`${from}>${to}`, isValidTransferPair(from, to)])),
                );
                expect(actual).toEqual(VALID_PAIRS[flagKey(perps, cards)]);
            });
        }
    }

    it('rejects a missing or unknown side', () => {
        expect(isValidTransferPair('tokens', null)).toBe(false);
        expect(isValidTransferPair(null, 'tokens')).toBe(false);
        expect(isValidTransferPair(undefined, undefined)).toBe(false);
        expect(isValidTransferPair('tokens', 'cards')).toBe(false);
        expect(isValidTransferPair('wallet' as PortfolioAccount, 'tokens')).toBe(false);
    });
});

type CandidateKey = 'null' | PortfolioAccount;

// [perps, cards][other] → transferCandidates(other, perpsEnabled); the Cards flag comes from its descriptor.
const CANDIDATES: Record<FlagKey, Record<CandidateKey, PortfolioAccount[]>> = {
    perpsOn: {
        null: ['tokens', 'predictions', 'perps'],
        tokens: ['predictions', 'perps'],
        predictions: ['tokens', 'perps'],
        perps: ['tokens', 'predictions'],
        cards: ['tokens', 'predictions', 'perps'],
    },
    perpsOff: {
        null: ['tokens', 'predictions'],
        tokens: ['predictions'],
        predictions: ['tokens'],
        perps: ['tokens', 'predictions'],
        cards: ['tokens', 'predictions'],
    },
    perpsOnCardsOn: {
        null: ['tokens', 'predictions', 'perps', 'cards'],
        tokens: ['predictions', 'perps', 'cards'],
        predictions: ['tokens', 'perps', 'cards'],
        perps: ['tokens', 'predictions', 'cards'],
        cards: ['tokens', 'predictions', 'perps'],
    },
    perpsOffCardsOn: {
        null: ['tokens', 'predictions', 'cards'],
        tokens: ['predictions', 'cards'],
        predictions: ['tokens', 'cards'],
        perps: ['tokens', 'predictions', 'cards'],
        cards: ['tokens', 'predictions'],
    },
};

describe('transferCandidates truth table', () => {
    for (const cards of BOOLS) {
        for (const perps of BOOLS) {
            it(`Perps ${perps ? 'on' : 'off'}, Cards ${cards ? 'on' : 'off'}`, () => {
                flags.cards = cards;
                const actual = Object.fromEntries(
                    (['null', ...ACCOUNTS] as CandidateKey[]).map((other) => [
                        other,
                        transferCandidates(other === 'null' ? null : other, perps),
                    ]),
                );
                expect(actual).toEqual(CANDIDATES[flagKey(perps, cards)]);
            });
        }
    }
});

// [cards][perps][anchor] → anchoredTransferCandidates(anchor, perpsEnabled, cardsEnabled)
const ANCHORED: Record<
    'cardsOn' | 'cardsOff',
    Record<'perpsOn' | 'perpsOff', Record<PortfolioAccount, PortfolioAccount[]>>
> = {
    cardsOn: {
        perpsOn: {
            tokens: ['predictions', 'perps', 'cards', 'tokens'],
            predictions: ['tokens', 'perps', 'cards', 'predictions'],
            perps: ['tokens', 'predictions', 'cards', 'perps'],
            cards: ['tokens', 'predictions', 'perps', 'cards'],
        },
        perpsOff: {
            tokens: ['predictions', 'cards', 'tokens'],
            predictions: ['tokens', 'cards', 'predictions'],
            perps: [],
            cards: ['tokens', 'predictions', 'cards'],
        },
    },
    cardsOff: {
        perpsOn: {
            tokens: ['predictions', 'perps', 'tokens'],
            predictions: ['tokens', 'perps', 'predictions'],
            perps: ['tokens', 'predictions', 'perps'],
            cards: [],
        },
        perpsOff: {
            tokens: ['predictions', 'tokens'],
            predictions: ['tokens', 'predictions'],
            perps: [],
            cards: [],
        },
    },
};

describe('anchoredTransferCandidates truth table', () => {
    for (const cards of BOOLS) {
        for (const perps of BOOLS) {
            it(`Cards ${cards ? 'on' : 'off'}, Perps ${perps ? 'on' : 'off'}`, () => {
                flags.cards = cards;
                const actual = Object.fromEntries(
                    ACCOUNTS.map((anchor) => [anchor, anchoredTransferCandidates(anchor, perps, cards)]),
                );
                expect(actual).toEqual(ANCHORED[cards ? 'cardsOn' : 'cardsOff'][perps ? 'perpsOn' : 'perpsOff']);
            });
        }
    }

    it('reads the cardsEnabled argument, not the isCardsEnabled flag', () => {
        flags.cards = false;
        expect(anchoredTransferCandidates('cards', true, true)).toEqual(['tokens', 'predictions', 'perps', 'cards']);
        flags.cards = true;
        expect(anchoredTransferCandidates('cards', true, false)).toEqual([]);
        expect(anchoredTransferCandidates('tokens', true, false)).toEqual(['predictions', 'perps', 'tokens']);
    });
});
function values(input: Partial<Record<PortfolioAccount, string | undefined>>) {
    return { tokens: '0', predictions: '0', perps: '0', cards: '0', ...input };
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

        it('counts unreadable values as 0', () => {
            const v = values({ tokens: 'abc', predictions: '5', perps: undefined });
            expect(resolveTransferPair(v, true, undefined, false)).toEqual({ from: 'predictions', to: 'perps' });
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

    describe('with the Cards account (FW-8222)', () => {
        it('a full tie keeps the pre-Cards default', () => {
            expect(resolveTransferPair(values({}), true, undefined, true)).toEqual({ from: 'tokens', to: 'perps' });
            expect(resolveTransferPair(values({}), false, undefined, true)).toEqual({
                from: 'tokens',
                to: 'predictions',
            });
        });

        it('Cards highest goes to Tokens; Cards lowest is funded only from Tokens', () => {
            expect(resolveTransferPair(values({ cards: '100', tokens: '50' }), true, undefined, true)).toEqual({
                from: 'cards',
                to: 'tokens',
            });
            expect(
                resolveTransferPair(values({ tokens: '100', predictions: '5', perps: '20' }), true, undefined, true),
            ).toEqual({ from: 'tokens', to: 'cards' });
            expect(
                resolveTransferPair(values({ predictions: '100', tokens: '10', perps: '20' }), true, undefined, true),
            ).toEqual({ from: 'predictions', to: 'tokens' });
        });

        it('ignores Cards while its flag is off', () => {
            expect(resolveTransferPair(values({ cards: '999', tokens: '5' }), true)).toEqual({
                from: 'tokens',
                to: 'perps',
            });
        });

        it('anchored on Cards always goes to Tokens', () => {
            expect(resolveTransferPair(values({ tokens: '100' }), true, 'cards', true)).toEqual({
                from: 'cards',
                to: 'tokens',
            });
        });
    });
});
