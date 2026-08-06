import { describe, expect, it } from 'vitest';

import { isPerpsActivityLong } from '#/components/Perps/perpsDirectionPresentation.js';

describe('isPerpsActivityLong', () => {
    it('derives direction from dir for Open actions', () => {
        expect(isPerpsActivityLong({ dir: 'Open Long', side: 'long' })).toBe(true);
        expect(isPerpsActivityLong({ dir: 'Open Short', side: 'short' })).toBe(false);
    });

    it('derives direction from dir for Close actions, ignoring the flipped order side', () => {
        // Close Long is a sell, so side is "short" — but the position is long.
        expect(isPerpsActivityLong({ dir: 'Close Long', side: 'short' })).toBe(true);
        // Close Short is a buy, so side is "long" — but the position is short.
        expect(isPerpsActivityLong({ dir: 'Close Short', side: 'long' })).toBe(false);
    });

    it('falls back to the order side when dir is empty or unrecognised', () => {
        expect(isPerpsActivityLong({ dir: '', side: 'long' })).toBe(true);
        expect(isPerpsActivityLong({ dir: '', side: 'short' })).toBe(false);
        expect(isPerpsActivityLong({ dir: 'unknown', side: 'long' })).toBe(true);
        expect(isPerpsActivityLong({ dir: 'unknown', side: 'short' })).toBe(false);
    });
});
