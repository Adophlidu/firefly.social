import { useNewListItems } from '@dimensiondev/hooks/useNewListItems';
import type { ListNewItems } from '@dimensiondev/ui/ListInPage';
import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getPostDedupeKey } from '#/helpers/getPostDedupeKey.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface UsePostNewItemsOptions<TPage> {
    /** The timeline's infinite query key. */
    queryKey: QueryKey;
    /** The select the timeline passes to its infinite query; keep it stable. */
    select: (data: InfiniteData<TPage>) => Post[];
    current: readonly Post[];
    enabled?: boolean;
}

const getPostTimestamp = (post: Post) => post.timestamp;

/** Polls a post timeline for newer posts and shapes them for `ListInPage`'s `newItems`. */
export function usePostNewItems<TPage>({
    queryKey,
    select,
    current,
    enabled,
}: UsePostNewItemsOptions<TPage>): ListNewItems {
    const { items, apply } = useNewListItems({
        queryKey,
        select,
        current,
        getKey: getPostDedupeKey,
        // Ranked feeds reshuffle their head; only posts newer than everything shown count.
        getTimestamp: getPostTimestamp,
        enabled,
    });

    return useMemo(
        () => ({
            count: items.length,
            onShow: apply,
        }),
        [items, apply],
    );
}
