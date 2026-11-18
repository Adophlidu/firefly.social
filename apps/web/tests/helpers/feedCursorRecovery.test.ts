import { describe, expect, test, vi } from 'vitest';

import { FetchError } from '#/constants/error.js';
import {
    fetchFeedPageWithCursorRecovery,
    isFeedCursorExpiredError,
    selectPagesAfterRestart,
} from '#/helpers/feedCursorRecovery.js';

function createFetchError(status: number, body: unknown) {
    return new FetchError(
        'failed to fetch',
        'https://example.com/v2/feed/discover/bets',
        status,
        '',
        typeof body === 'string' ? body : JSON.stringify(body),
    );
}

const expired = createFetchError(400, { code: 2800, error: ['Cursor expired; refresh without cursor'] });

describe('isFeedCursorExpiredError', () => {
    test('recognizes the cursor-expired business code on a 400', () => {
        expect(isFeedCursorExpiredError(expired)).toBe(true);
    });

    test('recognizes the exact legacy message from older backends', () => {
        expect(
            isFeedCursorExpiredError(
                createFetchError(400, { code: 400, error: ['Cursor expired or invalid; refresh without cursor'] }),
            ),
        ).toBe(true);
    });

    test.each([
        ['an ordinary 400', createFetchError(400, { code: 400, error: ['Invalid cursor'] })],
        [
            'the legacy message next to another error',
            createFetchError(400, {
                code: 400,
                error: ['Cursor expired or invalid; refresh without cursor', 'Invalid size'],
            }),
        ],
        ['the business code on another status', createFetchError(500, { code: 2800 })],
        ['a rate limit', createFetchError(429, { code: 429 })],
        ['a non-JSON body', createFetchError(400, '<html>Bad Request</html>')],
        ['a JSON null body', createFetchError(400, 'null')],
        ['a plain error', new Error('Cursor expired; refresh without cursor')],
    ])('ignores %s', (_, error) => {
        expect(isFeedCursorExpiredError(error)).toBe(false);
    });
});

describe('fetchFeedPageWithCursorRecovery', () => {
    test('returns a normal page untouched', async () => {
        const page = { data: ['a'] };
        const fetchPage = vi.fn().mockResolvedValue(page);

        await expect(fetchFeedPageWithCursorRecovery('cursor', fetchPage)).resolves.toBe(page);
        expect(fetchPage).toHaveBeenCalledExactlyOnceWith('cursor');
    });

    test('requests the first page once when the cursor expired and marks it restarted', async () => {
        const fetchPage = vi
            .fn()
            .mockRejectedValueOnce(expired)
            .mockResolvedValueOnce({ data: ['fresh'] });

        await expect(fetchFeedPageWithCursorRecovery('cursor', fetchPage)).resolves.toEqual({
            data: ['fresh'],
            restarted: true,
        });
        expect(fetchPage.mock.calls).toEqual([['cursor'], ['']]);
    });

    test('does not recover a first-page request', async () => {
        const fetchPage = vi.fn().mockRejectedValue(expired);

        await expect(fetchFeedPageWithCursorRecovery('', fetchPage)).rejects.toBe(expired);
        expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    test('does not recover other errors', async () => {
        const error = createFetchError(400, { code: 400, error: ['Invalid cursor'] });
        const fetchPage = vi.fn().mockRejectedValue(error);

        await expect(fetchFeedPageWithCursorRecovery('cursor', fetchPage)).rejects.toBe(error);
        expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    test('throws the recovery failure without retrying again', async () => {
        const failure = createFetchError(500, { code: 500 });
        const fetchPage = vi.fn().mockRejectedValueOnce(expired).mockRejectedValueOnce(failure);

        await expect(fetchFeedPageWithCursorRecovery('cursor', fetchPage)).rejects.toBe(failure);
        expect(fetchPage).toHaveBeenCalledTimes(2);
    });
});

describe('selectPagesAfterRestart', () => {
    test('keeps every page of a feed that never restarted', () => {
        const pages = [{ data: ['a'] }, { data: ['b'] }];
        expect(selectPagesAfterRestart(pages)).toBe(pages);
    });

    test('drops the pages loaded before the latest restart', () => {
        const restarted = { data: ['fresh'], restarted: true as const };
        const next = { data: ['fresh-2'] };
        expect(selectPagesAfterRestart([{ data: ['a'] }, { data: ['b'] }, restarted, next])).toEqual([restarted, next]);
    });
});
