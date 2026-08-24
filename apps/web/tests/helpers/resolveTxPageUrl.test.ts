import { describe, expect, test } from 'vitest';

import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';

describe('resolveTxPageUrl', () => {
    test('keeps regular transaction URLs unchanged', () => {
        expect(resolveTxPageUrl('0xhash', 1)).toBe('/tx/1/0xhash');
    });

    test.each([
        [{ is_intent: true }, false],
        [{ isIntent: true }, false],
        [{ intent_status: 5 }, false],
        [{ intentStatus: 0 }, false],
        [{}, true],
    ] as const)('preserves the Intent marker for every supported intent identity', (activity, knownIntent) => {
        expect(resolveTxPageUrl('order-uid', 56, activity, knownIntent)).toBe('/tx/56/order-uid?intent=true');
    });
});
