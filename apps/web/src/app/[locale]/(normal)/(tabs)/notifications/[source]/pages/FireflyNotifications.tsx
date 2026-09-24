import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    type MergedNotificationTab,
    NOTIFICATION_TAB_SOCIAL_TYPES,
    NOTIFICATION_TAB_UNIFIED_TYPES,
} from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { NotificationCategory, NotificationTab, NotificationType, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { memo, useEffect, useMemo } from 'react';

import { getNotificationItemContent } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/getNotificationItemContent.js';
import { updateNotificationReadStatus } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/updateNotificationReadStatus.js';
import { ListInPage } from '#/components/ListInPage.js';
import { resolveNotificationCategory } from '#/helpers/resolveNotificationCategory.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useNotificationSocialSources } from '#/hooks/useNotificationSocialSources.js';
import { getAllNotifications } from '#/providers/firefly/endpoint/getAllNotifications.js';
import { getPolymarketRewardNotifications } from '#/providers/firefly/endpoint/getPolymarketRewardNotifications.js';
import { getScheduleNotifications } from '#/providers/firefly/endpoint/getScheduleNotifications.js';
import { getTipsNotifications } from '#/providers/firefly/endpoint/getTipsNotifications.js';
import type { Notification } from '#/providers/types/SocialMedia.js';
import { listenNotifications } from '#/services/listenNotifications.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

interface FireflyNotificationsProps {
    tab: MergedNotificationTab;
}

export const FireflyNotifications = memo<FireflyNotificationsProps>(function FireflyNotifications({ tab }) {
    const allProfiles = useCurrentProfilesAll();
    const isLogin = useIsLoginFirefly();
    const typesState = useNotificationStateStore();
    const notificationSources = useNotificationSocialSources();

    const { types, enableQualityFilter } = typesState[tab];

    const unifiedAPITypes = useMemo(() => {
        const tabUnifiedTypes = NOTIFICATION_TAB_UNIFIED_TYPES[tab];
        // No checkbox checked means "all", like tips/schedule/social below; the Like
        // checkbox also covers every like variant, requesting them all.
        if (types.length === 0 || types.includes(NotificationType.Reaction)) return tabUnifiedTypes;
        return tabUnifiedTypes.filter((type) => types.includes(type));
    }, [tab, types]);

    const querySources = useMemo(() => {
        const sources: Array<'unified' | 'polymarketReward' | SocialSource | NotificationType> = [];
        const needsTips = types.length === 0 || types.includes(NotificationType.Tips);
        const needsSchedule = types.length === 0 || types.includes(NotificationType.Schedule);

        if (tab === NotificationTab.SystemAlerts) {
            // System Alerts is composed of the Firefly-only sources; social and unified
            // lists never contribute to it.
            if (needsTips) sources.push(NotificationType.Tips);
            if (needsSchedule) sources.push(NotificationType.Schedule);
            sources.push('polymarketReward');
            return sources;
        }

        if (unifiedAPITypes.length > 0) {
            sources.push('unified');
        }

        const socialTypes = NOTIFICATION_TAB_SOCIAL_TYPES[tab].filter(
            (type) => types.length === 0 || types.includes(type),
        );
        if (socialTypes.length > 0) {
            sources.push(...notificationSources.filter((x) => !!allProfiles[x]?.profileId));
        }

        if (tab === NotificationTab.All) {
            if (needsTips) sources.push(NotificationType.Tips);
            if (needsSchedule) sources.push(NotificationType.Schedule);
            sources.push('polymarketReward');
        }
        return sources;
    }, [tab, types, allProfiles, unifiedAPITypes, notificationSources]);

    const queryResult = useMultiInfiniteQueryPageable(
        ['notifications', tab, isLogin, enableQualityFilter, ...querySources],
        querySources.map((x) => ({
            key: x,
            queryFn: async ({ pageParam }) => {
                const indicator = createIndicator(undefined, pageParam);
                if (!isLogin) return createPageable(EMPTY_LIST, indicator);

                if (x === 'unified') {
                    return getAllNotifications(
                        unifiedAPITypes.length > 0 ? (unifiedAPITypes as string[]) : undefined,
                        indicator,
                    );
                }

                if (x === NotificationType.Tips) return getTipsNotifications(indicator);
                if (x === NotificationType.Schedule) return getScheduleNotifications(indicator);
                if (x === 'polymarketReward') return getPolymarketRewardNotifications(indicator);

                return resolveSocialMediaProvider(x as SocialSource).getNotifications(enableQualityFilter, indicator);
            },
        })),
        (data) => {
            const list = data.pages.flatMap((page) =>
                page.data.concat().sort((a: Notification, b: Notification) => {
                    return (b.timestamp ?? 0) - (a.timestamp ?? 0);
                }),
            );

            // Trading is mapped but has no tab yet; it must never leak into All.
            // Non-All tabs keep only their own category, then the popover filter applies.
            const filtered = list.filter((x) => {
                const category = resolveNotificationCategory(x.type);
                if (category === NotificationCategory.Trading) return false;

                switch (tab) {
                    case NotificationTab.All:
                        return true;
                    case NotificationTab.SystemAlerts:
                        return category === NotificationCategory.SystemAlerts;
                    case NotificationTab.Mentions:
                        return category === NotificationCategory.Mentions;
                    case NotificationTab.Interactions:
                        return category === NotificationCategory.Interactions;
                }
            });

            if (!types.length) return filtered;
            return filtered.filter((x) => types.includes(x.type));
        },
    );

    useEffect(() => {
        updateNotificationReadStatus();
        listenNotifications();
    }, []);

    if (!queryResult.isFetchingNextPage && queryResult.isFetching) {
        return <Loading />;
    }

    return (
        <ListInPage
            source={Source.Notifications}
            key={tab}
            queryResult={queryResult}
            loginRequired
            VirtualListProps={{
                listKey: `${ScrollListKey.Notification}:${tab}`,
                computeItemKey: (index, notification) => `${notification.notificationId}-${index}`,
                itemContent: getNotificationItemContent,
            }}
            NoResultsFallbackProps={{
                className: 'md:pt-[228px] max-md:py-20',
            }}
        />
    );
});
