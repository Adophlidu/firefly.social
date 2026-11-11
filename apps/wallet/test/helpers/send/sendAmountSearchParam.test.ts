import { describe, expect, it } from 'vitest';

import { isValidSendAmount, sendAmountSearchParam } from '#/helpers/send/sendAmountSearchParam.js';

describe('isValidSendAmount', () => {
    it('accepts positive decimals', () => {
        expect(isValidSendAmount('1')).toBe(true);
        expect(isValidSendAmount('0.5')).toBe(true);
        expect(isValidSendAmount('1234.000001')).toBe(true);
    });

    it('rejects zero, negatives, exponents and junk', () => {
        expect(isValidSendAmount('0')).toBe(false);
        expect(isValidSendAmount('0.0')).toBe(false);
        expect(isValidSendAmount('-1')).toBe(false);
        expect(isValidSendAmount('1e5')).toBe(false);
        expect(isValidSendAmount('.5')).toBe(false);
        expect(isValidSendAmount('1,000')).toBe(false);
        expect(isValidSendAmount('abc')).toBe(false);
        expect(isValidSendAmount('')).toBe(false);
    });
});

describe('sendAmountSearchParam', () => {
    it('keeps a positive amount, string or router-parsed number', () => {
        expect(sendAmountSearchParam.parse('1.5')).toBe('1.5');
        expect(sendAmountSearchParam.parse(0.01)).toBe('0.01');
        expect(sendAmountSearchParam.parse(25)).toBe('25');
        expect(sendAmountSearchParam.parse(undefined)).toBeUndefined();
    });

    it('drops an amount that is not a positive decimal', () => {
        expect(sendAmountSearchParam.parse('-1')).toBeUndefined();
        expect(sendAmountSearchParam.parse(-5)).toBeUndefined();
        expect(sendAmountSearchParam.parse('0')).toBeUndefined();
        expect(sendAmountSearchParam.parse('1e18')).toBeUndefined();
        expect(sendAmountSearchParam.parse(Number.NaN)).toBeUndefined();
    });
});
