import { describe, expect, test } from 'vitest';

import { buildSeededAvatarFallback } from '#/fallbackImages.js';

describe('buildSeededAvatarFallback', () => {
    test('is stable for one address, whatever its casing', () => {
        expect(buildSeededAvatarFallback('0xABCD')).toBe(buildSeededAvatarFallback('0xabcd'));
    });

    test('differs between addresses', () => {
        expect(buildSeededAvatarFallback('0xabcd')).not.toBe(buildSeededAvatarFallback('0xabce'));
    });
});
