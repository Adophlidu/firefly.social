import { describe, expect, it } from 'vitest';

import {
    applySportEventLivePrices,
    collectSportEventMarketAssetIds,
    resolveOrderBookSeedPrices,
} from '#/helpers/prediction/sportEventLivePrices.js';
import type { PolymarketOrderBookData } from '#/providers/types/Firefly.js';
import type { BetsEventDataForUI, BetsMarketDataForUI } from '#/types/prediction.js';

function market(overrides: Partial<BetsMarketDataForUI> = {}): BetsMarketDataForUI {
    return {
        id: 'mkt-1',
        slug: 'test-market',
        questionId: 'mkt-1',
        volume: '100',
        title: 'Match Winner',
        isResolved: false,
        isClosed: false,
        createTime: 1,
        outcomes: [
            { id: 'asset-yes', label: 'Team Liquid', price: '0.485' },
            { id: 'asset-no', label: 'Falcons', price: '0.515' },
        ],
        ...overrides,
    } as BetsMarketDataForUI;
}

function event(overrides: Partial<BetsEventDataForUI> = {}): BetsEventDataForUI {
    return {
        id: 'evt-1',
        slug: 'test-event',
        title: 'Test Event',
        markets: [market()],
        ...overrides,
    } as BetsEventDataForUI;
}

function book(overrides: Partial<PolymarketOrderBookData> = {}): PolymarketOrderBookData {
    return {
        market: 'mkt-1',
        asset_id: 'asset-yes',
        timestamp: '0',
        hash: 'h',
        bids: [{ price: '0.47', size: '10' }],
        // Best ask last, matching the Firefly proxy ordering.
        asks: [
            { price: '0.5', size: '10' },
            { price: '0.49', size: '10' },
        ],
        ...overrides,
    } as PolymarketOrderBookData;
}

describe('collectSportEventMarketAssetIds', () => {
    it('collects every outcome id across all market groups', () => {
        const spread = market({
            id: 'mkt-spread',
            outcomes: [
                { id: 'spread-a', label: 'TL +1.5', price: '0.5' },
                { id: 'spread-b', label: 'FLC -1.5', price: '0.5' },
            ],
        });
        const ids = collectSportEventMarketAssetIds([market(), spread]);
        expect(ids).toEqual(['asset-yes', 'asset-no', 'spread-a', 'spread-b']);
    });

    it('skips resolved and closed markets', () => {
        const ids = collectSportEventMarketAssetIds([
            market({ id: 'resolved', isResolved: true }),
            market({ id: 'closed', isClosed: true }),
            market(),
        ]);
        expect(ids).toEqual(['asset-yes', 'asset-no']);
    });

    it('dedupes ids shared by merged markets and drops empty ones', () => {
        const merged = market({
            id: 'merged',
            outcomes: [
                { id: 'asset-yes', label: 'TL', price: '0.5' },
                { id: '', label: 'no id', price: '0.5' },
            ],
        });
        expect(collectSportEventMarketAssetIds([market(), merged])).toEqual(['asset-yes', 'asset-no']);
    });
});

describe('resolveOrderBookSeedPrices', () => {
    it('seeds each asset with the last ask (best ask)', () => {
        expect(resolveOrderBookSeedPrices([book(), book({ asset_id: 'asset-no' })])).toEqual({
            'asset-yes': '0.49',
            'asset-no': '0.49',
        });
    });

    it('returns empty for missing books or empty ask sides', () => {
        expect(resolveOrderBookSeedPrices(null)).toEqual({});
        expect(resolveOrderBookSeedPrices([])).toEqual({});
        expect(resolveOrderBookSeedPrices([book({ asset_id: '', asks: [] })])).toEqual({});
    });
});

describe('applySportEventLivePrices', () => {
    it('returns the same event reference when nothing to apply', () => {
        const evt = event();
        expect(applySportEventLivePrices(evt, {}, {})).toBe(evt);
    });

    it('returns the same event reference when overrides equal current prices', () => {
        const evt = event();
        expect(applySportEventLivePrices(evt, { 'asset-yes': '0.485' }, {})).toBe(evt);
    });

    it('patches only the outcomes that ticked, leaving other objects intact', () => {
        const spread = market({
            id: 'mkt-spread',
            outcomes: [
                { id: 'spread-a', label: 'TL +1.5', price: '0.5' },
                { id: 'spread-b', label: 'FLC -1.5', price: '0.5' },
            ],
        });
        const evt = event({ markets: [market(), spread] });

        const next = applySportEventLivePrices(evt, { 'asset-yes': '0.61' }, {});
        expect(next).not.toBe(evt);
        expect(next.markets[0]).not.toBe(evt.markets[0]);
        expect(next.markets[0]?.outcomes[1]).toBe(evt.markets[0]?.outcomes[1]);
        expect(next.markets[1]).toBe(evt.markets[1]);
        expect(next.markets[0]?.outcomes[0]?.price).toBe('0.61');
    });

    it('prefers WS price over the order-book seed, and the seed over the SSR price', () => {
        const evt = event();
        const seeded = applySportEventLivePrices(evt, {}, { 'asset-yes': '0.52' });
        expect(seeded.markets[0]?.outcomes[0]?.price).toBe('0.52');

        const live = applySportEventLivePrices(evt, { 'asset-yes': '0.58' }, { 'asset-yes': '0.52' });
        expect(live.markets[0]?.outcomes[0]?.price).toBe('0.58');
    });

    it('keeps the SSR price when neither source has the asset', () => {
        const next = applySportEventLivePrices(event(), { 'unknown-asset': '0.9' }, {});
        expect(next.markets[0]?.outcomes[0]?.price).toBe('0.485');
    });

    it('does not mutate the input event', () => {
        const evt = event();
        applySportEventLivePrices(evt, { 'asset-yes': '0.7' }, { 'asset-no': '0.3' });
        expect(evt.markets[0]?.outcomes[0]?.price).toBe('0.485');
        expect(evt.markets[0]?.outcomes[1]?.price).toBe('0.515');
    });
});
