import { describe, expect, it } from 'vitest';

import { formatMaskedFireflyAccount, maskDisplayName, maskFireflyUid } from '#/helpers/maskFireflyAccount.js';

describe('maskFireflyAccount', () => {
    it('masks display names across short, standard, and multibyte inputs', () => {
        expect(maskDisplayName('')).toBeNull();
        expect(maskDisplayName('   ')).toBeNull();
        expect(maskDisplayName(null)).toBeNull();
        expect(maskDisplayName('A')).toBe('A*');
        expect(maskDisplayName('Al')).toBe('A*');
        expect(maskDisplayName('Alex')).toBe('A**x');
        expect(maskDisplayName('Suji Grokbot')).toBe('Su***ot');
        expect(maskDisplayName('小明的朋友')).toBe('小明***朋友');
    });

    it('masks Firefly UIDs down to the last 4 characters', () => {
        expect(maskFireflyUid('')).toBeNull();
        expect(maskFireflyUid(undefined)).toBeNull();
        expect(maskFireflyUid('1234')).toBe('1234');
        expect(maskFireflyUid('1895408763')).toBe('****8763');
    });

    it('formats combined and partial masked Firefly account labels', () => {
        expect(formatMaskedFireflyAccount({ displayName: 'Suji Grokbot', profileId: '1895408763' })).toBe(
            'Su***ot (UID ****8763)',
        );
        expect(formatMaskedFireflyAccount({ displayName: '', profileId: '1895408763' })).toBe('UID ****8763');
        expect(formatMaskedFireflyAccount({ displayName: 'Suji Grokbot', profileId: '' })).toBe('Su***ot');
        expect(formatMaskedFireflyAccount(null)).toBe('');
    });
});
