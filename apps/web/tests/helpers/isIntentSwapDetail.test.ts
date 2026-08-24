import { describe, expect, test } from 'vitest';

import { isIntentSwapDetail } from '#/helpers/isIntentSwapDetail.js';

describe('isIntentSwapDetail', () => {
    test.each([
        ['true', undefined],
        [undefined, 'true'],
    ])('accepts wallet and backend-style intent flags', (intent, isIntent) => {
        expect(isIntentSwapDetail(intent, isIntent)).toBe(true);
    });

    test('does not classify regular swap routes as intent details', () => {
        expect(isIntentSwapDetail(undefined, undefined)).toBe(false);
    });
});
