import { describe, expect, it } from 'vitest';

import {
    filterAndSortCryptoQuickBuyEvents,
    hasAllQuickBuyCoins,
} from '#/helpers/prediction/category/filterCryptoQuickBuyEvents.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

function baseEvent(overrides: Partial<PolymarketEventListData>): PolymarketEventListData {
    return {
        id: 'e1',
        ticker: 'e1',
        slug: 'e1',
        title: 'e1',
        description: '',
        resolutionSource: '',
        startDate: '',
        creationDate: '',
        endDate: '',
        image: '',
        icon: '',
        active: true,
        closed: false,
        archived: false,
        new: false,
        featured: false,
        restricted: false,
        liquidity: 0,
        volume: 0,
        openInterest: 0,
        createdAt: '',
        updatedAt: '',
        competitive: 0,
        volume24hr: 0,
        volume1wk: 0,
        volume1mo: 0,
        volume1yr: 0,
        enableOrderBook: false,
        liquidityClob: 0,
        negRisk: false,
        negRiskMarketID: '',
        commentCount: 0,
        markets: [],
        tags: [],
        cyom: false,
        showAllOutcomes: false,
        showMarketImages: false,
        enableNegRisk: false,
        automaticallyActive: false,
        gmpChartMode: '',
        negRiskAugmented: false,
        featuredOrder: 0,
        pendingDeployment: false,
        deploying: false,
        deployingTimestamp: '',
        requiresTranslation: false,
        is_ff_activity: false,
        ...overrides,
    };
}

describe('filterAndSortCryptoQuickBuyEvents', () => {
    it('keeps only BTC/ETH/SOL and sorts BTC → ETH → SOL, preserving volume order within a coin', () => {
        const events = [
            baseEvent({ id: 'eth-1', slug: 'eth-a' }),
            baseEvent({ id: 'sol-1', slug: 'sol-a' }),
            baseEvent({ id: 'doge-1', slug: 'doge-a' }),
            baseEvent({ id: 'btc-1', slug: 'btc-a' }),
            baseEvent({ id: 'btc-2', slug: 'btc-b' }),
            baseEvent({ id: 'random-1', slug: 'election' }),
        ];

        const result = filterAndSortCryptoQuickBuyEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-1', 'btc-2', 'eth-1', 'sol-1']);
    });

    it('returns an empty array when no event is BTC/ETH/SOL', () => {
        const events = [baseEvent({ id: 'doge', slug: 'doge-a' }), baseEvent({ id: 'xrp', slug: 'xrp-a' })];
        expect(filterAndSortCryptoQuickBuyEvents(events)).toEqual([]);
    });

    it('drops recurring markets whose endDate has passed (zombie cycles), keeps open-ended ones', () => {
        // Polymarket leaves old cycles flagged active long after their window; Quick Buy must hide
        // them so current ETH/SOL markets aren't buried under stale high-volume BTC cycles.
        const events = [
            baseEvent({ id: 'btc-past', slug: 'btc-a', endDate: '2020-01-01T00:00:00Z' }), // expired
            baseEvent({ id: 'btc-live', slug: 'btc-b', endDate: '2099-01-01T00:00:00Z' }), // future
            baseEvent({ id: 'eth-open', slug: 'eth-a', endDate: '' }), // open-ended → kept
            baseEvent({ id: 'sol-past', slug: 'sol-a', endDate: '2020-01-01T00:00:00Z' }), // expired
        ];
        const result = filterAndSortCryptoQuickBuyEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-live', 'eth-open']);
    });

    it('collapses periodic Up/Down windows to one card per coin, current window first (FW-8060)', () => {
        const now = Date.now();
        const window = (id: string, coinSlug: string, offsetMinutes: number) =>
            baseEvent({
                id,
                slug: `${coinSlug}-up-or-down-15m-${Math.floor((now + offsetMinutes * 60_000) / 1000)}`,
                startDate: new Date(now + offsetMinutes * 60_000).toISOString(),
                endDate: new Date(now + (offsetMinutes + 15) * 60_000).toISOString(),
            });

        const events = [
            window('btc-upcoming', 'bitcoin', 15),
            window('btc-current', 'bitcoin', -5),
            window('eth-current', 'ethereum', -5),
            window('sol-upcoming', 'solana', 15),
        ];
        const result = filterAndSortCryptoQuickBuyEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-current', 'eth-current', 'sol-upcoming']);
    });
});

describe('hasAllQuickBuyCoins (paging stop condition)', () => {
    const now = Date.now();
    const window = (id: string, coinSlug: string) =>
        baseEvent({
            id,
            slug: `${coinSlug}-updown-15m-${Math.floor(now / 1000)}`,
            startDate: new Date(now - 60_000).toISOString(),
            endDate: new Date(now + 10 * 60_000).toISOString(),
        });

    it('is false while a Quick Buy coin has no live window, true once BTC/ETH/SOL all have one', () => {
        expect(hasAllQuickBuyCoins([window('btc', 'btc'), window('eth', 'eth')])).toBe(false);
        expect(hasAllQuickBuyCoins([window('btc', 'btc'), window('eth', 'eth'), window('sol', 'sol')])).toBe(true);
    });

    it('is false when the only windows are zombies (paging must continue to find live ones)', () => {
        const zombie = (id: string, coinSlug: string) =>
            baseEvent({
                id,
                slug: `${coinSlug}-updown-15m-1`,
                startDate: '2020-01-01T00:00:00Z',
                endDate: '2020-01-01T00:15:00Z',
            });
        expect(hasAllQuickBuyCoins([zombie('btc', 'btc'), zombie('eth', 'eth'), zombie('sol', 'sol')])).toBe(false);
    });

    it('ignores non-Quick Buy coins, so a page of BNB/XRP windows alone stays incomplete', () => {
        expect(hasAllQuickBuyCoins([window('bnb', 'bnb'), window('xrp', 'xrp')])).toBe(false);
    });
});
