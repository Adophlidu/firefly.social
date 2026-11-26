'use client';

import {
    GridListInPage as GenericGridListInPage,
    type GridListInPageProps as GenericGridListInPageProps,
} from '@dimensiondev/ui/GridListInPage';
import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import type { UseSuspenseInfiniteQueryResult } from '@tanstack/react-query';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { FeedLinkPrefetchContext } from '#/contexts/FeedLinkPrefetchContext.js';
import { developerListFixturesEnabled } from '#/helpers/isProductionDeployment.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useForcedListQueryResult } from '#/hooks/useForcedListQueryResult.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface GridListInPageProps<T = unknown, C = unknown> extends Omit<
    GenericGridListInPageProps<T, C>,
    'queryResult' | 'loginFallback' | 'noResultsMessage'
> {
    queryResult: UseSuspenseInfiniteQueryResult<T[]>;
    loginRequired?: boolean;
}

export function GridListInPage<T = unknown, C = unknown>(props: GridListInPageProps<T, C>) {
    if (!developerListFixturesEnabled) return <GridListInPageContent {...props} />;
    return <GridListInPageWithFixture {...props} />;
}

function GridListInPageWithFixture<T = unknown, C = unknown>(props: GridListInPageProps<T, C>) {
    const queryResult = useForcedListQueryResult(props.queryResult);
    return <GridListInPageContent {...props} queryResult={queryResult} />;
}

function GridListInPageContent<T = unknown, C = unknown>({
    queryResult,
    loginRequired = false,
    VirtualGridListProps,
    ...rest
}: Omit<GridListInPageProps<T, C>, 'queryResult'> & { queryResult: InfiniteQueryResultLike<T> }) {
    const currentSource = useGlobalState.use.currentSource();
    const currentSocialSource = narrowToSocialSource(currentSource);
    const isLogin = useIsLogin(currentSocialSource);
    const scrollIndex = useGlobalState.use.scrollIndex();

    const listKey = VirtualGridListProps?.listKey;
    const initialTopMostItemIndex = listKey && scrollIndex[listKey] ? Math.max(scrollIndex[listKey] - 2, 0) : 0;

    return (
        <FeedLinkPrefetchContext.Provider value>
            <GenericGridListInPage
                {...rest}
                queryResult={queryResult}
                loginFallback={
                    loginRequired && !isLogin ? <NotLoginFallback source={currentSocialSource} /> : undefined
                }
                VirtualGridListProps={{ initialTopMostItemIndex, ...VirtualGridListProps }}
            />
        </FeedLinkPrefetchContext.Provider>
    );
}
