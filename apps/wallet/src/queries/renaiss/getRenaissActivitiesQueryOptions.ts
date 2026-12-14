import type { RenaissActivitiesResponse } from '@dimensiondev/renaiss/types';
import { infiniteQueryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { getRenaissActivities } from '#/providers/renaiss/renaissApi.js';

const PAGE_SIZE = 20;

const EMPTY_PAGE: RenaissActivitiesResponse = { activities: [], nextCursor: null };

/**
 * A hosted EOA's activities, cursor-paginated, newest first. Suspense queries cannot be disabled, so
 * without a hosted EOA it resolves one empty page.
 */
export function getRenaissActivitiesQueryOptions(safe: string | null) {
    return infiniteQueryOptions({
        queryKey: CARDS_QUERY_KEYS.activities(safe ?? undefined),
        queryFn: ({ pageParam }) =>
            safe ? getRenaissActivities(safe, { limit: PAGE_SIZE, cursor: pageParam }) : EMPTY_PAGE,
        initialPageParam: null as string | null,
        getNextPageParam: (lastPage) => lastPage.nextCursor || undefined,
    });
}
