'use client';

import {
    GridListInPage as GenericGridListInPage,
    type GridListInPageProps as GenericGridListInPageProps,
} from '@dimensiondev/ui/GridListInPage';
import { Trans } from '@lingui/react/macro';
import type { UseSuspenseInfiniteQueryResult } from '@tanstack/react-query';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface GridListInPageProps<T = unknown, C = unknown> extends Omit<
    GenericGridListInPageProps<T, C>,
    'queryResult' | 'loginFallback' | 'noResultsMessage'
> {
    queryResult: UseSuspenseInfiniteQueryResult<T[]>;
    loginRequired?: boolean;
}

export function GridListInPage<T = unknown, C = unknown>({
    queryResult,
    loginRequired = false,
    VirtualGridListProps,
    ...rest
}: GridListInPageProps<T, C>) {
    const currentSource = useGlobalState.use.currentSource();
    const currentSocialSource = narrowToSocialSource(currentSource);
    const isLogin = useIsLogin(currentSocialSource);
    const scrollIndex = useGlobalState.use.scrollIndex();

    const listKey = VirtualGridListProps?.listKey;
    const initialTopMostItemIndex = listKey && scrollIndex[listKey] ? Math.max(scrollIndex[listKey] - 2, 0) : 0;

    return (
        <GenericGridListInPage
            {...rest}
            queryResult={queryResult}
            loginFallback={loginRequired && !isLogin ? <NotLoginFallback source={currentSocialSource} /> : undefined}
            noResultsMessage={
                <p className="mt-10">
                    <Trans>There is no data available for display.</Trans>
                </p>
            }
            VirtualGridListProps={{ initialTopMostItemIndex, ...VirtualGridListProps }}
        />
    );
}
