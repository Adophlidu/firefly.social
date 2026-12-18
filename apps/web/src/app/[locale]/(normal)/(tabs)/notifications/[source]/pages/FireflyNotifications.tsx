import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    type MergedNotificationTab,
    NOTIFICATION_TAB_SOCIAL_TYPES,
    NOTIFICATION_TAB_V2_QUERIES,
    NOTIFICATION_TABS_WITH_PERPS_NEAR_LIQ,
    type NotificationV2Query,
} from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { NotificationCategory, NotificationTab, NotificationType, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useMemo } from 'react';

import { getNotificationItemContent } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/getNotificationItemContent.js';
import { updateNotificationReadStatus } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/updateNotificationReadStatus.js';
import { ListInPage } from '#/components/ListInPage.js';
import { collapsePerpsNearLiqNotifications } from '#/helpers/collapsePerpsNearLiqNotifications.js';
import { resolveNotificationCategory } from '#/helpers/resolveNotificationCategory.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useNotificationSocialSources } from '#/hooks/useNotificationSocialSources.js';
import { getScheduleNotifications } from '#/providers/firefly/endpoint/getScheduleNotifications.js';
import { getTipsNotifications } from '#/providers/firefly/endpoint/getTipsNotifications.js';
import { getUnifiedNotifications } from '#/providers/firefly/endpoint/getUnifiedNotifications.js';
import type { Notification } from '#/providers/types/SocialMedia.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

/** A v2 source or a legacy Firefly source contributing rows to a tab. */
type NotificationQuerySource =
    | { key: string; v2Query: NotificationV2Query; fid?: string }
    | { key: 'tips' }
    | { key: 'perps-near-liq' }
    | { key: 'schedule' }
    | { key: SocialSource };

interface FireflyNotificationsProps {
    tab: MergedNotificationTab;
}

/** Tabs whose rows are all one behavior category; Lens/Farcaster are protocol filters. */
const TAB_CATEGORY: Partial<Record<MergedNotificationTab, NotificationCategory>> = {
    [NotificationTab.Me]: NotificationCategory.Me,
    [NotificationTab.Reactions]: NotificationCategory.Reactions,
    [NotificationTab.Firefly]: NotificationCategory.Firefly,
    [NotificationTab.Trades]: NotificationCategory.Trades,
};

/**
 * Protocol tabs that fall back to their own protocol's direct provider (the
 * backend writes no v2 rows for them): only that provider's rows are merged.
 */
const TAB_PROTOCOL_SOURCE: Partial<Record<MergedNotificationTab, SocialSource>> = {
    // The backend will not write lens rows into v2 notifications; the Lens tab
    // keeps querying the Lens API directly, as before.
    [NotificationTab.Lens]: Source.Lens,
};

/**
 * Tabs whose quality-filter switch shares the All tab's flag. The Lens tab
 * renders the same direct Lens provider rows as All, so both surfaces must
 * toggle one flag instead of drifting apart.
 */
const QUALITY_FILTER_FLAG_TAB: Partial<Record<MergedNotificationTab, NotificationTab>> = {
    [NotificationTab.Lens]: NotificationTab.All,
};

/** What each tab says when it has nothing yet, instead of the generic "no data" line (#11829 M17). */
function resolveEmptyMessage(tab: MergedNotificationTab): ReactNode {
    switch (tab) {
        case NotificationTab.All:
            return <Trans>No notifications yet</Trans>;
        case NotificationTab.Me:
            return <Trans>No mentions yet</Trans>;
        case NotificationTab.Reactions:
            return <Trans>No reactions yet</Trans>;
        case NotificationTab.Firefly:
            return <Trans>No Firefly updates yet</Trans>;
        case NotificationTab.Trades:
            return <Trans>No trades yet</Trans>;
        case NotificationTab.Lens:
            return <Trans>No Lens notifications yet</Trans>;
        case NotificationTab.Farcaster:
            return <Trans>No Farcaster notifications yet</Trans>;
    }
}

