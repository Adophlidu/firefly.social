import { EMPTY_LIST } from '@dimensiondev/constants';
import { type NotificationSource, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { type InfiniteData, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { memo, useCallback, useEffect } from 'react';

import { getNotificationItemContent } from '#/app/[locale]/(normal)/notifications/[source]/pages/getNotificationItemContent.js';
import { updateNotificationReadStatus } from '#/app/[locale]/(normal)/notifications/[source]/pages/updateNotificationReadStatus.js';
import { ListInPage } from '#/components/ListInPage.js';
import { mergeNotifications } from '#/helpers/mergeNotifications.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { Notification } from '#/providers/types/SocialMedia.js';
import { listenNotifications } from '#/services/listenNotifications.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

interface SocialNotificationsProps {
    source: Exclude<NotificationSource, Source.Notifications>;
}

export const SocialNotifications = memo<SocialNotificationsProps>(function SocialNotifications({ source }) {
    const profile = useCurrentProfile(source);
    const typesState = useNotificationStateStore();

    const isLogin = !!profile?.profileId;
    const { types, enableQualityFilter } = typesState[source];

    // Keep this referentially stable: React Query only memoizes `select`'s output
    // when the function identity is stable, so an inline `select` would hand
    // `ListInPage` (and Virtuoso) a brand-new array on every render and force a
    // full reconcile of the virtual list.
    const select = useCallback(
        (data: InfiniteData<Pageable<Notification, PageIndicator>>) => {
            const list = data.pages.flatMap((x) => x.data);
            const filteredList = types.length ? list.filter((x) => types.includes(x.type)) : list;
            return source === Source.Twitter ? mergeNotifications(filteredList) : filteredList;
        },
        [types, source],
    );

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['notifications', source, profile?.profileId, enableQualityFilter],
        initialPageParam: '',
        // Ride out a transient upstream blip before the error surfaces.
        retry: 3,
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            if (!isLogin) return createPageable(EMPTY_LIST, indicator);

            try {
                return await resolveSocialMediaProvider(source).getNotifications(enableQualityFilter, indicator);
            } catch (error) {
                // A later page failing just stops pagination — keep the pages already loaded.
                if (pageParam) return createPageable(EMPTY_LIST, indicator);
                // Don't hide a first-page failure behind an empty list; let it reach
                // the error boundary (after the retries above) instead.
                throw error;
            }
        },
        getNextPageParam: (lastPage) => lastPage?.nextIndicator?.id,
        select,
    });

    useEffect(() => {
        updateNotificationReadStatus();
        listenNotifications();
    }, []);

    if (!queryResult.isFetchingNextPage && queryResult.isFetching) {
        return <Loading />;
    }

    return (
        <ListInPage
            source={source}
            key={source}
            queryResult={queryResult}
            loginRequired
            VirtualListProps={{
                listKey: `${ScrollListKey.Notification}:${source}`,
                computeItemKey: (index, notification) => `${notification.notificationId}-${index}`,
                itemContent: getNotificationItemContent,
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
            }}
        />
    );
});
