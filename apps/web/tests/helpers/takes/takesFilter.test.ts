import { describe, expect, test } from 'vitest';

import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { readTakeBadgeSnapshot, type TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import {
    EMPTY_TAKES_FILTER,
    isTakesFilterActive,
    listTakeOutcomeOptions,
    needsTakeLiveState,
    resolvePageBadgeTarget,
    resolveTakeFilterVerdict,
    resolveTakeSnapshotTarget,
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

    test('a snapshot about another coin does not keep a post whose lookup failed', () => {
        const post = (coin: string) =>
            ({
                metadata: {
                    tags: [],
                    attributes: [
                        {
                            key: 'firefly.position',
                            value: JSON.stringify({
                                schema: 1,
                                kind: 'perps',
                                coin,
                                leverage: 40,
                                side: 'long',
                                usdValue: 9,
                            }),
                        },
                    ],
                },
            }) as unknown as Pick<Post, 'metadata'>;
        const eth: TakeBadgeTarget = { family: 'perps', coin: 'ETH' };
        const verdict = (coin: string) =>
            resolveTakeFilterVerdict({
                filter: withPositions,
                context: null,
                live: { status: 'error' },
                hasSnapshot: !!readTakeBadgeSnapshot(post(coin), eth),
            });
        expect(verdict('ETH')).toBe('keep');
        expect(verdict('BTC')).toBe('drop');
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
        expect(
            resolvePageBadgeTarget({ type: 'token', assetId: 'eip155:1/slip44:60', assetIds: [], symbol: 'ETH' }),
        ).toEqual({ family: 'token', chainId: 1, address: null, symbol: 'ETH' });
        const markets = [{ id: '1', conditionId: '0xabc' }];
        expect(resolvePageBadgeTarget({ type: 'polymarket-event', eventId: '7', markets })).toEqual({
            family: 'polymarket',
            eventId: '7',
            markets,
        });
        expect(resolvePageBadgeTarget(undefined)).toBeNull();
    });

    test("a Take's snapshot target takes the markets of the page's event when it is the Take's", () => {
        const markets = [{ id: '1', conditionId: '0xabc' }];
        const page: TakeBadgeTarget = { family: 'polymarket', eventId: '7', markets };
        expect(resolveTakeSnapshotTarget({ family: 'polymarket', eventId: '7' }, page)).toEqual(page);
        // Another event keeps the Take's own target: its snapshot cannot be checked.
        expect(resolveTakeSnapshotTarget({ family: 'polymarket', eventId: '8' }, page)).toEqual({
            family: 'polymarket',
            eventId: '8',
        });
        // A token Take is checked against its own context's symbol only, as its cell does.
        const token: TakeBadgeTarget = { family: 'token', chainId: 1, address: null };
        expect(resolveTakeSnapshotTarget(token, { ...token, symbol: 'ETH' })).toEqual(token);
        expect(resolveTakeSnapshotTarget({ family: 'perps', coin: 'BTC' }, null)).toEqual({
            family: 'perps',
            coin: 'BTC',
        });
        expect(resolveTakeSnapshotTarget(null, page)).toBeNull();
    });
});
