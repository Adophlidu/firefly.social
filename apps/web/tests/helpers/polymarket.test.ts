import { describe, expect, it } from 'vitest';

import { formatBuyButtonAsk, formatHolderShares } from '#/helpers/polymarket.js';

describe('formatBuyButtonAsk', () => {
    it('formats a genuine ask (0 < ask < 1) as cents', () => {
        expect(formatBuyButtonAsk(0.99)).toBe('99¢');
        expect(formatBuyButtonAsk(0.505)).toBe('50.5¢');
        expect(formatBuyButtonAsk(0.5)).toBe('50¢');
        expect(formatBuyButtonAsk(0.01)).toBe('1¢');
    });

    it('shows "--" when there is no real ask — 1 (100¢) or 0', () => {
        // A token whose only ask sits at $1, or an empty order book, has no liquidity to
        // buy against; the official site renders "--" rather than 100¢/0¢.
        expect(formatBuyButtonAsk(1)).toBe('--');
        expect(formatBuyButtonAsk(0)).toBe('--');
    });

    it('shows "--" for out-of-range or invalid asks', () => {
        expect(formatBuyButtonAsk(1.2)).toBe('--');
        expect(formatBuyButtonAsk(-0.1)).toBe('--');
        expect(formatBuyButtonAsk(Number.NaN)).toBe('--');
    });
});

describe('formatHolderShares', () => {
    it('shows a dust balance as <0.1 instead of rounding it to 0', () => {
        expect(formatHolderShares(0.039215)).toBe('<0.1');
        expect(formatHolderShares(0.099)).toBe('<0.1');
    });

    it('formats other balances to one decimal', () => {
        expect(formatHolderShares(0)).toBe('0');
        expect(formatHolderShares(0.1)).toBe('0.1');
        expect(formatHolderShares(12.34)).toBe('12.3');
        expect(formatHolderShares(1500)).toBe('1500');
    });
});
