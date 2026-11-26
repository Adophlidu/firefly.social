'use client';

import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';

import { isProductionDeployment } from '#/helpers/isProductionDeployment.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { type ListFixture, useDeveloperSettingsState } from '#/store/useDeveloperSettingsStore.js';

export function useListFixture(): ListFixture {
    const hydrated = usePersistHydrated(useDeveloperSettingsState);
    const listFixture = useDeveloperSettingsState.use.listFixture();
    // Persist rehydrates after the server render. Wait so the first paint matches SSR.
    if (!hydrated || isProductionDeployment()) return 'live';
    return listFixture;
}

export function useForcedListQueryResult<T>(queryResult: InfiniteQueryResultLike<T>): InfiniteQueryResultLike<T> {
    const listFixture = useListFixture();
    if (listFixture === 'live') return queryResult;

    // An in-flight request keeps the list on its skeleton. Both fixtures settle immediately.
    return {
        ...queryResult,
        data: [],
        hasNextPage: false,
        isFetching: false,
        isFetchingNextPage: false,
        isError: listFixture === 'error',
    };
}
