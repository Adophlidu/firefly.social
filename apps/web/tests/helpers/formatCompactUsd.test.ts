import { describe, expect, test } from 'vitest';

import { formatCompactUsd } from '#/helpers/formatCompactUsd.js';

describe('formatCompactUsd', () => {
    test.each([
        ['1850584673.06', '$1.85B', '$1,850,584,673'],
        [43_013_258, '$43.01M', '$43,013,258'],
        [999_999.6, '$1.00M', '$1,000,000'],
        [675_879, '$675,879', '$675,879'],
        [0, '$0', '$0'],
        [undefined, '$0', '$0'],
        ['n/a', '$0', '$0'],
    ])('formats %s as %s', (value, display, exact) => {
        expect(formatCompactUsd(value)).toEqual({ display, exact });
    });

    test('puts the sign before the dollar sign', () => {
        expect(formatCompactUsd(22_053_933, { signed: true }).display).toBe('+$22.05M');
        expect(formatCompactUsd(-11_830_554, { signed: true })).toEqual({ display: '-$11.83M', exact: '-$11,830,554' });
    });

    test('leaves an amount that rounds to zero unsigned', () => {
        expect(formatCompactUsd(-0.4, { signed: true }).display).toBe('$0');
    });
});
