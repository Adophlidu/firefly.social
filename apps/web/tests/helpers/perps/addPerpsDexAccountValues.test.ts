import { describe, expect, test } from 'vitest';

import { addPerpsDexAccountValues } from '#/helpers/perps/addPerpsDexAccountValues.js';

describe('addPerpsDexAccountValues', () => {
    test.each(['DEFAULT', 'DISABLED', 'DEX_ABSTRACTION', undefined] as const)(
        'adds HIP-3 dex balances in %s mode',
        (mode) => {
            expect(addPerpsDexAccountValues('0.000153', mode, ['21482898.5655670017', '0.0', '0.001744'])).toBe(
                '21482898.5674640017',
            );
        },
    );

    test.each(['UNIFIED_ACCOUNT', 'PORTFOLIO_MARGIN'] as const)('keeps the spot-based value in %s mode', (mode) => {
        expect(addPerpsDexAccountValues('174128.88', mode, ['40603.78'])).toBe('174128.88');
    });

    test('treats dexes that have not loaded as empty', () => {
        expect(addPerpsDexAccountValues('100', 'DISABLED', [undefined, '', '50.5'])).toBe('150.5');
    });

    test('stays undefined while the base value is unknown', () => {
        expect(addPerpsDexAccountValues(undefined, 'DISABLED', ['50'])).toBeUndefined();
    });
});
