import { describe, expect, test } from 'vitest';

import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { isTakeCompose } from '#/helpers/isTakeCompose.js';

describe('isTakeCompose', () => {
    test('a Take compose is a Take', () => {
        expect(isTakeCompose({ composeKind: 'take' })).toBe(true);
    });

    test('a Take reply is not a Take', () => {
        expect(isTakeCompose(buildTakeReplyOptions())).toBe(false);
    });

    test('an ordinary post, or no post yet, is not a Take', () => {
        expect(isTakeCompose({})).toBe(false);
        expect(isTakeCompose(undefined)).toBe(false);
    });

    test('publishing through the Firefly Lens account alone does not make a Take', () => {
        // ADR 0003: the account is a general publishing identity; only the opener's kind marks a Take.
        expect(isTakeCompose({ useFireflyLensAccount: true } as Parameters<typeof isTakeCompose>[0])).toBe(false);
    });
});
