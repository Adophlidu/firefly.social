import { describe, expect, it } from 'vitest';

import { perpsAccountTabParser, resolvePerpsMarketPath } from '#/components/Perps/perpsAccountTab.js';

describe('perps account tab routing', () => {
    it.each(['positions', 'orders', 'history'] as const)('restores the %s tab', (tab) => {
        expect(perpsAccountTabParser.parseServerSide(tab)).toBe(tab);
    });

    it.each([null, undefined, '', 'invalid'])('falls back to positions for %s', (tab) => {
        expect(perpsAccountTabParser.parseServerSide(tab ?? undefined)).toBe('positions');
    });

    it('preserves the tab while encoding the next market', () => {
        expect(resolvePerpsMarketPath('xyz:SOFT BANK-USDC', 'positions')).toBe(
            '/perpetuals/xyz%3ASOFT%20BANK?accountTab=positions',
        );
    });

    it('updates the tab while preserving other search parameters', () => {
        const search = new URLSearchParams('accountTab=orders&ref=portfolio');

        expect(resolvePerpsMarketPath('BTC', 'history', search)).toBe(
            '/perpetuals/BTC?accountTab=history&ref=portfolio',
        );
    });
});
