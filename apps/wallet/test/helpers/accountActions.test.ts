import { describe, expect, it } from 'vitest';

import { type PortfolioAccount, resolveTransferPair } from '#/components/FireflyWallet/accountActions';

type Values = Partial<Record<PortfolioAccount, string | undefined>>;

/** Fills the accounts a case leaves out with 0 (the cards slot is ignored while Cards is off). */
function values(input: Values): Record<PortfolioAccount, string | undefined> {
    return { tokens: '0', predictions: '0', perps: '0', cards: '0', ...input };
}

function isCardsLegValid({ from, to }: { from: PortfolioAccount; to: PortfolioAccount }) {
    if (from !== 'cards' && to !== 'cards') return from !== to;
    return from === 'tokens' || to === 'tokens';
}

describe('resolveTransferPair', () => {
    it('picks highest-USD → lowest-USD without an anchor (home)', () => {
        expect(resolveTransferPair(values({ tokens: '100', predictions: '5', perps: '40' }), true)).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(resolveTransferPair(values({ tokens: '5', predictions: '100', perps: '40' }), true)).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({ tokens: '5', predictions: '40', perps: '100' }), true)).toEqual({
            from: 'perps',
            to: 'tokens',
        });
    });

    it('keeps the stable tokens → perps order when all values tie or are unreadable', () => {
        // The descending sort is stable, so a full tie keeps the declared
        // account order and picks its ends — the pre-existing home behavior.
        expect(resolveTransferPair(values({ tokens: '10', predictions: '10', perps: '10' }), true)).toEqual({
            from: 'tokens',
            to: 'perps',
        });
        expect(
            resolveTransferPair(values({ tokens: undefined, predictions: undefined, perps: undefined }), true),
        ).toEqual({
            from: 'tokens',
            to: 'perps',
        });
    });

    it('anchors from the given account and picks the lowest-USD of the others', () => {
        expect(resolveTransferPair(values({ tokens: '100', predictions: '5', perps: '40' }), true, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(
            resolveTransferPair(values({ tokens: '5', predictions: '100', perps: '40' }), true, 'predictions'),
        ).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({ tokens: '100', predictions: '5', perps: '40' }), true, 'perps')).toEqual({
            from: 'perps',
            to: 'predictions',
        });
    });

    it('falls back to anchor → tokens (tokens → predictions when anchored on tokens) on ties', () => {
        expect(resolveTransferPair(values({ tokens: '10', predictions: '10', perps: '10' }), true, 'perps')).toEqual({
            from: 'perps',
            to: 'tokens',
        });
        expect(
            resolveTransferPair(values({ tokens: '10', predictions: '10', perps: '10' }), true, 'predictions'),
        ).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({ tokens: '10', predictions: '10', perps: '10' }), true, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
    });

    it('treats unreadable values as 0, not as ties with a readable value', () => {
        expect(
            resolveTransferPair(values({ tokens: '10', predictions: undefined, perps: '5' }), true, 'tokens'),
        ).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
        expect(resolveTransferPair(values({ tokens: '0', predictions: '5', perps: '0' }), true, 'predictions')).toEqual(
            {
                from: 'predictions',
                to: 'tokens',
            },
        );
    });

    it('drops perps when the feature is off, including as the anchor', () => {
        expect(resolveTransferPair(values({ tokens: '5', predictions: '10', perps: '100' }), false)).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({ tokens: '5', predictions: '10', perps: '100' }), false, 'perps')).toEqual({
            from: 'predictions',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({ tokens: '5', predictions: '10', perps: '100' }), false, 'tokens')).toEqual({
            from: 'tokens',
            to: 'predictions',
        });
    });
});

describe('resolveTransferPair with the Cards account (FW-8222)', () => {
    it('ignores cards while the Cards feature is off, including as the anchor', () => {
        expect(
            resolveTransferPair(values({ tokens: '5', predictions: '10', perps: '40', cards: '999' }), true),
        ).toEqual({ from: 'perps', to: 'tokens' });
        expect(
            resolveTransferPair(values({ tokens: '5', predictions: '10', perps: '40', cards: '999' }), true, 'cards'),
        ).toEqual({ from: 'perps', to: 'tokens' });
    });

    it('sends the highest-value Cards account to tokens', () => {
        expect(
            resolveTransferPair(
                values({ tokens: '50', predictions: '1', perps: '20', cards: '100' }),
                true,
                undefined,
                true,
            ),
        ).toEqual({ from: 'cards', to: 'tokens' });
    });

    it('funds the lowest-value Cards account from tokens when tokens is the highest', () => {
        expect(
            resolveTransferPair(
                values({ tokens: '100', predictions: '5', perps: '20', cards: '1' }),
                true,
                undefined,
                true,
            ),
        ).toEqual({ from: 'tokens', to: 'cards' });
    });

    it('skips a lowest-value Cards account for the next valid destination when tokens is not the highest', () => {
        expect(
            resolveTransferPair(
                values({ tokens: '10', predictions: '100', perps: '20', cards: '1' }),
                true,
                undefined,
                true,
            ),
        ).toEqual({ from: 'predictions', to: 'tokens' });
        expect(
            resolveTransferPair(
                values({ tokens: '30', predictions: '5', perps: '100', cards: '1' }),
                true,
                undefined,
                true,
            ),
        ).toEqual({ from: 'perps', to: 'predictions' });
    });

    it('keeps the pre-Cards default on a full tie', () => {
        expect(resolveTransferPair(values({}), true, undefined, true)).toEqual({ from: 'tokens', to: 'perps' });
        expect(resolveTransferPair(values({}), false, undefined, true)).toEqual({ from: 'tokens', to: 'predictions' });
    });

    it('anchored on cards always goes to tokens', () => {
        expect(resolveTransferPair(values({ tokens: '100', cards: '5' }), true, 'cards', true)).toEqual({
            from: 'cards',
            to: 'tokens',
        });
        expect(resolveTransferPair(values({}), false, 'cards', true)).toEqual({ from: 'cards', to: 'tokens' });
    });

    it('never offers cards to a Predictions or Perps anchor', () => {
        expect(
            resolveTransferPair(
                values({ tokens: '50', predictions: '100', perps: '20', cards: '0' }),
                true,
                'predictions',
                true,
            ),
        ).toEqual({ from: 'predictions', to: 'perps' });
        expect(
            resolveTransferPair(
                values({ tokens: '50', predictions: '30', perps: '100', cards: '0' }),
                true,
                'perps',
                true,
            ),
        ).toEqual({ from: 'perps', to: 'predictions' });
    });

    it('anchored on tokens picks a strictly lowest Cards account', () => {
        expect(
            resolveTransferPair(
                values({ tokens: '50', predictions: '30', perps: '20', cards: '1' }),
                true,
                'tokens',
                true,
            ),
        ).toEqual({ from: 'tokens', to: 'cards' });
    });

    it('never produces an invalid leg for any ordering of values', () => {
        const levels = ['0', '1', '2', '3'];
        for (const tokens of levels)
            for (const predictions of levels)
                for (const perps of levels)
                    for (const cards of levels)
                        for (const perpsEnabled of [true, false])
                            for (const anchor of [undefined, 'tokens', 'predictions', 'perps', 'cards'] as const) {
                                const pair = resolveTransferPair(
                                    { tokens, predictions, perps, cards },
                                    perpsEnabled,
                                    anchor,
                                    true,
                                );
                                expect(isCardsLegValid(pair)).toBe(true);
                                if (!perpsEnabled) expect([pair.from, pair.to]).not.toContain('perps');
                            }
    });
});
