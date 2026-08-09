'use client';

import type { LoginFallbackSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { NoResultsFallback, type NoResultsFallbackProps } from '@dimensiondev/ui/NoResultsFallback';
import { classNames } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';
import type { UseSuspenseInfiniteQueryResult } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';
import type { Components, StateSnapshot, VirtuosoHandle } from 'react-virtuoso';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { VirtualList, type VirtualListProps } from '#/components/VirtualList/VirtualList.js';
import { VirtualListFooter } from '#/components/VirtualList/VirtualListFooter.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export interface ListInPageProps<T = unknown, C = unknown> {
    queryResult: UseSuspenseInfiniteQueryResult<T[]>;
    loginRequired?: boolean;
    noResultsFallbackRequired?: boolean;
    VirtualListProps?: Omit<VirtualListProps<T, C>, 'context'> & {
        context?: Omit<C, 'hasNextPage' | 'fetchNextPage' | 'isFetching' | 'itemsRendered' | 'footerText'>;
    };
    NoResultsFallbackProps?: Omit<NoResultsFallbackProps, 'message'> & Partial<Pick<NoResultsFallbackProps, 'message'>>;
    className?: string;
    source: Source;
}

export function ListInPage<T = unknown, C = unknown>({
    queryResult,
    loginRequired = false,
    noResultsFallbackRequired = true,
    VirtualListProps,
    NoResultsFallbackProps,
    className,
    source,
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

    const itemsRenderedRef = useRef(false);
    const virtuoso = useRef<VirtuosoHandle>(null);

    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching } = queryResult;

    const onEndReached = useCallback(async () => {
        if (!hasNextPage || isFetching || isFetchingNextPage) {
            return;
        }
        await fetchNextPage();
    }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

    const listKey = VirtualListProps?.listKey;

    const isScrolling = useCallback(
        (scrolling: boolean) => {
            if (!scrolling && listKey) {
                virtuoso.current?.getState((state: StateSnapshot) => {
                    setVirtuosoState('temporary', listKey, state);
                });
            }
        },
        [listKey, setVirtuosoState],
    );

    const List = VirtualList<T, C>;

    const Components = useMemo(
        () =>
            ({
                Footer: VirtualListFooter,
                ...(VirtualListProps?.components ?? {}),
            }) as Components<T, C>,
        [VirtualListProps?.components],
    );

    const itemsRendered = itemsRenderedRef.current;
    const Context = useMemo(
        () => ({
            hasNextPage,
            fetchNextPage,
            isFetching,
            itemsRendered,
            ...VirtualListProps?.context,
        }),
        [hasNextPage, fetchNextPage, isFetching, itemsRendered, VirtualListProps?.context],
    );

    if (loginRequired && !isLogin) {
        return <NotLoginFallback source={isNotSocialSource ? (source as LoginFallbackSource) : currentSocialSource} />;
    }

    if (noResultsFallbackRequired && !data.length) {
        return (
            <NoResultsFallback
                {...NoResultsFallbackProps}
                message={
                    NoResultsFallbackProps?.message ?? (
                        <p className="mt-10">
                            <Trans>There is no data available for display.</Trans>
                        </p>
                    )
                }
            />
        );
    }

    return (
        <List
            useWindowScroll
            data={data}
            endReached={onEndReached}
            itemSize={(el: HTMLElement) => {
                if (!itemsRenderedRef.current) itemsRenderedRef.current = true;
                return el.getBoundingClientRect().height;
            }}
            {...(VirtualListProps as VirtualListProps<T, C>)}
            key={VirtualListProps?.listKey}
            context={Context as C}
            components={Components}
            className={classNames('max-md:no-scrollbar', className)}
            isScrolling={isScrolling}
            restoreStateFrom={listKey ? virtuosoState.cached[listKey] : undefined}
            virtuosoRef={virtuoso}
        />
    );
}
