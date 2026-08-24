import { beforeEach, describe, expect, test, vi } from 'vitest';

import { searchTokensBulk } from '#/providers/firefly/worker/searchTokensBulk.js';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@dimensiondev/workers-client', () => ({
    tokenWorker: { token: { 'search-bulk': { $get: get } } },
}));

describe('searchTokensBulk', () => {
    beforeEach(() => {
        get.mockReset();
    });

    test('returns successful token results', async () => {
        const tokens = [{ id: 'bitcoin', symbol: 'BTC' }];
        get.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ success: true, data: tokens }) });

        await expect(searchTokensBulk('Bitcoin', true)).resolves.toEqual(tokens);
        expect(get).toHaveBeenCalledWith({ query: { keyword: 'Bitcoin', fuzzy: 'true' } });
    });

    test('surfaces HTTP failures to the search results error state', async () => {
        get.mockResolvedValue({ ok: false });

        await expect(searchTokensBulk('Bitcoin', true)).rejects.toThrow('Failed to search tokens');
    });

    test('surfaces worker response failures to the search results error state', async () => {
        get.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ success: false }) });

        await expect(searchTokensBulk('Bitcoin', true)).rejects.toThrow('Failed to search tokens');
    });
});
