import { describe, expect, test } from 'vitest';

import { isTakeCompose } from '#/helpers/isTakeCompose.js';

describe('isTakeCompose', () => {
    test('a post published through the Firefly Lens account is a Take', () => {
        expect(isTakeCompose({ useFireflyLensAccount: true })).toBe(true);
    });

    test('an ordinary post, or no post yet, is not a Take', () => {
        expect(isTakeCompose({ useFireflyLensAccount: false })).toBe(false);
        expect(isTakeCompose({})).toBe(false);
        expect(isTakeCompose(undefined)).toBe(false);
    });
});
