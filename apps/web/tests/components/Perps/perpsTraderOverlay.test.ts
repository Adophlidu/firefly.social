import { describe, expect, it } from 'vitest';

import {
    perpsTraderParser,
    toPerpsTradeMarkers,
    toPerpsTraderOverlayPath,
} from '#/components/Perps/perpsTraderOverlay.js';

const ADDRESS = '0x5B5d51203a0F9079f8AEB098A6523A13F298C060';

describe('perpsTraderParser', () => {
    it('accepts an EVM address and keeps it in lower case', () => {
        expect(perpsTraderParser.parse(ADDRESS)).toBe(ADDRESS.toLowerCase());
        expect(perpsTraderParser.parse(ADDRESS.toLowerCase())).toBe(ADDRESS.toLowerCase());
    });

    it('ignores anything else', () => {
        expect(perpsTraderParser.parse('')).toBeNull();
        expect(perpsTraderParser.parse('vitalik.eth')).toBeNull();
        expect(perpsTraderParser.parse('0x1234')).toBeNull();
        expect(perpsTraderParser.parse(ADDRESS.slice(2))).toBeNull();
    });
});

describe('toPerpsTraderOverlayPath', () => {
    it('links to the market with the trader on the chart', () => {
        expect(toPerpsTraderOverlayPath('BTC-USDC', ADDRESS)).toBe(`/perpetuals/BTC?trader=${ADDRESS.toLowerCase()}`);
        expect(toPerpsTraderOverlayPath('xyz:TSLA', ADDRESS)).toBe(
            `/perpetuals/xyz%3ATSLA?trader=${ADDRESS.toLowerCase()}`,
        );
    });
});

describe('toPerpsTradeMarkers', () => {
    const fill = (overrides: Partial<{ coin: string; px: string; side: string; time: number; dir: string }>) => ({
        coin: 'BTC',
        px: '65000',
        side: 'B',
        time: 1_700_000_000_000,
        dir: 'Open Long',
        ...overrides,
    });

    it('maps the fills of the coin to buy and sell markers', () => {
        const markers = toPerpsTradeMarkers(
            [fill({}), fill({ side: 'A', px: '66000.5', time: 1_700_000_060_000, dir: 'Close Long' })],
            'BTC',
            (item) => item.dir,
        );
        expect(markers).toEqual([
            { time: 1_700_000_000_000, price: 65000, side: 'buy', label: 'Open Long' },
            { time: 1_700_000_060_000, price: 66000.5, side: 'sell', label: 'Close Long' },
        ]);
    });

    it('drops other coins, unknown sides and prices that are not finite', () => {
        const markers = toPerpsTradeMarkers(
            [fill({ coin: 'ETH' }), fill({ side: 'X' }), fill({ px: 'NaN' }), fill({ px: 'abc' }), fill({})],
            'BTC',
            () => 'label',
        );
        expect(markers).toHaveLength(1);
    });

    it('returns nothing before the fills load', () => {
        expect(toPerpsTradeMarkers(undefined, 'BTC', () => 'label')).toEqual([]);
    });
});
