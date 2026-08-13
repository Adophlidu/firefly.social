import { describe, expect, test } from 'vitest';

import { removeCombiningCharacters } from '../removeCombiningCharacters';

describe('removeCombiningCharacters', () => {
    test('strips combining diacritical marks after NFD normalization', () => {
        expect(removeCombiningCharacters('café')).toBe('cafe');
    });

    test('strips combining marks from multiple accented characters', () => {
        expect(removeCombiningCharacters('naïve résumé')).toBe('naive resume');
    });

    test('leaves strings without combining marks unchanged', () => {
        expect(removeCombiningCharacters('hello world')).toBe('hello world');
    });

    test('returns an empty string unchanged', () => {
        expect(removeCombiningCharacters('')).toBe('');
    });
});
