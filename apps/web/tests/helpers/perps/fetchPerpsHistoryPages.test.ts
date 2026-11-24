import { describe, expect, test, vi } from 'vitest';

import { fetchPerpsHistoryPages } from '#/helpers/perps/fetchPerpsHistoryPages.js';

function rows(from: number, count: number) {
    return Array.from({ length: count }, (_, index) => ({ time: from + index }));
}

describe('fetchPerpsHistoryPages', () => {
    test('keeps reading after the last row until a short page', async () => {
        const fetchPage = vi
            .fn<(startTime: number) => Promise<Array<{ time: number }>>>()
            .mockResolvedValueOnce(rows(0, 500))
            .mockResolvedValueOnce(rows(500, 20));

        const result = await fetchPerpsHistoryPages(fetchPage, 0, 5);

        expect(fetchPage).toHaveBeenNthCalledWith(2, 500);
        expect(result.rows).toHaveLength(520);
        expect(result.complete).toBe(true);
    });

    test('stops at the page limit and says the range is incomplete', async () => {
        const fetchPage = vi.fn(async (startTime: number) => rows(startTime, 500));

        const result = await fetchPerpsHistoryPages(fetchPage, 0, 2);

        expect(fetchPage).toHaveBeenCalledTimes(2);
        expect(result.complete).toBe(false);
    });
});
