import { describe, expect, it, vi } from 'vitest';

import {
    getFireflySupportTelegramUrl,
    isCardsWithdrawLimitError,
    toCardsWithdrawQuota,
} from '#/helpers/cards/cardsWithdrawLimit.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';

vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: vi.fn() }));

describe('getFireflySupportTelegramUrl', () => {
    it('picks the Chinese group for zh locales and the English one otherwise', () => {
        expect(getFireflySupportTelegramUrl('zh-Hans')).toBe('https://t.me/+OFx_HKqkeB01OGE1');
        expect(getFireflySupportTelegramUrl('zh-Hant')).toBe('https://t.me/+OFx_HKqkeB01OGE1');
        expect(getFireflySupportTelegramUrl('en')).toBe('https://t.me/fireflyapp');
        expect(getFireflySupportTelegramUrl('ja')).toBe('https://t.me/fireflyapp');
    });
});

describe('isCardsWithdrawLimitError', () => {
    it('matches only a Renaiss 2720', () => {
        expect(isCardsWithdrawLimitError(new RenaissApiError('limit', 2720))).toBe(true);
        expect(isCardsWithdrawLimitError(new RenaissApiError('pin', 2653))).toBe(false);
        expect(isCardsWithdrawLimitError(new Error('2720'))).toBe(false);
    });
});

describe('toCardsWithdrawQuota', () => {
    it('reads the remaining count and the limit', () => {
        expect(toCardsWithdrawQuota({ remaining: 3, limit: 5 })).toEqual({ remaining: 3, limit: 5 });
        expect(toCardsWithdrawQuota({ remaining: -1, limit: 5 })).toEqual({ remaining: 0, limit: 5 });
    });

    it('is null when the backend sends nothing usable', () => {
        expect(toCardsWithdrawQuota(null)).toBeNull();
        expect(toCardsWithdrawQuota(undefined)).toBeNull();
        expect(toCardsWithdrawQuota({ remaining: Number.NaN, limit: 5 })).toBeNull();
    });
});
