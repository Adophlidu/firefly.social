import { describe, expect, it } from 'vitest';

import { parseOpinionEvent, parsePolymarketEvent, parsePredictionEventPayload } from '#/predictionEventData.js';

const SITE = 'https://firefly.social';

describe('parsePredictionEventPayload', () => {
    it('accepts polymarket and opinion targets', () => {
        expect(parsePredictionEventPayload({ platform: 'polymarket', id: 'will-it-rain-in-nyc-today' })).toEqual({
            platform: 'polymarket',
            id: 'will-it-rain-in-nyc-today',
            multi: false,
        });
        expect(parsePredictionEventPayload({ platform: 'opinion', id: '12345', multi: true })).toEqual({
            platform: 'opinion',
            id: '12345',
            multi: true,
        });
    });

    it('rejects a bad platform, id, or multi', () => {
        expect(parsePredictionEventPayload({ platform: 'kalshi', id: 'x' })).toBeNull();
        expect(parsePredictionEventPayload({ platform: 'polymarket' })).toBeNull();
        expect(parsePredictionEventPayload({ platform: 'polymarket', id: 'has spaces' })).toBeNull();
        expect(parsePredictionEventPayload({ platform: 'polymarket', id: 'ok', multi: 'yes' })).toBeNull();
    });
});

describe('parsePolymarketEvent', () => {
    it('maps a binary event (one market, two outcomes)', () => {
        const raw = {
            data: {
                title: 'Will it rain in NYC today?',
                icon: 'https://img/rain.png',
                endDate: '2026-01-05T00:00:00Z',
                volume: '1250000',
                closed: false,
                markets: [
                    {
                        question: 'Will it rain in NYC today?',
                        outcomes: '["Yes","No"]',
                        outcomePrices: '["0.62","0.38"]',
                    },
                ],
            },
        };
        expect(parsePolymarketEvent(raw, 'will-it-rain-in-nyc-today', false, SITE)).toEqual({
            platform: 'polymarket',
            title: 'Will it rain in NYC today?',
            image: 'https://img/rain.png',
            endDate: Date.parse('2026-01-05T00:00:00Z'),
            volumeUsd: 1250000,
            closed: false,
            outcomes: [
                { label: 'Yes', percent: 62 },
                { label: 'No', percent: 38 },
            ],
            href: 'https://firefly.social/polymarket/event/will-it-rain-in-nyc-today',
        });
    });

    it('maps a candidate field (many markets) and sorts + caps outcomes', () => {
        const raw = {
            data: {
                title: 'Who will win the election?',
                image: 'https://img/vote.png',
                endDate: '2026-11-03T00:00:00Z',
                volume: '9000000',
                closed: false,
                markets: [
                    { groupItemTitle: 'Alice', outcomePrices: '["0.30","0.70"]' },
                    { groupItemTitle: 'Bob', outcomePrices: '["0.55","0.45"]' },
                    { groupItemTitle: 'Carol', outcomePrices: '["0.10","0.90"]' },
                    { groupItemTitle: 'Dave', outcomePrices: '["0.04","0.96"]' },
                    { groupItemTitle: 'Erin', outcomePrices: '["0.01","0.99"]' },
                ],
            },
        };
        const card = parsePolymarketEvent(raw, 'who-will-win', true, SITE)!;
        expect(card.outcomes).toEqual([
            { label: 'Bob', percent: 55 },
            { label: 'Alice', percent: 30 },
            { label: 'Carol', percent: 10 },
            { label: 'Dave', percent: 4 },
        ]);
        expect(card.href).toBe('https://firefly.social/polymarket/event/who-will-win?type=multi');
    });

    it('drops inactive placeholder sub-markets from a candidate field', () => {
        const raw = {
            data: {
                title: 'Republican Presidential Nominee 2028',
                markets: [
                    { groupItemTitle: 'J.D. Vance', active: true, outcomePrices: '["0.3235","0.6765"]' },
                    { groupItemTitle: 'Marco Rubio', active: true, outcomePrices: '["0.1795","0.8205"]' },
                    // No bid, 0.98 ask: the 0.49 midpoint is not a real probability.
                    { groupItemTitle: 'Robert F. Kennedy Jr.', active: false, outcomePrices: '["0.49","0.51"]' },
                    { groupItemTitle: 'Robert F. Kennedy Jr.', active: true, outcomePrices: '["0.0045","0.9955"]' },
                ],
            },
        };
        expect(parsePolymarketEvent(raw, 'republican-presidential-nominee-2028', true, SITE)?.outcomes).toEqual([
            { label: 'J.D. Vance', percent: 32.4 },
            { label: 'Marco Rubio', percent: 18 },
            { label: 'Robert F. Kennedy Jr.', percent: 0.5 },
        ]);
    });

    it('drops settled sub-markets while others still trade', () => {
        const raw = {
            data: {
                title: 'What price will Bitcoin hit in 2026?',
                markets: [
                    { groupItemTitle: '↑ 85,000', active: true, closed: true, outcomePrices: '["1","0"]' },
                    { groupItemTitle: '↑ 80,000', active: true, closed: true, outcomePrices: '["1","0"]' },
                    { groupItemTitle: '↓ 60,000', active: true, closed: false, outcomePrices: '["0.595","0.405"]' },
                    { groupItemTitle: '↓ 55,000', active: true, closed: false, outcomePrices: '["0.285","0.715"]' },
                ],
            },
        };
        expect(parsePolymarketEvent(raw, 'what-price-will-bitcoin-hit-before-2027', true, SITE)?.outcomes).toEqual([
            { label: '↓ 60,000', percent: 59.5 },
            { label: '↓ 55,000', percent: 28.5 },
        ]);
    });

    it('keeps the settled sub-markets of an event that has fully resolved', () => {
        const raw = {
            data: {
                title: 'Who won?',
                closed: true,
                markets: [
                    { groupItemTitle: 'A', active: true, closed: true, outcomePrices: '["1","0"]' },
                    { groupItemTitle: 'B', active: true, closed: true, outcomePrices: '["0","1"]' },
                ],
            },
        };
        expect(parsePolymarketEvent(raw, 'who-won', true, SITE)?.outcomes).toEqual([
            { label: 'A', percent: 100 },
            { label: 'B', percent: 0 },
        ]);
    });

    it('returns null for an error body or a missing title', () => {
        expect(parsePolymarketEvent({ error: 'not found' }, 'x', false, SITE)).toBeNull();
        expect(parsePolymarketEvent({ data: { markets: [] } }, 'x', false, SITE)).toBeNull();
    });
});

