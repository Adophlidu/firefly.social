import { describe, expect, test } from 'vitest';

import { generateCryptoKey } from '../generateCryptoKey';

describe('generateCryptoKey', () => {
    test('returns a 6-digit numeric string', () => {
        const key = generateCryptoKey();
        expect(key).toMatch(/^\d{6}$/);
    });

    test('pads short numbers with leading zeros', () => {
        const original = crypto.getRandomValues;
        crypto.getRandomValues = ((array: Uint32Array) => {
            array[0] = 7;
            return array;
        }) as typeof crypto.getRandomValues;

        expect(generateCryptoKey()).toBe('000007');

        crypto.getRandomValues = original;
    });
});
