import { BookmarkType, FireflyPlatform } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getFireflyBookmarksByIds } = vi.hoisted(() => ({ getFireflyBookmarksByIds: vi.fn() }));
vi.mock('#/providers/firefly/endpoint/getFireflyBookmarkIds.js', () => ({ getFireflyBookmarksByIds }));

import { getBookmarkStatus } from '#/batches/getBookmarkStatus.js';

describe('getBookmarkStatus', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        getFireflyBookmarksByIds.mockReset();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('sends calls from the same tick in one request and maps each result', async () => {
        getFireflyBookmarksByIds.mockResolvedValue([
            { post_id: '0xABC', has_book_marked: true },
            { post_id: 'b', has_book_marked: false },
        ]);

        const a = getBookmarkStatus(FireflyPlatform.Lens, '0xabc', BookmarkType.Text);
        const b = getBookmarkStatus(FireflyPlatform.Lens, 'b', BookmarkType.Text);
        const again = getBookmarkStatus(FireflyPlatform.Lens, '0xabc', BookmarkType.Text);
        await vi.runAllTimersAsync();

        expect(getFireflyBookmarksByIds).toHaveBeenCalledOnce();
        expect(getFireflyBookmarksByIds).toHaveBeenCalledWith(FireflyPlatform.Lens, ['0xabc', 'b'], BookmarkType.Text);
        await expect(a).resolves.toEqual({ status: true, id: '0xABC' });
        await expect(again).resolves.toEqual({ status: true, id: '0xABC' });
        await expect(b).resolves.toBeNull();
    });

    it('keeps platforms and post types in separate requests', async () => {
        getFireflyBookmarksByIds.mockResolvedValue([]);

        void getBookmarkStatus(FireflyPlatform.Lens, '1', BookmarkType.Text);
        void getBookmarkStatus(FireflyPlatform.Farcaster, '2', BookmarkType.Text);
        void getBookmarkStatus(FireflyPlatform.Lens, '3', BookmarkType.All);
        await vi.runAllTimersAsync();

        expect(getFireflyBookmarksByIds).toHaveBeenCalledTimes(3);
    });

    it('rejects every waiting caller when the request fails', async () => {
        const error = new Error('401');
        getFireflyBookmarksByIds.mockRejectedValue(error);

        const a = getBookmarkStatus(FireflyPlatform.Lens, '1');
        const b = getBookmarkStatus(FireflyPlatform.Lens, '2');
        const settled = Promise.allSettled([a, b]);
        await vi.runAllTimersAsync();

        expect(await settled).toEqual([
            { status: 'rejected', reason: error },
            { status: 'rejected', reason: error },
        ]);
    });
});
