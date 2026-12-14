import { describe, expect, it } from 'vitest';

import { hasQueryFailed, isQueryFirstAttempt } from '../queryAttempt.js';

describe('queryAttempt', () => {
    it('treats a pending query without failures as its first attempt', () => {
        expect(isQueryFirstAttempt({ isPending: true, isError: false, failureCount: 0 })).toBe(true);
        expect(isQueryFirstAttempt({ isPending: true, isError: false })).toBe(true);
        expect(hasQueryFailed({ isPending: true, isError: false, failureCount: 0 })).toBe(false);
    });

    it('treats a pending query whose fetch already failed as failed, not loading', () => {
        const retrying = { isPending: true, isError: false, failureCount: 1 };
        expect(isQueryFirstAttempt(retrying)).toBe(false);
        expect(hasQueryFailed(retrying)).toBe(true);
    });

    it('treats a settled query as neither loading nor failed unless it errored', () => {
        expect(isQueryFirstAttempt({ isPending: false, isError: false, failureCount: 0 })).toBe(false);
        expect(hasQueryFailed({ isPending: false, isError: false, failureCount: 0 })).toBe(false);
        expect(hasQueryFailed({ isPending: false, isError: true, failureCount: 3 })).toBe(true);
    });
});
