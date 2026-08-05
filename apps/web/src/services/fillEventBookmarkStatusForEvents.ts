import { FireflyPlatform } from '@dimensiondev/enums';
import { uniq } from 'lodash-es';

import { getFireflyBookmarksByIds } from '@/providers/firefly/endpoint/getFireflyBookmarkIds.js';
import { fireflySessionHolder } from '@/providers/firefly/SessionHolder.js';
import type { GetBookmarksResponse, PolymarketEventListData } from '@/providers/types/Firefly.js';

type EventBookmarkData = Required<GetBookmarksResponse>['data']['list'];

export function applyEventBookmarkStatus(events: PolymarketEventListData[], bookmarkData: EventBookmarkData) {
    const bookmarkedIds = new Set(
        bookmarkData.filter((bookmark) => bookmark.has_book_marked).map((bookmark) => bookmark.post_id),
    );

    return events.map((event) => ({
        ...event,
        has_bookmarked: bookmarkedIds.has(event.id),
    }));
}

export async function fillEventBookmarkStatusForEvents(events: PolymarketEventListData[]) {
    if (!fireflySessionHolder.session || !events.length) return events;

    const eventIds = uniq(events.map((event) => event.id));
    const bookmarkData = await getFireflyBookmarksByIds(FireflyPlatform.BetsPMEvent, eventIds);
    return applyEventBookmarkStatus(events, bookmarkData);
}
