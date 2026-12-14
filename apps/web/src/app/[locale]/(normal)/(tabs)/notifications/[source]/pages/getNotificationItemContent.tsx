import { UNIFIED_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import { NotificationType, Source } from '@dimensiondev/enums';

import { AnnouncementNotificationItem } from '#/components/Notification/AnnouncementNotificationItem.js';
import { CopyTradeNotificationItem } from '#/components/Notification/CopyTradeNotificationItem.js';
import { NotificationItem } from '#/components/Notification/NotificationItem.js';
import { PerpsNotificationItem } from '#/components/Notification/PerpsNotificationItem.js';
import { PolymarketRewardNotificationItem } from '#/components/Notification/PolymarketRewardNotificationItem.js';
import { ScheduleNotificationItem } from '#/components/Notification/ScheduleNotificationItem.js';
import { SwapLikeNotificationItem } from '#/components/Notification/SwapLikeNotificationItem.js';
import { SwapQuoteNotificationItem } from '#/components/Notification/SwapQuoteNotificationItem.js';
import { TipsNotificationItem } from '#/components/Notification/TipsNotificationItem.js';
import { UnifiedNotificationItem } from '#/components/Notification/UnifiedNotificationItem.js';
import type {
    AnnouncementNotification,
    CopyTradeNotification,
    LikeSwapNotification,
    PerpsNotification,
    PolymarketRewardNotification,
    ScheduleNotification,
    SwapQuoteNotification,
    TipsNotification,
    TipsNotificationData,
    UnifiedNotification,
} from '#/providers/types/Firefly.js';
import type { Notification as NotificationObject } from '#/providers/types/SocialMedia.js';

const PERPS_NOTIFICATION_TYPES = [
    NotificationType.PerpsFilled,
    NotificationType.PerpsLiquidated,
    NotificationType.PerpsNearLiq,
    NotificationType.PerpsSl,
    NotificationType.PerpsTp,
] as const;

export function getNotificationItemContent(index: number, notification: NotificationObject) {
    if (notification.type === NotificationType.Tips) {
        return (
            <TipsNotificationItem key={notification.notificationId} data={notification.data as TipsNotificationData} />
        );
    }

    if (notification.type === NotificationType.Schedule) {
        return (
            <ScheduleNotificationItem key={notification.notificationId} data={notification as ScheduleNotification} />
        );
    }

    if (notification.type === NotificationType.Announcement) {
        return (
            <AnnouncementNotificationItem
                key={notification.notificationId}
                notification={notification as AnnouncementNotification}
            />
        );
    }

    if (notification.type === NotificationType.PredictionReward) {
        return (
            <PolymarketRewardNotificationItem
                key={notification.notificationId}
                notification={notification as PolymarketRewardNotification}
            />
        );
    }

    if (notification.type === NotificationType.LikeSwap) {
        return (
            <SwapLikeNotificationItem
                key={notification.notificationId}
                notification={notification as LikeSwapNotification}
            />
        );
    }

    if (notification.type === NotificationType.Copy) {
        return (
            <CopyTradeNotificationItem
                key={notification.notificationId}
                notification={notification as CopyTradeNotification}
            />
        );
    }

    if ((PERPS_NOTIFICATION_TYPES as readonly string[]).includes(notification.type)) {
        return (
            <PerpsNotificationItem key={notification.notificationId} notification={notification as PerpsNotification} />
        );
    }

    // `quote` string-collides with the social quote: from Firefly it is a swap quote.
    if (notification.source === Source.Firefly && notification.type === NotificationType.Quote) {
        return (
            <SwapQuoteNotificationItem
                key={notification.notificationId}
                notification={notification as SwapQuoteNotification}
            />
        );
    }

    if (UNIFIED_NOTIFICATION_TYPES.includes(notification.type as NotificationType)) {
        return (
            <UnifiedNotificationItem
                key={notification.notificationId}
                notification={notification as UnifiedNotification}
            />
        );
    }

    type SocialNotification = Exclude<
        NotificationObject,
        | UnifiedNotification
        | AnnouncementNotification
        | TipsNotification
        | ScheduleNotification
        | PolymarketRewardNotification
        | LikeSwapNotification
        | SwapQuoteNotification
        | CopyTradeNotification
        | PerpsNotification
    >;
    return <NotificationItem key={notification.notificationId} notification={notification as SocialNotification} />;
}
