import { BookmarkType, FireflyPlatform } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isEventBookmarkAwareQueryKey } from '#/helpers/prediction/isEventBookmarkAwareQueryKey.js';
import { removeEventFromBookmarkQueryData } from '#/helpers/prediction/removeEventFromBookmarkQueryData.js';
import { updateEventBookmarkStatusInQueryData } from '#/helpers/prediction/updateEventBookmarkStatusInQueryData.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';
import {
    applyEventBookmarkStatus,
    fillEventBookmarkStatusForEvents,
} from '#/services/fillEventBookmarkStatusForEvents.js';

const { getFireflyBookmarksByIds } = vi.hoisted(() => ({
    getFireflyBookmarksByIds: vi.fn(),
}));

vi.mock('#/providers/firefly/endpoint/getFireflyBookmarkIds.js', () => ({ getFireflyBookmarksByIds }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { session: { profileId: 'account-1' } },
}));

function createEvent(id: string) {
    return { id, markets: [] } as unknown as PolymarketEventListData;
}

describe('event bookmark state', () => {
    beforeEach(() => {
        getFireflyBookmarksByIds.mockReset();
    });

    it('applies a batched bookmark response to every event', () => {
        const events = [createEvent('event-1'), createEvent('event-2')];
        const result = applyEventBookmarkStatus(events, [
            {
                has_book_marked: true,
                platform: FireflyPlatform.BetsPMEvent,
                platform_id: '',
                post_id: 'event-2',
                post_type: BookmarkType.All,
            },
        ]);

        expect(result.map((event) => event.has_bookmarked)).toEqual([false, true]);
    });

    it('loads bookmark status once for the full event page', async () => {
        getFireflyBookmarksByIds.mockResolvedValue([]);

        await fillEventBookmarkStatusForEvents([createEvent('event-1'), createEvent('event-2')]);

        expect(getFireflyBookmarksByIds).toHaveBeenCalledOnce();
        expect(getFireflyBookmarksByIds).toHaveBeenCalledWith(FireflyPlatform.BetsPMEvent, ['event-1', 'event-2']);
    });

    it('removes an unbookmarked event from every cached page', () => {
        const indicator = createIndicator();
        const data = {
            pages: [
                createPageable([createEvent('event-1'), createEvent('event-2')], indicator),
                createPageable([createEvent('event-3'), createEvent('event-1')], indicator),
            ],
            pageParams: ['', 'cursor-2'],
        };

        const result = removeEventFromBookmarkQueryData(data, 'event-1');

        expect(result?.pages.map((page) => page.data.map((event) => event.id))).toEqual([['event-2'], ['event-3']]);
    });

    it('invalidates only queries that can contain event bookmark state', () => {
        expect(isEventBookmarkAwareQueryKey(['bookmarks', 'events', false, 'account-1'])).toBe(true);
        expect(isEventBookmarkAwareQueryKey(['prediction', 'category', 'sports-list'])).toBe(true);
        expect(isEventBookmarkAwareQueryKey(['prediction', 'category', 'slugs-list'])).toBe(false);
        expect(isEventBookmarkAwareQueryKey(['profile', 'prediction'])).toBe(false);
    });

    it('updates bookmark status in nested query data without replacing unrelated data', () => {
        const target = createEvent('event-1');
        const unrelated = createEvent('event-2');
        const data = {
            pages: [
                {
                    data: [target, unrelated],
                    nextIndicator: undefined,
                },
            ],
            pageParams: [''],
            recommendations: { live: [target] },
        };

        const result = updateEventBookmarkStatusInQueryData(data, 'event-1', true);

        expect(result.pages[0].data[0]).toMatchObject({ id: 'event-1', has_bookmarked: true });
        expect(result.recommendations.live[0]).toMatchObject({ id: 'event-1', has_bookmarked: true });
        expect(result.pages[0].data[1]).toBe(unrelated);
        expect(result.pageParams).toBe(data.pageParams);
    });
});
