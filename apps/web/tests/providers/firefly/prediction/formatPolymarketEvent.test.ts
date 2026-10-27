import type { PolymarketEvent, PolymarketMarket, PolymarketSeries } from '@dimensiondev/polymarket/types';
import { PredictionRecurrence } from '@dimensiondev/polymarket/types';
import { describe, expect, it } from 'vitest';

import { PredictionCrypto } from '#/constants/bets.js';
import { formatPolymarketEvent } from '#/providers/firefly/prediction/formatEvents.js';

/** Minimal active binary (Yes/No) sub-market; only `id`/`description` vary between siblings. */
function buildMarket(id: string, description: string): PolymarketMarket {
    return {
        id,
        question: `${id} question`,
        conditionId: `${id}-condition`,
        slug: `${id}-slug`,
        endDate: '2026-12-31T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
        liquidity: '0',
        image: '',
        icon: '',
        description,
        outcomes: '["Yes","No"]',
        outcomePrices: '["0.5","0.5"]',
        volume: '0',
        active: true,
        closed: false,
        new: false,
        negRisk: false,
        umaResolutionStatus: '',
        umaResolutionStatuses: '[]',
        groupItemTitle: '',
        groupItemThreshold: '',
        clobTokenIds: '["yes","no"]',
        oneDayPriceChange: '',
        oneWeekPriceChange: '',
        events: [],
        orderPriceMinTickSize: '0.01',
    };
}

/** Minimal parent event wrapper. */
function buildEvent(
    markets: PolymarketMarket[],
    description = 'This is a market on the outcome of the parent event.',
): PolymarketEvent {
    return {
        id: 'event-1',
        slug: 'event-slug',
        title: 'Parent event',
        // The parent event carries a generic one-liner; sub-markets carry the detailed rules.
        description,
        startDate: '2026-01-01T00:00:00Z',
        creationDate: '2026-01-01T00:00:00Z',
        endDate: '2026-12-31T00:00:00Z',
        image: '',
        icon: '',
        active: true,
        closed: false,
        archived: false,
        new: false,
        liquidity: '0',
        volume: '0',
        openInterest: '0',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        negRisk: false,
        sortBy: '',
        markets,
        series: [],
        tags: [],
    };
}

/** Minimal series fixture. Long-period recurrences ('weekly'/'monthly'/'yearly') arrive raw from gamma
 *  and are NOT PredictionRecurrence members even though the API type claims otherwise — model that. */
function buildSeries(slug: string, recurrence: PredictionRecurrence | string): PolymarketSeries {
    return {
        id: `${slug}-id`,
        slug,
        title: slug,
        seriesType: '',
        recurrence: recurrence as PredictionRecurrence,
        image: '',
        icon: '',
        active: true,
        closed: false,
        archived: false,
        new: false,
        publishedAt: '2026-01-01T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        volume: '0',
        liquidity: '0',
        startDate: '2026-01-01T00:00:00Z',
    };
}

describe('formatPolymarketEvent — sub-market description plumbing (FW-7955)', () => {
    it('carries each sub-market description into the UI market, distinct from the event description', () => {
        const event = buildEvent([
            buildMarket('splashdown', 'Splashdown: the booster must land intact in the ocean.'),
            buildMarket('booster-explosion', 'Booster explosion: any in-flight anomaly counts.'),
        ]);

        const result = formatPolymarketEvent(event);

        // The event-level description stays the generic parent one-liner.
        expect(result.description).toBe(event.description);

        // Each formatted market surfaces its OWN detailed description, not the event's.
        const splashdown = result.markets.find((m) => m.id === 'splashdown');
        const boosterExplosion = result.markets.find((m) => m.id === 'booster-explosion');

        expect(splashdown?.description).toBe('Splashdown: the booster must land intact in the ocean.');
        expect(boosterExplosion?.description).toBe('Booster explosion: any in-flight anomaly counts.');
        // The two sub-market descriptions must not collapse onto the event description.
        expect(splashdown?.description).not.toBe(event.description);
        expect(boosterExplosion?.description).not.toBe(event.description);
    });

    it('retains a market description even when it equals the event description (no special-casing)', () => {
        const shared = 'Shared description text.';
        const event = buildEvent([buildMarket('only-market', shared)], shared);

        const result = formatPolymarketEvent(event);
        expect(result.markets[0]?.description).toBe(shared);
        expect(result.description).toBe(shared);
    });
});

