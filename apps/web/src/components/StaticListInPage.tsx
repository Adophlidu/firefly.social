'use client';

import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';

import { ListInPage, type ListInPageProps } from '#/components/ListInPage.js';

const fetchNextPage = () => Promise.resolve();

export interface StaticListInPageProps<T = unknown, C = unknown> extends Omit<ListInPageProps<T, C>, 'queryResult'> {
    data: T[];
}

export function StaticListInPage<T = unknown, C = unknown>({ data, ...rest }: StaticListInPageProps<T, C>) {
    const queryResult: InfiniteQueryResultLike<T> = {
        data,
        fetchNextPage,
        hasNextPage: false,
        isFetching: false,
        isFetchingNextPage: false,
    };

    return <ListInPage {...rest} queryResult={queryResult} />;
}
