import { describe, expect, it } from 'vitest';

import { resolvePerpsAccountTab, resolvePerpsMarketPath } from '#/components/Perps/perpsAccountTab.js';

describe('perps account tab routing', () => {
    it.each(['positions', 'orders', 'history'] as const)('restores the %s tab', (tab) => {
        expect(resolvePerpsAccountTab(tab)).toBe(tab);
    });

    it.each([null, undefined, '', 'invalid'])('falls back to orders for %s', (tab) => {
        expect(resolvePerpsAccountTab(tab)).toBe('orders');
    });

    it('preserves the tab while encoding the next market', () => {
        expect(resolvePerpsMarketPath('xyz:SOFT BANK-USDC', 'positions')).toBe(
            '/perpetuals/xyz%3ASOFT%20BANK-USDC?accountTab=positions',
        );
    });

    it('updates the tab while preserving other search parameters', () => {
        const search = new URLSearchParams('accountTab=orders&ref=portfolio');

        expect(resolvePerpsMarketPath('BTC', 'history', search)).toBe(
            '/perpetuals/BTC?accountTab=history&ref=portfolio',
        );
    });
});
