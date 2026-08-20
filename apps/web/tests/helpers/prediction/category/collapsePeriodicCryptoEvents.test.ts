import { describe, expect, it } from 'vitest';

import { collapsePeriodicCryptoEvents } from '#/helpers/prediction/category/collapsePeriodicCryptoEvents.js';
import type { PolymarketEventListData, PolymarketSeriesData, PolymarketTagData } from '#/providers/types/Firefly.js';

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

function tag(slug: string, label: string): PolymarketTagData {
    return { id: slug, slug, label, forceShow: false, createdAt: '', updatedAt: '', requiresTranslation: false };
}

const MINUTE = 60_000;

/** A 15m Up/Down window for the given coin, `offsetMinutes` from now (negative = past). */
function upDownWindow(
    id: string,
    coinSlug: string,
    offsetMinutes: number,
    period = '15m',
    durationMinutes = 15,
): PolymarketEventListData {
    const start = Date.now() + offsetMinutes * MINUTE;
    return baseEvent({
        id,
        slug: `${coinSlug}-up-or-down-${period}-${Math.floor(start / 1000)}`,
        startDate: new Date(start).toISOString(),
        endDate: new Date(start + durationMinutes * MINUTE).toISOString(),
    });
}

describe('collapsePeriodicCryptoEvents', () => {
    it('collapses multiple windows of one coin × period into a single card, keeping the current window', () => {
        const events = [
            upDownWindow('btc-upcoming', 'bitcoin', 15), // starts in 15min
            upDownWindow('btc-current', 'bitcoin', -5), // started 5min ago, ends in 10min
            upDownWindow('btc-later', 'bitcoin', 45), // starts in 45min
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-current']);
    });

    it('keeps the window ending soonest even when startDate is the event creation time (gamma quirk)', () => {
        // Live-data shape: the event-level `startDate` is ~a day before the actual window (it is
        // the creation time), so every live window looks "already started". The window that ends
        // soonest is the current one and must win.
        const events = [
            upDownWindow('btc-future', 'bitcoin', -30, '15m', 60 * 24), // ends in 24h
            upDownWindow('btc-current', 'bitcoin', -5), // ends in 10min
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-current']);
    });

    it('falls back to the earliest-ending live window when nothing is current yet', () => {
        const events = [upDownWindow('btc-later', 'bitcoin', 45), upDownWindow('btc-sooner', 'bitcoin', 15)];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-sooner']);
    });

    it('keeps the first-seen window when no endDate is live/parsable (zombies or undated)', () => {
        const events = [
            baseEvent({ id: 'btc-nodate', slug: 'bitcoin-up-or-down-15m-1716123456' }),
            baseEvent({ id: 'btc-baddate', slug: 'bitcoin-up-or-down-15m-1716123457', startDate: 'nope', endDate: '' }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-nodate']);
    });

    it('groups by coin × period — mixed periods of one coin stay separate cards', () => {
        const events = [
            upDownWindow('btc-15m', 'bitcoin', -5, '15m'),
            upDownWindow('btc-5m', 'bitcoin', -2, '5m'),
            upDownWindow('eth-15m', 'ethereum', -5),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id).sort()).toEqual(['btc-15m', 'btc-5m', 'eth-15m']);
    });

    it('keeps separate cards per period family (15m vs hourly vs daily)', () => {
        const now = Date.now();
        const events = [
            upDownWindow('btc-15m', 'bitcoin', -5),
            baseEvent({
                id: 'btc-hourly',
                slug: 'bitcoin-up-or-down-jul-15-2024-1pm-et',
                startDate: new Date(now - 30 * MINUTE).toISOString(),
                endDate: new Date(now + 30 * MINUTE).toISOString(),
            }),
            baseEvent({
                id: 'btc-daily',
                slug: 'bitcoin-up-or-down-on-jul-15-2024',
                startDate: new Date(now - 5 * 60 * MINUTE).toISOString(),
                endDate: new Date(now + 5 * 60 * MINUTE).toISOString(),
            }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-15m', 'btc-hourly', 'btc-daily']);
    });

    it('passes non-Up/Down events through untouched (hit-price, multistrike, non-crypto)', () => {
        const events = [
            baseEvent({ id: 'hit', slug: 'what-price-will-bitcoin-hit-on-july-14' }),
            baseEvent({ id: 'multistrike', slug: 'bitcoin-multistrike-4h-jul-15' }),
            baseEvent({ id: 'election', slug: 'who-wins-the-election' }),
            upDownWindow('btc-current', 'bitcoin', -5),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['hit', 'multistrike', 'election', 'btc-current']);
    });

    it('preserves input order — a collapsed group sits at its first occurrence position', () => {
        const events = [
            baseEvent({ id: 'first', slug: 'some-election' }),
            upDownWindow('btc-upcoming', 'bitcoin', 15),
            baseEvent({ id: 'middle', slug: 'another-election' }),
            upDownWindow('btc-current', 'bitcoin', -5),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['first', 'btc-current', 'middle']);
    });

    it('collapses long-tail coins via their resolved label', () => {
        // Avalanche isn't one of the 7 known coins; its coin key comes from the crypto tag label.
        const events = [
            baseEvent({
                id: 'ava-1',
                slug: 'avalanche-up-or-down-15m-1716123456',
                tags: [tag('crypto', 'Crypto'), tag('avalanche', 'Avalanche')],
            }),
            baseEvent({
                id: 'ava-2',
                slug: 'avalanche-up-or-down-15m-1716129999',
                tags: [tag('crypto', 'Crypto'), tag('avalanche', 'Avalanche')],
            }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result).toHaveLength(1);
    });

    it('collapses an unrecognized Up/Down slug via its series recurrence', () => {
        // New/unknown period slug shapes must still collapse when the series carries the recurrence.
        const events = [
            baseEvent({
                id: 'btc-x1',
                slug: 'bitcoin-up-or-down-special',
                series: [{ recurrence: '15m' } as PolymarketSeriesData],
            }),
            baseEvent({
                id: 'btc-x2',
                slug: 'bitcoin-up-or-down-special-2',
                series: [{ recurrence: '15m' } as PolymarketSeriesData],
            }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-x1']);
    });

    it('does not group Up/Down events with different coins sharing a period', () => {
        const events = [upDownWindow('btc-current', 'bitcoin', -5), upDownWindow('eth-current', 'ethereum', -5)];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-current', 'eth-current']);
    });

    it('keeps the first-seen window on an endDate tie (deterministic pick)', () => {
        // Identical explicit dates — same-millisecond Date.now() calls could silently differ.
        const window = (id: string) =>
            baseEvent({
                id,
                slug: `${id}-up-or-down-15m-1716123456`,
                startDate: '2026-08-19T02:20:00Z',
                endDate: '2026-08-19T02:25:00Z',
            });

        const result = collapsePeriodicCryptoEvents([window('btc-a'), window('btc-b')]);
        expect(result.map((event) => event.id)).toEqual(['btc-a']);
    });

    it('passes through an Up/Down event whose series recurrence is not a PredictionRecurrence (weekly)', () => {
        // `weekly`/`monthly` etc. are not in the PredictionRecurrence enum — isPredictionRecurrence
        // rejects them, so a weekly "up or down"-shaped slug must not collapse (period unknown).
        const events = [
            baseEvent({
                id: 'w1',
                slug: 'bitcoin-up-or-down-weekly',
                series: [{ recurrence: 'weekly' } as PolymarketSeriesData],
            }),
            baseEvent({
                id: 'w2',
                slug: 'bitcoin-up-or-down-weekly-2',
                series: [{ recurrence: 'weekly' } as PolymarketSeriesData],
            }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['w1', 'w2']);
    });

    it('does not split one coin into two groups when the coin resolves via enum vs capitalized tag label', () => {
        // One window matches the `bitcoin` slug patterns (enum key), the other resolves Bitcoin only
        // from its tag label (slug avoids every bitcoin/btc pattern) — the key is lowercased so both
        // land in the same group.
        const events = [
            upDownWindow('btc-slug', 'bitcoin', -5),
            baseEvent({
                id: 'btc-label',
                slug: 'oracle-xbt-up-or-down-15m-1716123456',
                tags: [tag('crypto', 'Crypto'), tag('bitcoin', 'Bitcoin')],
            }),
        ];

        const result = collapsePeriodicCryptoEvents(events);
        expect(result.map((event) => event.id)).toEqual(['btc-slug']);
    });
});
