'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { useCallback, useMemo, useRef } from 'react';
import type { Components, StateSnapshot, VirtuosoHandle } from 'react-virtuoso';

import { resolveListPlaceholder } from '#/listPlaceholder.js';
import { LoadErrorFallback } from '#/LoadErrorFallback.js';
import { Loading } from '#/Loading.js';
import { NewItemsBar } from '#/NewItemsBar.js';
import { NoResultsFallback, type NoResultsFallbackProps } from '#/NoResultsFallback.js';
import { VirtualList, type VirtualListProps } from '#/VirtualList.js';
import { VirtualListFooter } from '#/VirtualListFooter.js';

export interface InfiniteQueryResultLike<T> {
    data: T[];
    hasNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
    isFetchingNextPage: boolean;
    isFetching: boolean;
    /** With an empty list, shows LoadErrorFallback instead of the empty message. */
    isError?: boolean;
    /** Retries the failed first page from LoadErrorFallback. */
    refetch?: () => Promise<unknown>;
}

export interface ListNewItems {
    count: number;
    /** Puts the new items into the list; the list then scrolls back to its top. */
    onShow: () => void;
}

export interface ListInPageProps<T = unknown, C = unknown> {
    queryResult: InfiniteQueryResultLike<T>;
    /** Rendered instead of the list when set. Caller decides the login gate. */
    loginFallback?: ReactNode;
    noResultsFallbackRequired?: boolean;
    noResultsMessage?: ReactNode;
    /**
     * Rendered instead of the empty message while the empty list still has a next page, for lists that
     * filter their pages on the client (its button calls `fetchNextPage`). Without it such a list shows
     * the empty state and cannot load further.
     */
    loadMoreFallback?: ReactNode;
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
    /** Shows a "Show N posts" bar at the top of the list while `count` > 0. */
    newItems?: ListNewItems;
    /**
     * Sets `--list-header-offset` to the height of the sticky header above the list, so tapping the bar scrolls
     * the list top to just below it, e.g. `[--list-header-offset:calc(var(--mobile-header-offset,54px)+60px)] md:[--list-header-offset:60px]`.
     */
    newItemsOffsetClassName?: string;
}

export function ListInPage<T = unknown, C = unknown>({
    queryResult,
    loginFallback,
    noResultsFallbackRequired = true,
    noResultsMessage,
    loadMoreFallback,
    loadingFallback,
    VirtualListProps,
    NoResultsFallbackProps,
    className,
    restoreStateFrom,
    onScrollStateSnapshot,
    newItems,
    newItemsOffsetClassName,
}: ListInPageProps<T, C>) {
    const itemsRenderedRef = useRef(false);
    const virtuoso = useRef<VirtuosoHandle>(null);
    const topAnchorRef = useRef<HTMLDivElement>(null);

    const onShowNewItems = newItems?.onShow;
    const showNewItems = useCallback(() => {
        onShowNewItems?.();
        // Wait for the new data to render, then bring the list top back under the header.
        requestAnimationFrame(() => topAnchorRef.current?.scrollIntoView({ block: 'start' }));
    }, [onShowNewItems]);

    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching, isError, refetch } = queryResult;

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

    const placeholder = noResultsFallbackRequired
        ? resolveListPlaceholder({
              itemCount: data.length,
              isFetching,
              isError: !!isError,
              hasNextPage,
              canLoadMore: !!loadMoreFallback,
          })
        : 'list';
    switch (placeholder) {
        case 'loading':
            return loadingFallback ?? <Loading />;
        case 'error':
            return (
                <LoadErrorFallback
                    size={NoResultsFallbackProps?.size}
                    fill={NoResultsFallbackProps?.fill}
                    onRetry={refetch ? () => void refetch() : undefined}
                />
            );
        case 'load-more':
            return loadMoreFallback;
        case 'empty':
            return (
                <NoResultsFallback
                    {...NoResultsFallbackProps}
                    message={
                        NoResultsFallbackProps?.message ??
                        noResultsMessage ?? <Trans>There is no data available for display.</Trans>
                    }
                />
            );
        case 'list':
            break;
    }

    // Fixed slots in one fragment, so the bar appearing never remounts the list.
    return (
        <>
            {newItems ? (
                <div
                    ref={topAnchorRef}
                    aria-hidden
                    className={cn('scroll-mt-[var(--list-header-offset,0px)]', newItemsOffsetClassName)}
                />
            ) : null}
            {newItems && newItems.count > 0 ? <NewItemsBar count={newItems.count} onClick={showNewItems} /> : null}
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
        </>
    );
}
