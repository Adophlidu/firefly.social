import { describe, expect, test, vi } from 'vitest';

vi.mock('#/providers/firefly/endpoint/getFireflyBookmarkIds.js', () => ({ getFireflyBookmarksByIds: vi.fn() }));

import { FetchError, FireflyUnauthorizedError } from '#/constants/error.js';
import { shouldRetryBookmarkQuery } from '#/hooks/useHasBookmarked.js';

function fetchError(status: number) {
    return new FetchError('failed', 'https://api.firefly.land/v1/bookmark/query/ids', status, '', '');
}

describe('shouldRetryBookmarkQuery', () => {
    test('never retries a 401', () => {
        expect(shouldRetryBookmarkQuery(0, fetchError(401))).toBe(false);
        expect(shouldRetryBookmarkQuery(0, new FireflyUnauthorizedError())).toBe(false);
    });

    test('retries other failures up to three times', () => {
        expect(shouldRetryBookmarkQuery(0, fetchError(500))).toBe(true);
        expect(shouldRetryBookmarkQuery(2, new TypeError('network'))).toBe(true);
        expect(shouldRetryBookmarkQuery(3, fetchError(500))).toBe(false);
    });
});
