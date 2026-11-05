import { describe, expect, it } from 'vitest';

import { getPerpsDirectionalAvailableMargin } from '#/components/Perps/perpsAvailableMargin.js';

describe('perps available margin', () => {
    it('selects the margin for the current order direction', () => {
        const availableToTrade = ['120.25', '80.5'] as const;

        expect(getPerpsDirectionalAvailableMargin(availableToTrade, 'buy')).toBe('120.25');
        expect(getPerpsDirectionalAvailableMargin(availableToTrade, 'sell')).toBe('80.5');
    });

    it('preserves the unavailable state while asset data is loading', () => {
        expect(getPerpsDirectionalAvailableMargin(undefined, 'buy')).toBeUndefined();
    });
});
