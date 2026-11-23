import { describe, expect, it } from 'vitest';

import {
    isPerpsActivityLong,
    resolvePerpsActivityOrderDirection,
} from '#/components/Perps/perpsDirectionPresentation.js';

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

describe('resolvePerpsActivityOrderDirection', () => {
    const base = { side: 'long', pos_before: '0', net_sz: '0' };

    it('follows the position direction of an Open or Increased', () => {
        expect(resolvePerpsActivityOrderDirection({ ...base, action: 'Open', dir: 'Open Long' })).toBe('buy');
        expect(resolvePerpsActivityOrderDirection({ ...base, action: 'Increased', dir: 'Open Short' })).toBe('sell');
    });

    it('follows the resulting direction of a reversal', () => {
        expect(
            resolvePerpsActivityOrderDirection({
                action: 'Flip',
                dir: 'Long > Short',
                side: 'short',
                pos_before: '2',
                net_sz: '-5',
            }),
        ).toBe('sell');
        expect(
            resolvePerpsActivityOrderDirection({
                action: 'Flip',
                dir: 'Short > Long',
                side: 'long',
                pos_before: '-2',
                net_sz: '5',
            }),
        ).toBe('buy');
    });

    it('opens on the default side for a Close or Reduced', () => {
        expect(resolvePerpsActivityOrderDirection({ ...base, action: 'Close', dir: 'Close Short' })).toBe('buy');
        expect(resolvePerpsActivityOrderDirection({ ...base, action: 'Reduced', dir: 'Close Long' })).toBe('buy');
    });
});