export const FireflyNotifications = memo<FireflyNotificationsProps>(function FireflyNotifications({ tab }) {
    const allProfiles = useCurrentProfilesAll();
    const isLogin = useIsLoginFirefly();
    const typesState = useNotificationStateStore();
    const notificationSources = useNotificationSocialSources();

    const { types } = typesState[tab];
    // The Lens tab rides on All's quality-filter flag (shared switch).
    const enableQualityFilter = typesState[QUALITY_FILTER_FLAG_TAB[tab] ?? tab].enableQualityFilter;
    const tabCategory = TAB_CATEGORY[tab];
    const tabProtocolSource = TAB_PROTOCOL_SOURCE[tab];
    // The backend returns farcaster rows only when the viewer's fid is passed.
    const farcasterFid = allProfiles[Source.Farcaster]?.profileId;

    const querySources = useMemo(() => {
        const sources: NotificationQuerySource[] = [];
        // Every v2 source of the tab; the popover filter applies client-side.
        // The key carries the fid so connecting Farcaster refetches.
        NOTIFICATION_TAB_V2_QUERIES[tab].forEach((v2Query, index) => {
            const needsFid = v2Query.mainTypes.includes('farcaster') || v2Query.mainTypes.includes('all');
            const fid = needsFid ? farcasterFid : undefined;
            sources.push({ key: `v2-${index}${fid ? `-${fid}` : ''}`, v2Query, fid });
        });

        // Near-liquidation alerts repeat while a position stays at risk, so they
        // load apart from the paged list and collapse to the latest per market.
        const needsNearLiq = types.length === 0 || types.includes(NotificationType.PerpsNearLiq);
        if (NOTIFICATION_TABS_WITH_PERPS_NEAR_LIQ.includes(tab) && needsNearLiq) {
            sources.push({ key: 'perps-near-liq' });
        }

        // Tips and schedule still come from their v1 endpoints: they carry the
        // draft content and tip context the v2 rows lack.
        const needsTips = types.length === 0 || types.includes(NotificationType.Tips);
        const needsSchedule = types.length === 0 || types.includes(NotificationType.Schedule);
        if ((tab === NotificationTab.All || tab === NotificationTab.Firefly) && needsTips) {
            sources.push({ key: 'tips' });
        }
        if ((tab === NotificationTab.All || tab === NotificationTab.Firefly) && needsSchedule) {
            sources.push({ key: 'schedule' });
        }

        const socialTypes = NOTIFICATION_TAB_SOCIAL_TYPES[tab].filter(
            (type) => types.length === 0 || types.includes(type),
        );
        if (socialTypes.length > 0) {
            sources.push(
                ...notificationSources
                    .filter(
                        (x) =>
                            !!allProfiles[x]?.profileId &&
                            // The v2 `farcaster` query (with fid) already covers every
                            // farcaster row; the direct provider would duplicate them.
                            x !== Source.Farcaster &&
                            // Protocol tabs merge only their own protocol's provider.
                            (!tabProtocolSource || x === tabProtocolSource),
                    )
                    .map((x) => ({ key: x }) satisfies NotificationQuerySource),
            );
        }
        return sources;
    }, [tab, tabProtocolSource, types, allProfiles, notificationSources, farcasterFid]);

    const queryResult = useMultiInfiniteQueryPageable(
        ['notifications', tab, isLogin, enableQualityFilter, ...querySources.map((x) => x.key)],
        querySources.map((x) => ({
            key: x.key,
            queryFn: async ({ pageParam }) => {
                const indicator = createIndicator(undefined, pageParam);
                if (!isLogin) return createPageable(EMPTY_LIST, indicator);

                if ('v2Query' in x) return getUnifiedNotifications({ ...x.v2Query, fid: x.fid }, indicator);
                if (x.key === 'perps-near-liq') {
                    // Only the newest page is read: older alerts repeat the same markets.
                    if (indicator.id && indicator.id !== '0') return createPageable(EMPTY_LIST, indicator);
                    const page = await getUnifiedNotifications({ mainTypes: ['perps_near_liq'] }, indicator);
                    return createPageable(collapsePerpsNearLiqNotifications(page.data), indicator);
                }
                if (x.key === 'tips') return getTipsNotifications(indicator);
                if (x.key === 'schedule') return getScheduleNotifications(indicator);

                return resolveSocialMediaProvider(x.key).getNotifications(enableQualityFilter, indicator);
            },
        })),
        (data) => {
            // Sort every loaded round together by time: a source can join in a
            // later round (its first page failed transiently, or was emptied by
            // a filter while keeping its cursor), and per-round sorting would
            // then render its rows below older rows of every other source.
            const list = data.pages
                .flatMap((page) => page.data)
                .sort((a: Notification, b: Notification) => (b.timestamp ?? 0) - (a.timestamp ?? 0));

            // Behavior tabs keep only their category (the merged social lists are
            // broader than the tab); All and the protocol tabs keep everything
            // their sources return.
            const filtered = tabCategory
                ? list.filter((x) => resolveNotificationCategory(x.type) === tabCategory)
                : list;

            if (!types.length) return filtered;
            return filtered.filter((x) =>
                // Unknown v2 types share the Announcement row shell on All,
                // so selecting Announcement must keep only genuine announcements.
                x.type === NotificationType.Announcement && 'data' in x && x.data.variant === 'fallback'
                    ? false
                    : types.includes(x.type),
            );
        },
    );

    useEffect(() => {
        updateNotificationReadStatus();
        // The NotificationListener stops polling while the notifications page is
        // open; restarting it here would duplicate the farcaster requests.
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
            NoResultsFallbackProps={{ message: resolveEmptyMessage(tab) }}
            VirtualListProps={{
                listKey: `${ScrollListKey.Notification}:${tab}`,
                computeItemKey: (index, notification) => `${notification.notificationId}-${index}`,
                itemContent: getNotificationItemContent,
            }}
        />
    );
});
