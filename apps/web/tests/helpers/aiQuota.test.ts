import { FireflyApiError } from '@dimensiondev/utils/error';
import { describe, expect, it } from 'vitest';

import { FetchError } from '#/constants/error.js';
import {
    hasAiAccess,
    isValidAiRedeemCode,
    normalizeAiRedeemCode,
    resolveAiQuotaErrorCode,
    resolveAiQuotaUsage,
} from '#/helpers/aiQuota.js';

const quota = (totalCredits: string, usedCredits: string, remainingCredits: string) => ({
    totalCredits,
    usedCredits,
    remainingCredits,
});

describe('normalizeAiRedeemCode / isValidAiRedeemCode', () => {
    it('trims whitespace and preserves case', () => {
        expect(normalizeAiRedeemCode(' a1B2c3 ')).toBe('a1B2c3');
    });

    it('accepts exactly six ASCII letters or digits, case-sensitive', () => {
        expect(isValidAiRedeemCode('A1B2C3')).toBe(true);
        expect(isValidAiRedeemCode('a1b2c3')).toBe(true);
        expect(isValidAiRedeemCode('a1B2c3')).toBe(true);
        expect(isValidAiRedeemCode('A1B2C')).toBe(false);
        expect(isValidAiRedeemCode('A1B2C34')).toBe(false);
        expect(isValidAiRedeemCode('A1 2C3')).toBe(false);
        expect(isValidAiRedeemCode('Ａ1B2C3')).toBe(false);
    });
});

describe('hasAiAccess', () => {
    it('grants access once any quota was issued, even when overdrawn', () => {
        expect(hasAiAccess(quota('100', '120', '-20'))).toBe(true);
    });

    it('denies access without issued quota or data', () => {
        expect(hasAiAccess(quota('0', '0', '0'))).toBe(false);
        expect(hasAiAccess(undefined)).toBe(false);
    });

    it('compares amounts beyond the safe integer range exactly', () => {
        expect(hasAiAccess(quota('9007199254740993', '0', '9007199254740993'))).toBe(true);
    });
});

describe('resolveAiQuotaUsage', () => {
    it('computes the used percentage, rounded up', () => {
        expect(resolveAiQuotaUsage(quota('200', '150', '50'))).toEqual({ usedPercent: 75, limitReached: false });
        expect(resolveAiQuotaUsage(quota('3', '2', '1'))).toEqual({ usedPercent: 67, limitReached: false });
        expect(resolveAiQuotaUsage(quota('1000', '1', '999')).usedPercent).toBe(1);
    });

    it('shows 0% when nothing is used', () => {
        expect(resolveAiQuotaUsage(quota('100', '0', '100'))).toEqual({ usedPercent: 0, limitReached: false });
    });

    it('stays below 100% while a sliver of quota is left', () => {
        expect(resolveAiQuotaUsage(quota('1000', '999', '1')).usedPercent).toBe(99);
    });

    it('reaches 100% when spent or overdrawn', () => {
        expect(resolveAiQuotaUsage(quota('100', '100', '0'))).toEqual({ usedPercent: 100, limitReached: true });
        expect(resolveAiQuotaUsage(quota('100', '120', '-20'))).toEqual({ usedPercent: 100, limitReached: true });
    });

    it('shows 0% when more is left than was granted', () => {
        expect(resolveAiQuotaUsage(quota('100', '0', '150')).usedPercent).toBe(0);
    });
});

describe('resolveAiQuotaErrorCode', () => {
    it('reads the business code from a failed response body', () => {
        const error = new FetchError('x', '/v1/ai/redeem-code', 429, '', '{"code":2712,"error":["slow down"]}');
        expect(resolveAiQuotaErrorCode(error)).toBe(2712);
    });

    it('reads the code of a Firefly envelope error', () => {
        expect(resolveAiQuotaErrorCode(new FireflyApiError('x', 2710))).toBe(2710);
    });

    it('returns undefined for unparsable bodies and other errors', () => {
        expect(resolveAiQuotaErrorCode(new FetchError('x', '/', 502, '', 'Bad Gateway'))).toBeUndefined();
        expect(resolveAiQuotaErrorCode(new Error('network'))).toBeUndefined();
    });
});
