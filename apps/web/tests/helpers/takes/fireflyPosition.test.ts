import { MetadataAttributeType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    FIREFLY_POSITION_ATTRIBUTE_KEY,
    fireflyPositionAttribute,
    isTokenPositionVisible,
    type Ltp1PerpsPosition,
    type Ltp1TokenPosition,
    readFireflyPosition,
} from '#/helpers/takes/fireflyPosition.js';

describe('firefly.position side channel', () => {
    const perps: Ltp1PerpsPosition = {
        schema: 1,
        kind: 'perps',
        coin: 'BTC',
        leverage: 40,
        side: 'long',
        usdValue: 50000,
    };
    const token: Ltp1TokenPosition = { schema: 1, kind: 'token', symbol: 'PEPE', amount: 12.5, usdValue: 0.05 };

    test('attribute is one JSON attribute under the firefly.position key', () => {
        const attribute = fireflyPositionAttribute(perps);
        expect(attribute).toEqual({
            key: FIREFLY_POSITION_ATTRIBUTE_KEY,
            type: MetadataAttributeType.JSON,
            value: JSON.stringify(perps),
        });
    });

    test('round-trips both position kinds through readFireflyPosition', () => {
        expect(readFireflyPosition([fireflyPositionAttribute(perps)])).toEqual(perps);
        expect(readFireflyPosition([fireflyPositionAttribute(token)])).toEqual(token);
    });

    test('reads by key only — Lens GraphQL attributes carry no type field', () => {
        const untyped = [
            {
                key: FIREFLY_POSITION_ATTRIBUTE_KEY,
                value: JSON.stringify(token),
            },
        ] as unknown as Parameters<typeof readFireflyPosition>[0];
        expect(readFireflyPosition(untyped)).toEqual(token);
    });

    test('returns null on malformed payloads: bad JSON, wrong schema, unknown kind, bad fields', () => {
        const withValue = (value: string) => [
            { key: FIREFLY_POSITION_ATTRIBUTE_KEY, type: MetadataAttributeType.JSON as const, value },
        ];
        expect(readFireflyPosition(withValue('{not json'))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, schema: 2 })))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, kind: 'other' })))).toBeNull();
        expect(readFireflyPosition(withValue(JSON.stringify({ schema: 1, kind: 'perps' })))).toBeNull(); // missing fields
        expect(readFireflyPosition(withValue(JSON.stringify({ ...perps, leverage: 'x40' })))).toBeNull(); // non-number
        expect(readFireflyPosition(withValue(JSON.stringify({ schema: 1, kind: 'token', symbol: 'PEPE' })))).toBeNull(); // missing amount/usdValue
        expect(readFireflyPosition(withValue(JSON.stringify([perps])))).toBeNull(); // array
    });

    test('returns null with no attribute, empty attributes, or null input', () => {
        expect(readFireflyPosition(undefined)).toBeNull();
        expect(readFireflyPosition(null)).toBeNull();
        expect(readFireflyPosition([])).toBeNull();
        expect(
            readFireflyPosition([{ key: 'ltp1.context', type: MetadataAttributeType.JSON, value: '{}' }]),
        ).toBeNull();
    });
});

describe('token position dust rule', () => {
    test('values ≥ $0.01 are visible; below or non-finite are not', () => {
        expect(isTokenPositionVisible(0.01)).toBe(true);
        expect(isTokenPositionVisible(50000)).toBe(true);
        expect(isTokenPositionVisible(0.009)).toBe(false);
        expect(isTokenPositionVisible(0)).toBe(false);
        expect(isTokenPositionVisible(Number.NaN)).toBe(false);
    });
});
