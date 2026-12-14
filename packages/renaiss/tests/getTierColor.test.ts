import { describe, expect, test } from 'vitest';

import { DEFAULT_TIER_COLOR, TIER_COLORS } from '#/constants.js';
import { getTierColor } from '#/getTierColor.js';

describe('getTierColor', () => {
    test('matches tier names case-insensitively', () => {
        expect(getTierColor('s')).toBe(TIER_COLORS.S);
        expect(getTierColor('Tier S')).toBe(TIER_COLORS.S);
        expect(getTierColor('legendary')).toBe(TIER_COLORS.LEGENDARY);
    });

    test('Tier S is the Figma orange chip', () => {
        expect(getTierColor('S')).toEqual({ background: '#F5A524', foreground: '#FFFFFF' });
    });

    test('Legendary is a gradient', () => {
        expect(getTierColor('LEGENDARY').background).toContain('linear-gradient');
    });

    test.each(['unknown', null, undefined])('falls back to gray for %s', (name) => {
        expect(getTierColor(name)).toBe(DEFAULT_TIER_COLOR);
    });
});
