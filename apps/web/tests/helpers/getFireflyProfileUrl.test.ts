import { describe, expect, it } from 'vitest';

import { FireflyProfileTab } from '#/constants/fireflyProfile.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

describe('getFireflyProfileUrl', () => {
    it('uses the bare URL for Portfolio', () => {
        expect(getFireflyProfileUrl('123')).toBe('/profile/firefly/123');
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Portfolio)).toBe('/profile/firefly/123');
    });

    it('appends the other tabs', () => {
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Assets)).toBe('/profile/firefly/123/assets');
        expect(getFireflyProfileUrl('123', FireflyProfileTab.Trades)).toBe('/profile/firefly/123/trades');
    });
});
