'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { useCallback, useMemo, useRef } from 'react';
import type { Components, StateSnapshot, VirtuosoHandle } from 'react-virtuoso';

import { Loading } from '#/Loading.js';
import { NoResultsFallback, type NoResultsFallbackProps } from '#/NoResultsFallback.js';
import { VirtualList, type VirtualListProps } from '#/VirtualList.js';
import { VirtualListFooter } from '#/VirtualListFooter.js';

export interface InfiniteQueryResultLike<T> {
    data: T[];
    hasNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
    isFetchingNextPage: boolean;
    isFetching: boolean;
}

export interface ListInPageProps<T = unknown, C = unknown> {
    queryResult: InfiniteQueryResultLike<T>;
    /** Rendered instead of the list when set. Caller decides the login gate. */
    loginFallback?: ReactNode;
    noResultsFallbackRequired?: boolean;
    noResultsMessage?: ReactNode;
    /** Shown while the first page loads; a skeleton when the row layout is known, a spinner by default. */
    loadingFallback?: ReactNode;
    VirtualListProps?: Omit<VirtualListProps<T, C>, 'context'> & {
        context?: Omit<C, 'hasNextPage' | 'fetchNextPage' | 'isFetching' | 'itemsRendered' | 'footerText'>;
    };
    NoResultsFallbackProps?: Omit<NoResultsFallbackProps, 'message'> & Partial<Pick<NoResultsFallbackProps, 'message'>>;
    className?: string;
    /** Cached scroll position for the current listKey, if any. */
    restoreStateFrom?: StateSnapshot;
    /** Called with a scroll-position snapshot once the list stops scrolling, for the caller to persist. */
    onScrollStateSnapshot?: (snapshot: StateSnapshot) => void;
}

export function ListInPage<T = unknown, C = unknown>({
    queryResult,
    loginFallback,
    noResultsFallbackRequired = true,
    noResultsMessage,
    loadingFallback,
    VirtualListProps,
    NoResultsFallbackProps,
    className,
    restoreStateFrom,
    onScrollStateSnapshot,
}: ListInPageProps<T, C>) {
    const itemsRenderedRef = useRef(false);
    const virtuoso = useRef<VirtuosoHandle>(null);

    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching } = queryResult;

    const onEndReached = useCallback(async () => {
        if (!hasNextPage || isFetching || isFetchingNextPage) {
            return;
        }
        await fetchNextPage();
    }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

    const isScrolling = useCallback(
        (scrolling: boolean) => {
            if (!scrolling && onScrollStateSnapshot) {
                virtuoso.current?.getState((state: StateSnapshot) => {
                    onScrollStateSnapshot(state);
                });
            }
        },
        [onScrollStateSnapshot],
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

    if (loginFallback) {
        return loginFallback;
    }

    if (noResultsFallbackRequired && !data.length) {
        // An empty list that is still fetching is not a settled "no results" state —
        // otherwise RSC partial seeds flash the empty message before the client refill.
        if (isFetching) {
            return loadingFallback ?? <Loading />;
        }
        return (
            <NoResultsFallback
                {...NoResultsFallbackProps}
                message={
                    NoResultsFallbackProps?.message ??
                    noResultsMessage ?? <Trans>There is no data available for display.</Trans>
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
            className={cn('max-md:no-scrollbar', className)}
            isScrolling={isScrolling}
            restoreStateFrom={restoreStateFrom}
            virtuosoRef={virtuoso}
        />
    );
}
