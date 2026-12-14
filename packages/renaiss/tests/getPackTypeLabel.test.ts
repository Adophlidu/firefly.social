import { describe, expect, test } from 'vitest';

import { getPackTypeLabel } from '#/getPackTypeLabel.js';

describe('getPackTypeLabel', () => {
    test.each([
        ['v3-limited', 'limited'],
        ['v3', 'infinite'],
        ['v4', 'infinite'],
        [undefined, 'infinite'],
    ])('%s -> %s', (packType, expected) => {
        expect(getPackTypeLabel(packType)).toBe(expected);
    });
});
