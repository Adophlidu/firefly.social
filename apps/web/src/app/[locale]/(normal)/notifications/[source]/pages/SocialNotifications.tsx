import { EMPTY_LIST } from '@dimensiondev/constants';
import { type NotificationSource, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { getNotificationItemContent } from '#/app/[locale]/(normal)/notifications/[source]/pages/getNotificationItemContent.js';
import { updateNotificationReadStatus } from '#/app/[locale]/(normal)/notifications/[source]/pages/updateNotificationReadStatus.js';
import { ErrorHandler } from '#/components/ErrorHandler.js';
import { ListInPage } from '#/components/ListInPage.js';
import { mergeNotifications } from '#/helpers/mergeNotifications.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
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

    const queryResult = useInfiniteQuery({
        queryKey: ['notifications', source, profile?.profileId, enableQualityFilter],
        initialPageParam: '',
        // Retry transient upstream failures (e.g. the Farcaster hub briefly 5xx-ing
        // or returning a short-lived empty page) before surfacing an error.
        retry: 3,
        // Keep the current list on screen while a filter change refetches under a new key.
        placeholderData: keepPreviousData,
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            if (!isLogin) return createPageable(EMPTY_LIST, indicator);

            try {
                return await resolveSocialMediaProvider(source).getNotifications(enableQualityFilter, indicator);
            } catch (error) {
                // A later page failing just stops pagination — keep the pages already loaded.
                if (pageParam) return createPageable(EMPTY_LIST, indicator);
                // First page: let React Query see the error so it keeps the last good
                // data on a background refetch instead of silently replacing the list
                // with an empty one (which read as "notifications vanished on refresh").
                throw error;
            }
        },
        getNextPageParam: (lastPage) => lastPage?.nextIndicator?.id,
        select: (data) => {
            updateNotificationReadStatus();
            listenNotifications();

            const list = data.pages.flatMap((x) => x.data);
            const filteredList = types.length ? list.filter((x) => types.includes(x.type)) : list;
            return source === Source.Twitter ? mergeNotifications(filteredList) : filteredList;
        },
    });

    // Only take over the whole view while there is nothing to show yet; a background
    // refetch keeps the current list on screen.
    if (!queryResult.data) {
        if (queryResult.isError) {
            return (
                <ErrorHandler
                    error={queryResult.error as Error}
                    reset={() => queryResult.refetch()}
                    className="h-auto min-h-80"
                />
            );
        }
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
