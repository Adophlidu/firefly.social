'use client';

import { NoResultsFallback, type NoResultsFallbackProps } from '@dimensiondev/ui/NoResultsFallback';
import { VirtualGridList, type VirtualGridListProps } from '@dimensiondev/ui/VirtualGridList';
import { VirtualListFooter } from '@dimensiondev/ui/VirtualListFooter';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { useCallback, useMemo } from 'react';
import type { GridComponents } from 'react-virtuoso';

const EMPTY_OBJECT = {};

export interface InfiniteQueryResultLike<T> {
    data: T[];
    hasNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
    isFetchingNextPage: boolean;
    isFetching: boolean;
}

export interface GridListInPageProps<T = unknown, C = unknown> {
    queryResult: InfiniteQueryResultLike<T>;
    /** Rendered instead of the list when set. Caller decides the login gate. */
    loginFallback?: ReactNode;
    noResultsFallbackRequired?: boolean;
    noResultsMessage?: ReactNode;
    VirtualGridListProps?: Omit<VirtualGridListProps<T, C>, 'context'> & {
        context?: Omit<C, 'hasNextPage' | 'fetchNextPage' | 'isFetching' | 'itemsRendered'>;
    };
    NoResultsFallbackProps?: Omit<NoResultsFallbackProps, 'message'> & Partial<Pick<NoResultsFallbackProps, 'message'>>;
    className?: string;
    hiddenFooter?: boolean;
}

export function GridListInPage<T = unknown, C = unknown>({
    queryResult,
    loginFallback,
    noResultsFallbackRequired = true,
    noResultsMessage,
    VirtualGridListProps,
    NoResultsFallbackProps,
    hiddenFooter = false,
    className,
}: GridListInPageProps<T, C>) {
    const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetching } = queryResult;

    const onEndReached = useCallback(async () => {
        if (!hasNextPage || isFetching || isFetchingNextPage) {
            return;
        }
        await fetchNextPage();
    }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

    const List = VirtualGridList<T, C>;

    const Context = useMemo(
        () => ({
            hasNextPage,
            fetchNextPage,
            isFetching,
            itemsRendered: true,
            ...VirtualGridListProps?.context,
        }),
        [hasNextPage, fetchNextPage, isFetching, VirtualGridListProps?.context],
    );

    if (loginFallback) {
        return loginFallback;
    }

    if (noResultsFallbackRequired && !data.length) {
        return (
            <NoResultsFallback
                {...NoResultsFallbackProps}
                message={
                    NoResultsFallbackProps?.message ??
                    noResultsMessage ?? (
                        <p className="mt-10">
                            <Trans>There is no data available for display.</Trans>
                        </p>
                    )
                }
            />
        );
    }

    return (
        <div className={className}>
            <List
                useWindowScroll
                data={data}
                endReached={onEndReached}
                {...VirtualGridListProps}
                context={Context as C}
                components={(VirtualGridListProps?.components ?? EMPTY_OBJECT) as GridComponents<C>}
                className={classNames('max-md:no-scrollbar', VirtualGridListProps?.className)}
            />
            {hiddenFooter ? null : <VirtualListFooter context={Context} />}
        </div>
    );
}
