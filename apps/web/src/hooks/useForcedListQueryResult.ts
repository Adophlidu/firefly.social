'use client';

import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';

import { developerListFixturesEnabled } from '#/helpers/isProductionDeployment.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { getListFixtureStore, type ListFixture } from '#/store/useListFixtureStore.js';

export function useListFixture(): ListFixture {
    const store = getListFixtureStore();
    const hydrated = usePersistHydrated(store);
    const listFixture = store.use.listFixture();
    // Persist rehydrates after the server render. Wait so the first paint matches SSR.
    if (!developerListFixturesEnabled || !hydrated) return 'live';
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
