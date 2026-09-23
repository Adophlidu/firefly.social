import { describe, expect, it } from 'vitest';

import { FireflyApiError } from '../error';
import { resolveFireflyResponseData } from '../resolveFireflyResponseData';

describe('resolveFireflyResponseData', () => {
    it('returns data when there is no error', () => {
        expect(resolveFireflyResponseData({ code: 0, data: { a: 1 } })).toEqual({ a: 1 });
    });

    it('throws the first error message with the backend code', () => {
        const run = () => resolveFireflyResponseData({ code: 2653, error: ['PIN code required', 'other'] });
        expect(run).toThrow(FireflyApiError);
        expect(run).toThrow('PIN code required');
        try {
            run();
        } catch (error) {
            expect((error as FireflyApiError).code).toBe(2653);
        }
    });

    it('accepts a string error', () => {
        expect(() => resolveFireflyResponseData({ code: 1, error: 'boom' })).toThrow('boom');
    });

    it('falls back to the given message, then to a generic one', () => {
        expect(() => resolveFireflyResponseData({ code: 1, error: [] }, 'fallback')).toThrow('fallback');
        expect(() => resolveFireflyResponseData({ code: 1, error: [''] }, 'fallback')).toThrow('fallback');
        expect(() => resolveFireflyResponseData({ code: 1, error: [''] })).toThrow('Unknown error');
    });
});
