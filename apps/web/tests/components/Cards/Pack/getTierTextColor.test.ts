import { describe, expect, it } from 'vitest';

import { getTierTextColor } from '#/components/Cards/Pack/getTierTextColor.js';
import { TIER_COLORS } from '@dimensiondev/renaiss/constants';

describe('getTierTextColor', () => {
    it('uses the solid tier color', () => {
        expect(getTierTextColor('C')).toBe(TIER_COLORS.C.background);
        expect(getTierTextColor('Tier s')).toBe(TIER_COLORS.S.background);
    });

    it('falls back to the first stop of a gradient palette', () => {
        expect(getTierTextColor('legendary')).toBe('#EC4899');
    });
});
