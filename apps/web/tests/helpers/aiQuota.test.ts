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
    it('trims and upper-cases like the server', () => {
        expect(normalizeAiRedeemCode(' a1b2c3 ')).toBe('A1B2C3');
    });

    it('accepts exactly six ASCII letters or digits', () => {
        expect(isValidAiRedeemCode('A1B2C3')).toBe(true);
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
    it('computes the used percentage', () => {
        expect(resolveAiQuotaUsage(quota('200', '50', '150'))).toEqual({
            total: 200n,
            used: 50n,
            remaining: 150n,
            usedPercent: 25,
            overdrawn: false,
        });
    });

    it('caps the percentage and flags debt when overdrawn', () => {
        const usage = resolveAiQuotaUsage(quota('100', '120', '-20'));
        expect(usage.usedPercent).toBe(100);
        expect(usage.overdrawn).toBe(true);
    });

    it('reports zero usage without quota', () => {
        expect(resolveAiQuotaUsage(quota('0', '0', '0')).usedPercent).toBe(0);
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
