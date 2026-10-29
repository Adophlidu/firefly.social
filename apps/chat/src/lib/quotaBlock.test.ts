import { ClientError } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { QuotaBlock, resolveQuotaBlock } from '#/lib/quotaBlock.js';

function clientError(status: number, code: string) {
    return new ClientError(status, JSON.stringify({ ok: false, code, error: 'message' }));
}

describe('resolveQuotaBlock', () => {
    it('maps each agent business code with its HTTP status', () => {
        expect(resolveQuotaBlock(clientError(402, 'insufficient_credits'))).toBe(QuotaBlock.InsufficientCredits);
        expect(resolveQuotaBlock(clientError(403, 'ai_not_eligible'))).toBe(QuotaBlock.NotEligible);
        expect(resolveQuotaBlock(clientError(503, 'quota_unavailable'))).toBe(QuotaBlock.Unavailable);
        expect(resolveQuotaBlock(clientError(403, 'account_unavailable'))).toBe(QuotaBlock.AccountUnavailable);
    });

    it('ignores a code on an unexpected status', () => {
        expect(resolveQuotaBlock(clientError(500, 'insufficient_credits'))).toBe(null);
    });

    it('leaves 401 and other failures to the turn failure notice', () => {
        expect(resolveQuotaBlock(clientError(401, 'unauthorized'))).toBe(null);
        expect(resolveQuotaBlock(new ClientError(500, 'boom'))).toBe(null);
        expect(resolveQuotaBlock(new Error('boom'))).toBe(null);
        expect(resolveQuotaBlock(undefined)).toBe(null);
    });

    it('reads the code of a failed turn from the error name', () => {
        const error = new Error('This request requires more credits.');
        error.name = 'insufficient_credits';
        expect(resolveQuotaBlock(error)).toBe(QuotaBlock.InsufficientCredits);
    });
});