describe('formatPolymarketEvent — isSingleEvent', () => {
    it('is true for an event with exactly one market', () => {
        const result = formatPolymarketEvent(buildEvent([buildMarket('only-market', 'Only market.')]));
        expect(result.isSingleEvent).toBe(true);
    });

    it('is false for an event with several markets', () => {
        const result = formatPolymarketEvent(
            buildEvent([buildMarket('market-a', 'Market A.'), buildMarket('market-b', 'Market B.')]),
        );
        expect(result.isSingleEvent).toBe(false);
    });
});

describe('formatPolymarketEvent — long-period crypto series (FW-8147)', () => {
    it('gives monthly-series crypto events cryptoData with the daily variant and isLongPeriod', () => {
        const event = {
            ...buildEvent([buildMarket('btc-hit-150k', 'Bitcoin must touch $150k.')]),
            slug: 'what-price-will-bitcoin-hit-before-2027',
            series: [buildSeries('bitcoin-hit-price-monthly', 'monthly')],
        };

        const result = formatPolymarketEvent(event);

        // Daily = the longest chart variant available; the countdown is hidden via isLongPeriod.
        // No priceToBeat/finalPrice: multi-strike long-period events carry neither in eventMetadata.
        expect(result.cryptoData).toEqual({
            name: PredictionCrypto.Bitcoin,
            recurrence: PredictionRecurrence.Daily,
            isLongPeriod: true,
        });
        // The raw series recurrence passes through untouched ('monthly' is not a PredictionRecurrence).
        expect(result.series?.[0]?.originalRecurrence).toBe('monthly');
    });

    it('leaves short-series (daily) cryptoData without isLongPeriod (no regression)', () => {
        const event = {
            ...buildEvent([buildMarket('btc-daily', 'Bitcoin up or down.')]),
            slug: 'bitcoin-up-or-down-on-january-1-2026',
            series: [buildSeries('bitcoin-up-or-down', PredictionRecurrence.Daily)],
        };

        const result = formatPolymarketEvent(event);

        expect(result.cryptoData?.name).toBe(PredictionCrypto.Bitcoin);
        expect(result.cryptoData?.recurrence).toBe(PredictionRecurrence.Daily);
        expect(result.cryptoData?.isLongPeriod).toBeFalsy();
    });

    it('still omits cryptoData for monthly series that are not crypto events', () => {
        const event = {
            ...buildEvent([buildMarket('sp-hit-7000', 'The S&P must touch 7000.')]),
            slug: 'what-price-will-the-sp-hit-before-2027',
            series: [buildSeries('sp-hit-price-monthly', 'monthly')],
        };

        const result = formatPolymarketEvent(event);

        expect(result.cryptoData).toBeUndefined();
    });
});

describe('formatPolymarketEvent — outcome ids by protocol version', () => {
    it('uses clobTokenIds for a v1 market even when Gamma also sends positionIds', () => {
        const market = { ...buildMarket('v1-market', 'V1.'), version: 'v1', positionIds: ['reserved-0', 'reserved-1'] };
        const result = formatPolymarketEvent(buildEvent([market]));
        expect(result.markets[0]?.outcomes.map((outcome) => outcome.id)).toEqual(['yes', 'no']);
    });

    it('uses positionIds for a v2 market', () => {
        const market = { ...buildMarket('v2-market', 'V2.'), version: 'v2', positionIds: ['position-0', 'position-1'] };
        const result = formatPolymarketEvent(buildEvent([market]));
        expect(result.markets[0]?.outcomes.map((outcome) => outcome.id)).toEqual(['position-0', 'position-1']);
    });
});
