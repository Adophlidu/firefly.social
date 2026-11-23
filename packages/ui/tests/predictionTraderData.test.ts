import { describe, expect, it } from 'vitest';

import { parseOpinionTrader, parsePolymarketTrader, parsePredictionTraderPayload } from '#/predictionTraderData.js';

const SITE = 'https://firefly.social';
const ADDR = '0x1234abcd1234abcd1234abcd1234abcd1234abcd';

describe('parsePredictionTraderPayload', () => {
    it('accepts a polymarket / opinion address', () => {
        expect(parsePredictionTraderPayload({ platform: 'polymarket', address: ADDR })).toEqual({
            platform: 'polymarket',
            address: ADDR,
        });
        expect(parsePredictionTraderPayload({ platform: 'opinion', address: ADDR })).toEqual({
            platform: 'opinion',
            address: ADDR,
        });
    });

    it('rejects a bad platform or address', () => {
        expect(parsePredictionTraderPayload({ platform: 'kalshi', address: ADDR })).toBeNull();
        expect(parsePredictionTraderPayload({ platform: 'polymarket' })).toBeNull();
        expect(parsePredictionTraderPayload({ platform: 'polymarket', address: '0xnope' })).toBeNull();
    });
});

describe('parsePolymarketTrader', () => {
    it('falls back to the short address for the `<wallet>-<timestamp>` placeholder name', () => {
        const raw = {
            data: { platform_name: `${ADDR.toUpperCase().replace('0X', '0x')}-1759935795465`, wallet: ADDR },
        };
        expect(parsePolymarketTrader(raw, ADDR, SITE)?.name).toBe('0x1234…abcd');
    });

    it('maps profile/info onto the compact card shape', () => {
        const raw = {
            data: {
                platform_name: 'degen.eth',
                platform_avatar: 'https://img/degen.png',
                wallet: ADDR,
                proxy: '0x0000000000000000000000000000000000000001',
                pnl: 48250.5,
                pnl_rate: 0.183,
                win_rate: 0.642,
                position_traded: 128,
            },
        };
        expect(parsePolymarketTrader(raw, ADDR, SITE)).toEqual({
            platform: 'polymarket',
            name: 'degen.eth',
            avatar: 'https://img/degen.png',
            address: '0x1234…abcd',
            pnlUsd: 48250.5,
            pnlRate: 0.183,
            winRatePercent: 64.2,
            positionsTraded: 128,
            href: `https://firefly.social/polymarket/profile/${ADDR}`,
        });
    });

    it('falls back to a short wallet when there is no name', () => {
        const card = parsePolymarketTrader({ data: { wallet: ADDR, pnl: -10 } }, ADDR, SITE)!;
        expect(card.name).toBe('0x1234…abcd');
        expect(card.pnlUsd).toBe(-10);
        expect(card.winRatePercent).toBeUndefined();
    });

    it('returns null for a non-object body', () => {
        expect(parsePolymarketTrader({ data: null }, ADDR, SITE)).toBeNull();
    });
});

describe('parseOpinionTrader', () => {
    it('maps the first bets/portfolio result onto the compact card shape', () => {
        const raw = {
            data: {
                result: [
                    {
                        platform_name: 'Opinion Whale',
                        platform_avatar: 'https://img/whale.png',
                        wallet: ADDR,
                        pnl: 1200,
                        volume: 2_100_000,
                    },
                ],
            },
        };
        expect(parseOpinionTrader(raw, ADDR, SITE)).toEqual({
            platform: 'opinion',
            name: 'Opinion Whale',
            avatar: 'https://img/whale.png',
            address: '0x1234…abcd',
            pnlUsd: 1200,
            volumeUsd: 2_100_000,
            href: `https://firefly.social/opinion/profile/${ADDR}`,
        });
    });

    it('returns null when the result list is empty', () => {
        expect(parseOpinionTrader({ data: { result: [] } }, ADDR, SITE)).toBeNull();
    });
});
