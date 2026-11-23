import { describe, expect, it } from 'vitest';

import { FireflyAssetsFilter, FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

describe('getFireflyProfileUrl', () => {
    it('uses the bare URL for Portfolio', () => {
        expect(getFireflyProfileUrl('123')).toBe('/profile/firefly/123');
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Portfolio)).toBe('/profile/firefly/123');
    });

    it('appends tabs without sub-tabs as is', () => {
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Takes)).toBe('/profile/firefly/123/takes');
    });

    it('uses the bare tab URL for the default sub-tab of Assets and Trades', () => {
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Assets)).toBe('/profile/firefly/123/assets');
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Assets, FireflyAssetsFilter.Crypto)).toBe(
            '/profile/firefly/123/assets',
        );
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Trades)).toBe('/profile/firefly/123/trades');
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Trades, FireflyTradesFilter.Tokens)).toBe(
            '/profile/firefly/123/trades',
        );
    });

    it('appends the given sub-tab', () => {
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Assets, FireflyAssetsFilter.Perps)).toBe(
            '/profile/firefly/123/assets/perps',
        );
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Trades, FireflyTradesFilter.Predictions)).toBe(
            '/profile/firefly/123/trades/predictions',
        );
    });
});
