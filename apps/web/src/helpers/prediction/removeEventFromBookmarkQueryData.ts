import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';

import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

export type EventBookmarkQueryData = InfiniteData<Pageable<PolymarketEventListData, PageIndicator>, string>;

export function removeEventFromBookmarkQueryData(data: EventBookmarkQueryData | undefined, eventId: string) {
    if (!data) return data;

    return {
        ...data,
        pages: data.pages.map((page) => ({
            ...page,
            data: page.data.filter((event) => event.id !== eventId),
        })),
    };
}