describe('parseOpinionEvent', () => {
    it('maps a binary market from the nested result.data envelope', () => {
        const raw = {
            errno: 0,
            result: {
                data: {
                    title: 'Will BTC close above $100k this year?',
                    thumbnailUrl: 'https://img/btc.png',
                    cutoffTime: 1767225600,
                    volume: '48000',
                    status: 2,
                    yesLabel: 'Yes',
                    yesMarketPrice: '0.71',
                    noLabel: 'No',
                    noMarketPrice: '0.29',
                },
            },
        };
        expect(parseOpinionEvent(raw, '9931', false, SITE)).toEqual({
            platform: 'opinion',
            title: 'Will BTC close above $100k this year?',
            image: 'https://img/btc.png',
            endDate: 1767225600 * 1000,
            volumeUsd: 48000,
            closed: false,
            outcomes: [
                { label: 'Yes', percent: 71 },
                { label: 'No', percent: 29 },
            ],
            href: 'https://firefly.social/opinion/event/9931',
        });
    });

    it('maps a multi market from childList and marks status 4 as closed', () => {
        const raw = {
            result: {
                data: {
                    title: 'Award winner?',
                    thumbnailUrl: 'https://img/award.png',
                    cutoffTime: 1780000000,
                    volume: '5000',
                    status: 4,
                    childList: [
                        { titleShort: 'Film A', yesMarketPrice: '0.20' },
                        { titleShort: 'Film B', yesMarketPrice: '0.65' },
                        { title: 'Film C', yesMarketPrice: '0.15' },
                    ],
                },
            },
        };
        const card = parseOpinionEvent(raw, '77', true, SITE)!;
        expect(card.closed).toBe(true);
        expect(card.outcomes).toEqual([
            { label: 'Film B', percent: 65 },
            { label: 'Film A', percent: 20 },
            { label: 'Film C', percent: 15 },
        ]);
        expect(card.href).toBe('https://firefly.social/opinion/event/77?type=multi');
    });
});
