import { PredictionPlatform } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { getEventContextualWalletPath } from '#/helpers/prediction/eventContextualWalletPath.js';
import type { BetsEventDataForUI, BetsMarketDataForUI, BetsMarketOutcome } from '#/types/prediction.js';

function outcome(overrides: Partial<BetsMarketOutcome> = {}): BetsMarketOutcome {
    return { id: 'token-1', label: 'Yes', price: '0.5', ...overrides };
}

function market(overrides: Partial<BetsMarketDataForUI> = {}): BetsMarketDataForUI {
    return {
        id: 'mkt-1',
        conditionId: 'cond-1',
        questionId: 'q-1',
        title: 'Will X happen?',
        volume: '1000',
        isResolved: false,
        isClosed: false,
        createTime: 0,
        slug: 'will-x-happen',
        outcomes: [outcome(), outcome({ id: 'token-2', label: 'No', price: '0.5' })],
        ...overrides,
    };
}

function event(overrides: Partial<BetsEventDataForUI> = {}): BetsEventDataForUI {
    return {
        id: 'event-1',
        title: 'Event',
        endTime: 0,
        isSingleEvent: true,
        platform: PredictionPlatform.Polymarket,
        status: 'active',
        markets: [],
        volume: '1000',
        slug: 'event-slug',
        ...overrides,
    };
}

function parsePath(path: string) {
    const url = new URL(path, 'https://firefly.social');
    return {
        pathname: url.pathname,
        get: (key: string) => url.searchParams.get(key),
    };
}

describe('getEventContextualWalletPath', () => {
    it('single open market deep-links to its Buy/Yes order page', () => {
        const path = getEventContextualWalletPath(
            event({ markets: [market({ outcomes: [outcome({ price: '0.65' }), outcome({ price: '0.35' })] })] }),
        );
        const parsed = parsePath(path);
        expect(parsed.pathname).toBe('/bet/event/will-x-happen');
        expect(parsed.get('outcome')).toBe('0');
        expect(parsed.get('side')).toBe('buy');
        expect(parsed.get('eventSlug')).toBe('event-slug');
        expect(parsed.get('conditionId')).toBe('cond-1');
        expect(parsed.get('source')).toBe('firefly');
    });

    it('multi-market event picks the eligible market with the highest top-outcome price', () => {
        const path = getEventContextualWalletPath(
            event({
                isSingleEvent: false,
                markets: [
                    market({
                        id: 'mkt-low',
                        slug: 'market-low',
                        conditionId: 'cond-low',
                        outcomes: [outcome({ price: '0.4' }), outcome({ price: '0.6' })],
                    }),
                    market({
                        id: 'mkt-high',
                        slug: 'market-high',
                        conditionId: 'cond-high',
                        outcomes: [outcome({ price: '0.85' }), outcome({ price: '0.15' })],
                    }),
                ],
            }),
        );
        const parsed = parsePath(path);
        expect(parsed.pathname).toBe('/bet/event/market-high');
        expect(parsed.get('outcome')).toBe('0');
        expect(parsed.get('conditionId')).toBe('cond-high');
    });

    it('multi-outcome market pre-selects the highest-priced outcome (argmax), not outcome 0', () => {
        const path = getEventContextualWalletPath(
            event({
                markets: [
                    market({
                        outcomes: [
                            outcome({ id: 'a', label: 'Alice', price: '0.1' }),
                            outcome({ id: 'b', label: 'Bob', price: '0.6' }),
                            outcome({ id: 'c', label: 'Carol', price: '0.3' }),
                        ],
                    }),
                ],
            }),
        );
        expect(parsePath(path).get('outcome')).toBe('1');
    });

    it('excludes a binary market decided for No (top price counts the No side)', () => {
        const path = getEventContextualWalletPath(
            event({
                markets: [
                    // Yes 0.4% / No 99.6% — effectively decided, must not deep-link Buy/Yes.
                    market({ outcomes: [outcome({ price: '0.004' }), outcome({ price: '0.996' })] }),
                ],
            }),
        );
        expect(path).toBe('/bet');
    });

    it('ranks binary markets by their true top price while still selecting Buy/Yes', () => {
        const path = getEventContextualWalletPath(
            event({
                isSingleEvent: false,
                markets: [
                    // Top price 0.6 (the No side) beats market-b's 0.55 Yes.
                    market({
                        id: 'mkt-no-heavy',
                        slug: 'market-no-heavy',
                        outcomes: [outcome({ price: '0.4' }), outcome({ price: '0.6' })],
                    }),
                    market({
                        id: 'mkt-yes-heavy',
                        slug: 'market-yes-heavy',
                        outcomes: [outcome({ price: '0.55' }), outcome({ price: '0.45' })],
                    }),
                ],
            }),
        );
        const parsed = parsePath(path);
        expect(parsed.pathname).toBe('/bet/event/market-no-heavy');
        expect(parsed.get('outcome')).toBe('0');
    });

    it.each([
        ['resolved', market({ isResolved: true })],
        ['closed', market({ isClosed: true })],
        [
            'effectively decided (top outcome >= 99.5%)',
            market({ outcomes: [outcome({ price: '0.995' }), outcome({ price: '0.005' })] }),
        ],
        ['missing slug', market({ slug: undefined })],
        ['inactive', market({ active: false })],
    ])('excludes a %s market and falls back to /bet when nothing remains', (_name, ineligible) => {
        expect(getEventContextualWalletPath(event({ markets: [ineligible as BetsMarketDataForUI] }))).toBe('/bet');
    });

    it('prefers a still-eligible market over an excluded one', () => {
        const path = getEventContextualWalletPath(
            event({
                markets: [
                    market({ id: 'mkt-decided', slug: 'market-decided', isResolved: true }),
                    market({
                        id: 'mkt-open',
                        slug: 'market-open',
                        outcomes: [outcome({ price: '0.4' }), outcome({ price: '0.6' })],
                    }),
                ],
            }),
        );
        expect(parsePath(path).pathname).toBe('/bet/event/market-open');
    });

    it('closed, archived or ended events open the Prediction Profile', () => {
        const markets = [market()];
        expect(getEventContextualWalletPath(event({ closed: true, markets }))).toBe('/bet');
        expect(getEventContextualWalletPath(event({ archived: true, markets }))).toBe('/bet');
        // status 'ended' (Gamma event-level active=false) can lag behind per-market flags.
        expect(getEventContextualWalletPath(event({ status: 'ended', markets }))).toBe('/bet');
    });

    it('merged 3-way sport moneyline deep-links into the selected outcome own market (outcome 0)', () => {
        // Web merges home/away/draw legs into one 3-outcome market keeping the home slug; each
        // outcome carries its own binary market slug (see formatEvents.ts / SportBuyButtons).
        const path = getEventContextualWalletPath(
            event({
                markets: [
                    market({
                        slug: 'match-home',
                        outcomes: [
                            outcome({ id: 'home', label: 'HOME', price: '0.2', slug: 'match-home' }),
                            outcome({ id: 'away', label: 'AWAY', price: '0.55', slug: 'match-away' }),
                            outcome({ id: 'draw', label: 'Draw', price: '0.25', slug: 'match-draw' }),
                        ],
                    }),
                ],
            }),
        );
        const parsed = parsePath(path);
        expect(parsed.pathname).toBe('/bet/event/match-away');
        expect(parsed.get('outcome')).toBe('0');
    });

    it('uses the event id when the event has no slug', () => {
        const path = getEventContextualWalletPath(event({ slug: undefined, markets: [market()] }));
        expect(parsePath(path).get('eventSlug')).toBe('event-1');
    });
});
