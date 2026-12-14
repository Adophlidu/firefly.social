import { describe, expect, test } from 'vitest';

import { normalizeTier } from '#/normalizeTier.js';

describe('normalizeTier', () => {
    test.each([
        ['S', 'S'],
        ['s', 'S'],
        [' Tier S ', 'S'],
        ['tier-a', 'A'],
        ['legendary', 'LEGENDARY'],
        ['Legend', 'LEGENDARY'],
        ['TOP', 'TOP'],
        ['top prize', 'TOP'],
        [null, ''],
        [undefined, ''],
    ])('%s -> %s', (name, expected) => {
        expect(normalizeTier(name)).toBe(expected);
    });
});
