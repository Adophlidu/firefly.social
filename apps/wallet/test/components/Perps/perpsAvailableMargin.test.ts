import { describe, expect, it } from 'vitest';

import {
    getPerpsAvailableMarginDisplayValue,
    getPerpsDirectionalAvailableMargin,
} from '#/components/Perps/perpsAvailableMargin.js';

describe('perps available margin', () => {
    it('uses the smaller directional margin for the account-level display', () => {
        expect(getPerpsAvailableMarginDisplayValue(['120.25', '80.5'])).toBe('80.5');
        expect(getPerpsAvailableMarginDisplayValue(['75', '110'])).toBe('75');
    });

    it('selects the margin for the current order direction', () => {
        const availableToTrade = ['120.25', '80.5'] as const;

        expect(getPerpsDirectionalAvailableMargin(availableToTrade, 'buy')).toBe('120.25');
        expect(getPerpsDirectionalAvailableMargin(availableToTrade, 'sell')).toBe('80.5');
    });

    it('preserves the unavailable state while asset data is loading', () => {
        expect(getPerpsAvailableMarginDisplayValue(undefined)).toBeUndefined();
        expect(getPerpsDirectionalAvailableMargin(undefined, 'buy')).toBeUndefined();
    });
});
