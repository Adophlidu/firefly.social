import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import {
    anchoredTransferCandidates,
    isEnabledTransferAccount,
    isTransferAccount,
    isValidTransferPair,
    resolveAnchoredPair,
    swapTransferPair,
    transferCandidates,
    transferPairStorageKey,
} from '#/helpers/transfer/routeMatrix.js';

const flags = vi.hoisted(() => ({ cards: false }));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => flags.cards }));

beforeEach(() => {
    flags.cards = false;
});

describe('transferCandidates', () => {
    it('excludes the other side and perps when the feature is off', () => {
        expect(transferCandidates('tokens', true)).toEqual(['predictions', 'perps']);
        expect(transferCandidates('tokens', false)).toEqual(['predictions']);
        expect(transferCandidates(null, false)).toEqual(['tokens', 'predictions']);
    });

    it('offers every account when nothing is picked on the other side', () => {
        expect(transferCandidates(null, true)).toEqual(['tokens', 'predictions', 'perps']);
    });

    it('never offers cards while the Cards flag is off', () => {
        expect(transferCandidates('tokens', true)).not.toContain('cards');
        expect(transferCandidates(null, true)).not.toContain('cards');
    });

    describe('with the Cards flag on', () => {
        beforeEach(() => {
            flags.cards = true;
        });

        it('offers cards last, opposite nothing or Tokens', () => {
            expect(transferCandidates(null, true)).toEqual(['tokens', 'predictions', 'perps', 'cards']);
            expect(transferCandidates('tokens', true)).toEqual(['predictions', 'perps', 'cards']);
            expect(transferCandidates('tokens', false)).toEqual(['predictions', 'cards']);
        });

        // D-cards-composites (deliberate change): Cards ↔ Predictions/Perps run through Tokens.
        it('offers Tokens, Predictions and Perps (flag-gated) opposite Cards', () => {
            expect(transferCandidates('cards', true)).toEqual(['tokens', 'predictions', 'perps']);
            expect(transferCandidates('cards', false)).toEqual(['tokens', 'predictions']);
        });

        it('offers cards opposite Predictions and Perps', () => {
            expect(transferCandidates('predictions', true)).toEqual(['tokens', 'perps', 'cards']);
            expect(transferCandidates('perps', true)).toEqual(['tokens', 'predictions', 'cards']);
        });
    });
});

describe('anchoredTransferCandidates', () => {
    it('offers the Cards peers (Tokens, Predictions, Perps when on) and Cards itself', () => {
        expect(anchoredTransferCandidates('cards', true, true)).toEqual(['tokens', 'predictions', 'perps', 'cards']);
        expect(anchoredTransferCandidates('cards', false, true)).toEqual(['tokens', 'predictions', 'cards']);
    });

    it('offers nothing while the anchor account is off', () => {
        expect(anchoredTransferCandidates('cards', true, false)).toEqual([]);
    });

    it('stays generic for the other accounts', () => {
        expect(anchoredTransferCandidates('predictions', true, true)).toEqual([
            'tokens',
            'perps',
            'cards',
            'predictions',
        ]);
        expect(anchoredTransferCandidates('tokens', false, true)).toEqual(['predictions', 'cards', 'tokens']);
    });
});

describe('resolveAnchoredPair', () => {
    it('moves Cards to the other side when a side leaves it', () => {
        expect(resolveAnchoredPair('cards', 'from', 'tokens', { from: 'cards', to: 'tokens' })).toEqual({
            from: 'tokens',
            to: 'cards',
        });
        expect(resolveAnchoredPair('cards', 'to', 'tokens', { from: 'tokens', to: 'cards' })).toEqual({
            from: 'cards',
            to: 'tokens',
        });
    });

    it('keeps a peer on the other side when a side takes Cards', () => {
        expect(resolveAnchoredPair('cards', 'to', 'cards', { from: 'tokens', to: null })).toEqual({
            from: 'tokens',
            to: 'cards',
        });
        expect(resolveAnchoredPair('cards', 'from', 'cards', { from: 'tokens', to: 'tokens' })).toEqual({
            from: 'cards',
            to: 'tokens',
        });
    });

    it('swaps the direction when Cards is picked on the side opposite Cards', () => {
        expect(resolveAnchoredPair('cards', 'to', 'cards', { from: 'cards', to: 'tokens' })).toEqual({
            from: 'tokens',
            to: 'cards',
        });
        expect(resolveAnchoredPair('cards', 'from', 'cards', { from: 'tokens', to: 'cards' })).toEqual({
            from: 'cards',
            to: 'tokens',
        });
    });

    it('keeps Predictions or Perps on the other side when a side takes Cards (D-cards-composites)', () => {
        expect(resolveAnchoredPair('cards', 'from', 'cards', { from: 'perps', to: 'predictions' })).toEqual({
            from: 'cards',
            to: 'predictions',
        });
        expect(resolveAnchoredPair('cards', 'to', 'cards', { from: 'perps', to: null })).toEqual({
            from: 'perps',
            to: 'cards',
        });
    });

    it('falls back to Tokens when the other side is unset', () => {
        expect(resolveAnchoredPair('cards', 'from', 'cards', { from: 'tokens', to: null })).toEqual({
            from: 'cards',
            to: 'tokens',
        });
    });
});

