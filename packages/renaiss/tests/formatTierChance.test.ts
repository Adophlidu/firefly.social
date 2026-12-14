import { describe, expect, test } from 'vitest';

import { formatTierChance } from '#/formatTierChance.js';

describe('formatTierChance', () => {
    test.each([
        ['UNDER-1-PERCENT', '<1%'],
        [13, '13%'],
        [0, '0%'],
        ['81', '81%'],
        [null, '--'],
        [undefined, '--'],
        ['abc', '--'],
    ] as const)('%s -> %s', (chance, expected) => {
        expect(formatTierChance(chance)).toBe(expected);
    });
});
