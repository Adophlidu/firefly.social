'use client';

import type { LoginFallbackSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import {
    ListInPage as GenericListInPage,
    type ListInPageProps as GenericListInPageProps,
} from '@dimensiondev/ui/ListInPage';
import { Trans } from '@lingui/react/macro';
import type { UseSuspenseInfiniteQueryResult } from '@tanstack/react-query';
import type { StateSnapshot } from 'react-virtuoso';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface ListInPageProps<T = unknown, C = unknown> extends Omit<
    GenericListInPageProps<T, C>,
    'queryResult' | 'loginFallback' | 'noResultsMessage' | 'restoreStateFrom' | 'onScrollStateSnapshot'
> {
    queryResult: UseSuspenseInfiniteQueryResult<T[]>;
    loginRequired?: boolean;
    source: Source;
}

export function ListInPage<T = unknown, C = unknown>({
    queryResult,
    loginRequired = false,
    VirtualListProps,
    source,
    ...rest
}: ListInPageProps<T, C>) {
    const isNotSocialSource = [
        Source.Article,
        Source.DAOs,
        Source.Posts,
        Source.Tokens,
        Source.Notifications,
        Source.Prediction,
    ].includes(source);

    const { virtuosoState, setVirtuosoState } = useGlobalState();
    const currentSocialSource = narrowToSocialSource(source);
    const isLogin = useIsLogin(isNotSocialSource ? undefined : currentSocialSource);

    const listKey = VirtualListProps?.listKey;

    return (
        <GenericListInPage
            {...rest}
            queryResult={queryResult}
            VirtualListProps={VirtualListProps}
            loginFallback={
                loginRequired && !isLogin ? (
                    <NotLoginFallback
                        source={isNotSocialSource ? (source as LoginFallbackSource) : currentSocialSource}
                    />
                ) : undefined
            }
            noResultsMessage={
                <p className="mt-10">
                    <Trans>There is no data available for display.</Trans>
                </p>
            }
            restoreStateFrom={listKey ? virtuosoState.cached[listKey] : undefined}
            onScrollStateSnapshot={
                listKey ? (snapshot: StateSnapshot) => setVirtuosoState('temporary', listKey, snapshot) : undefined
            }
        />
    );
}
