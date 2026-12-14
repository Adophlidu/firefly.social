import { getCardsHistoryKind, getCardsHistoryRowKey } from '@dimensiondev/renaiss/getCardsHistoryKind';
import type { RenaissActivity } from '@dimensiondev/renaiss/types';
import { useQueryClient, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { useCallback } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';
import { getRenaissActivitiesQueryOptions } from '#/queries/renaiss/getRenaissActivitiesQueryOptions.js';

/** The query behind `useCardsHistory`, for the error state to reset. */
export function getCardsHistoryQueryKey(safe: string | null) {
    return CARDS_QUERY_KEYS.activities(safe ?? undefined);
}

/**
 * The Cards History rows of the user's hosted EOA from the activities feed, newest first, flattened
 * across cursor pages: only the types the History tab shows (`getCardsHistoryKind`), deduped by
 * `getCardsHistoryRowKey`. A suspense query (for `ListInPage`); render it once `useRenaissAccount`
 * has settled, since without a hosted EOA it resolves an empty list.
 *
 * The feed's cursor expires 15 minutes after its page loaded (a 400 on the next page): the list
 * then starts over from the first page instead of stopping on the error.
 */
export function useCardsHistory() {
    const { accountAddress } = useRenaissAccount();
    const queryClient = useQueryClient();

    const result = useSuspenseInfiniteQuery({
        ...getRenaissActivitiesQueryOptions(accountAddress),
        select: (data): RenaissActivity[] =>
            uniqBy(
                data.pages.flatMap((page) => page.activities).filter((activity) => getCardsHistoryKind(activity)),
                getCardsHistoryRowKey,
            ),
    });

    const { fetchNextPage } = result;
    const fetchNextPageOrRestart: typeof fetchNextPage = useCallback(
        async (options) => {
            const next = await fetchNextPage(options);
            if (next.error instanceof RenaissApiError && next.error.status === 400) {
                await queryClient.resetQueries({ queryKey: getCardsHistoryQueryKey(accountAddress) });
            }
            return next;
        },
        [accountAddress, fetchNextPage, queryClient],
    );

    return { ...result, fetchNextPage: fetchNextPageOrRestart };
}
