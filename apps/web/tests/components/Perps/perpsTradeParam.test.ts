import { describe, expect, it } from 'vitest';

import { perpsTradeParser, toPerpsTradePath } from '#/components/Perps/perpsTradeParam.js';

describe('toPerpsTradePath', () => {
    it('links to the market with the side to open', () => {
        expect(toPerpsTradePath('BTC-USDC', 'long')).toBe('/perpetuals/BTC?trade=long');
        expect(toPerpsTradePath('xyz:TSLA', 'short')).toBe('/perpetuals/xyz%3ATSLA?trade=short');
    });
});

describe('perpsTradeParser', () => {
    it('accepts the two sides and nothing else', () => {
        expect(perpsTradeParser.parse('long')).toBe('long');
        expect(perpsTradeParser.parse('short')).toBe('short');
        expect(perpsTradeParser.parse('buy')).toBeNull();
        expect(perpsTradeParser.parse('')).toBeNull();
    });
});
