import { describe, expect, test } from 'vitest';

import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import {
    EMPTY_TAKES_FILTER,
    isTakesFilterActive,
    listTakeOutcomeOptions,
    needsTakeLiveState,
    resolvePageBadgeTarget,
    resolveTakeFilterVerdict,
    selectFilteredTakes,
    type TakesFilter,
} from '#/helpers/takes/takesFilter.js';

const MARKET = { id: '1', slug: 's', title: 't', icon: '', version: 'v1', gameId: '' };
const marketTake: Ltp1Context = { type: 'polymarket-market', id: 'x', categories: [], market: MARKET };
const tradeTake = (conditionId: string, outcomeIndex: number) =>
    ({
        type: 'polymarket-trade',
        id: 'x',
        categories: [],
        market: MARKET,
        trade: { conditionId, outcomeIndex },
    }) as unknown as Ltp1Context;

const positions = (conditionId: string, outcomeIndex: number) => ({
    status: 'loaded' as const,
    data: {
        family: 'polymarket',
        positions: [{ conditionId, outcomeIndex, outcome: 'Over', currentValue: 1, title: '' }],
    },
});

const withPositions: TakesFilter = { ...EMPTY_TAKES_FILTER, onlyWithPositions: true };

describe('resolveTakeFilterVerdict', () => {
    test('"only users with positions" keeps what shows a badge and waits while pending', () => {
        const verdict = (live: Parameters<typeof resolveTakeFilterVerdict>[0]['live'], hasSnapshot = false) =>
            resolveTakeFilterVerdict({ filter: withPositions, context: marketTake, live, hasSnapshot });
        expect(verdict(positions('a', 0))).toBe('keep');
        expect(verdict({ status: 'loaded', data: null }, true)).toBe('drop');
        expect(verdict({ status: 'pending' }, true)).toBe('pending');
        // A resolved "no Firefly wallet" drops the post even with a snapshot; only a failed lookup falls back to it.
        expect(verdict({ status: 'no-wallet' }, true)).toBe('drop');
        expect(verdict({ status: 'no-wallet' })).toBe('drop');
        expect(verdict({ status: 'error' }, true)).toBe('keep');
        expect(verdict({ status: 'error' })).toBe('drop');
    });

    test('the outcome filter matches trade Takes by condition id and others by what the author holds', () => {
        const filter: TakesFilter = { ...EMPTY_TAKES_FILTER, outcome: { conditionId: 'a', outcomeIndex: 0 } };
        const verdict = (context: Ltp1Context, live: Parameters<typeof resolveTakeFilterVerdict>[0]['live']) =>
            resolveTakeFilterVerdict({ filter, context, live, hasSnapshot: false });
        expect(verdict(tradeTake('a', 0), { status: 'pending' })).toBe('keep');
        expect(verdict(tradeTake('a', 1), { status: 'pending' })).toBe('drop');
        expect(verdict(marketTake, positions('a', 0))).toBe('keep');
        expect(verdict(marketTake, positions('b', 0))).toBe('drop');
        expect(verdict(marketTake, { status: 'pending' })).toBe('pending');
        expect(needsTakeLiveState(filter, tradeTake('a', 0))).toBe(false);
        expect(needsTakeLiveState(filter, marketTake)).toBe(true);
    });

    test('the filter is active once any part is set', () => {
        expect(isTakesFilterActive(withPositions)).toBe(true);
        expect(isTakesFilterActive(EMPTY_TAKES_FILTER)).toBe(false);
    });
});

describe('selectFilteredTakes', () => {
    test('shows the kept posts up to the first undecided one', () => {
        expect(selectFilteredTakes(['a', 'b', 'c', 'd'], ['keep', 'drop', 'pending', 'keep'])).toEqual({
            visible: ['a'],
            pending: true,
        });
        expect(selectFilteredTakes(['a', 'b', 'c'], ['keep', 'drop', 'keep'])).toEqual({
            visible: ['a', 'c'],
            pending: false,
        });
    });
});

describe('selector options', () => {
    test('lists every market outcome as "market - outcome"', () => {
        expect(
            listTakeOutcomeOptions([
                {
                    conditionId: 'a',
                    title: 'Will it go over?',
                    groupItemTitle: 'Total: O/U 5.5',
                    outcomes: [{ label: 'Over' }, { label: 'Under' }],
                },
            ]),
        ).toEqual([
            { conditionId: 'a', outcomeIndex: 0, label: 'Total: O/U 5.5 - Over' },
            { conditionId: 'a', outcomeIndex: 1, label: 'Total: O/U 5.5 - Under' },
        ]);
    });

    test('turns the page target into a badge target for legacy comments', () => {
        expect(resolvePageBadgeTarget({ type: 'perps-market', coin: 'BTC' })).toEqual({ family: 'perps', coin: 'BTC' });
        expect(
            resolvePageBadgeTarget({
                type: 'token',
                assetId: 'eip155:1/slip44:60',
                assetIds: ['eip155:1/slip44:60', 'eip155:8453/slip44:60'],
            }),
        ).toEqual({
            family: 'token',
            chainId: 1,
            address: null,
        });
        expect(resolvePageBadgeTarget(undefined)).toBeNull();
    });
});
