'use client';

import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';

interface HomeFeedInitialDataOptions<TPage, TPageParam> {
    anonymousQueryKey: QueryKey;
    initialData?: InfiniteData<TPage, TPageParam>;
    isAnonymous: boolean;
}

interface HomeFeedInitialData<TPage, TPageParam> {
    initialData?: InfiniteData<TPage, TPageParam>;
    initialDataUpdatedAt?: number;
}

const initialDataTimestamps = new WeakMap<object, number>();

function getInitialDataTimestamp(initialData: object) {
    const existingTimestamp = initialDataTimestamps.get(initialData);
    if (existingTimestamp !== undefined) return existingTimestamp;

    const timestamp = Date.now();
    initialDataTimestamps.set(initialData, timestamp);
    return timestamp;
}

export function getFirstHomeFeedPage<TPage, TPageParam>(
    data: InfiniteData<TPage, TPageParam> | undefined,
): InfiniteData<TPage, TPageParam> | undefined {
    if (!data?.pages.length) return;

    return {
        pageParams: data.pageParams.slice(0, 1),
        pages: data.pages.slice(0, 1),
    };
}

export function useHomeFeedInitialData<TPage, TPageParam>({
    anonymousQueryKey,
    initialData,
    isAnonymous,
}: HomeFeedInitialDataOptions<TPage, TPageParam>): HomeFeedInitialData<TPage, TPageParam> {
    const queryClient = useQueryClient();

    if (isAnonymous) {
        return initialData ? { initialData, initialDataUpdatedAt: getInitialDataTimestamp(initialData) } : {};
    }

    const anonymousState = queryClient.getQueryState<InfiniteData<TPage, TPageParam>>(anonymousQueryKey);
    const anonymousFirstPage = getFirstHomeFeedPage(anonymousState?.data);
    return anonymousFirstPage
        ? { initialData: anonymousFirstPage, initialDataUpdatedAt: anonymousState?.dataUpdatedAt }
        : {};
}