describe('isTransferAccount', () => {
    it('accepts the four sub-accounts and rejects anything else', () => {
        expect(isTransferAccount('tokens')).toBe(true);
        expect(isTransferAccount('predictions')).toBe(true);
        expect(isTransferAccount('perps')).toBe(true);
        expect(isTransferAccount('cards')).toBe(true);
        expect(isTransferAccount('solana')).toBe(false);
        expect(isTransferAccount(undefined)).toBe(false);
        expect(isTransferAccount(null)).toBe(false);
    });
});

function setPerpsEnabled(enabled: boolean) {
    vi.spyOn(getTransferAccountDescriptor('perps'), 'isEnabled').mockReturnValue(enabled);
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('isEnabledTransferAccount', () => {
    it('rejects unknown accounts and Perps while its flag is off', () => {
        setPerpsEnabled(true);
        expect(isEnabledTransferAccount('perps')).toBe(true);
        setPerpsEnabled(false);
        expect(isEnabledTransferAccount('perps')).toBe(false);
        expect(isEnabledTransferAccount('tokens')).toBe(true);
        expect(isEnabledTransferAccount('predictions')).toBe(true);
        expect(isEnabledTransferAccount('solana')).toBe(false);
        expect(isEnabledTransferAccount(undefined)).toBe(false);
    });

    it('accepts cards only with the Cards flag on', () => {
        expect(isEnabledTransferAccount('cards')).toBe(false);
        flags.cards = true;
        expect(isEnabledTransferAccount('cards')).toBe(true);
    });
});

describe('isValidTransferPair', () => {
    it('accepts all six legs', () => {
        setPerpsEnabled(true);
        expect(isValidTransferPair('tokens', 'predictions')).toBe(true);
        expect(isValidTransferPair('tokens', 'perps')).toBe(true);
        expect(isValidTransferPair('predictions', 'tokens')).toBe(true);
        expect(isValidTransferPair('predictions', 'perps')).toBe(true);
        expect(isValidTransferPair('perps', 'tokens')).toBe(true);
        expect(isValidTransferPair('perps', 'predictions')).toBe(true);
    });

    it('rejects same-account and missing sides', () => {
        expect(isValidTransferPair('tokens', 'tokens')).toBe(false);
        expect(isValidTransferPair('tokens', undefined)).toBe(false);
        expect(isValidTransferPair(null, 'perps')).toBe(false);
    });

    it('rejects a Perps side while the Perps flag is off', () => {
        setPerpsEnabled(false);
        expect(isValidTransferPair('tokens', 'perps')).toBe(false);
        expect(isValidTransferPair('perps', 'tokens')).toBe(false);
        expect(isValidTransferPair('tokens', 'predictions')).toBe(true);
    });

    it('accepts Cards ↔ Tokens only with the Cards flag on', () => {
        expect(isValidTransferPair('cards', 'tokens')).toBe(false);
        expect(isValidTransferPair('tokens', 'cards')).toBe(false);
        flags.cards = true;
        expect(isValidTransferPair('cards', 'tokens')).toBe(true);
        expect(isValidTransferPair('tokens', 'cards')).toBe(true);
    });

    it('accepts Cards ↔ Predictions/Perps through Tokens (D-cards-composites) and rejects Cards → Cards', () => {
        flags.cards = true;
        setPerpsEnabled(true);
        expect(isValidTransferPair('cards', 'predictions')).toBe(true);
        expect(isValidTransferPair('cards', 'perps')).toBe(true);
        expect(isValidTransferPair('predictions', 'cards')).toBe(true);
        expect(isValidTransferPair('perps', 'cards')).toBe(true);
        expect(isValidTransferPair('cards', 'cards')).toBe(false);
        setPerpsEnabled(false);
        expect(isValidTransferPair('cards', 'perps')).toBe(false);
    });
});

describe('transferPairStorageKey', () => {
    it('namespaces per pair', () => {
        expect(transferPairStorageKey({ from: 'tokens', to: 'predictions' })).toBe(
            'firefly-transfer-token:tokens:predictions',
        );
    });
});
