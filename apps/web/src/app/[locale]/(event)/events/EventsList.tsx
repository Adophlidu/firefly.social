'use client';

import { Agent, ScrollListKey, Source } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { io } from 'next/cache.js';
import { type ReactNode, use } from 'react';

import { getActivityListItem } from '#/components/Activity/ActivityListItem.js';
import { ActivityMobileNavigationBar } from '#/components/Activity/ActivityMobileNavigationBar.js';
import { useAgent } from '#/components/AgentProvider.js';
import { ListInPage } from '#/components/ListInPage.js';
import { StaticListInPage } from '#/components/StaticListInPage.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import type { ActivityListInitialData } from '#/helpers/buildActivityListInitialData.js';
import { getFireflyActivityList } from '#/providers/firefly/activity/getFireflyActivityList.js';

interface EventsListProps {
    initialActivityListPage: ActivityListInitialData;
}

export function EventsListFrame({ children }: { children: ReactNode }) {
    const agent = useAgent();

    return (
        <div className="flex w-full flex-col">
            {agent === Agent.FireflyApp ? (
                <ActivityMobileNavigationBar>
                    <Trans>Exclusive Events</Trans>
                </ActivityMobileNavigationBar>
            ) : (
                <div className="sticky top-0 z-20 hidden h-[60px] w-full flex-row items-center bg-primaryBottom px-4 pt-2.5 text-xl font-bold md:flex">
                    <span>
                        <Trans>Exclusive Events</Trans>
                    </span>
                </div>
            )}
            <div className="mb-[72px] flex w-full flex-col px-4 pb-4">{children}</div>
        </div>
    );
}

export function EventsListFallback({ initialActivityListPage }: EventsListProps) {
    const activities = compact(initialActivityListPage.pages.flatMap((page) => page?.data));

    return (
        <StaticListInPage
            source={Source.Wallet}
            data={activities}
            VirtualListProps={{
                listKey: `${ScrollListKey.Activity}`,
                initialItemCount: Math.min(activities.length, SSR_LIST_LIMIT),
                computeItemKey: (_index, activity) => `${activity.id}-${activity.name}`,
                itemContent: getActivityListItem,
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
            }}
        />
    );
}

export function EventsList({ initialActivityListPage }: EventsListProps) {
    // TanStack Query checks staleness with Date.now(). Keep that request-time
    // observer out of the static shell while the Seed fallback remains visible.
    use(io());
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['activity-list'],
        queryFn: async ({ pageParam }) => {
            return getFireflyActivityList({ indicator: createIndicator(undefined, pageParam) });
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) => compact(data.pages.flatMap((x) => x?.data)),
        initialData: initialActivityListPage,
        meta: { rscSeededByProp: true },
        // SSR page is sliced to SSR_LIST_LIMIT items but keeps the full page's cursor, so
        // paginating from it would skip the rest of page one. Marking it stale triggers a
        // background refetch that restores the complete first page.
        initialDataUpdatedAt: 0,
    });
    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={queryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Activity}`,
                initialItemCount: Math.min(queryResult.data.length, SSR_LIST_LIMIT),
                computeItemKey: (_index, activity) => `${activity.id}-${activity.name}`,
                itemContent: getActivityListItem,
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
            }}
        />
    );
}
