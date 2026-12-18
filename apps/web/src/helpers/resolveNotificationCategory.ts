import { TRADES_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import { NotificationCategory, NotificationType } from '@dimensiondev/enums';

const CATEGORY_BY_TYPE: Record<string, NotificationCategory> = {
    [NotificationType.Comment]: NotificationCategory.Me,
    [NotificationType.Quote]: NotificationCategory.Me,
    [NotificationType.Mention]: NotificationCategory.Me,
    [NotificationType.Reaction]: NotificationCategory.Reactions,
    [NotificationType.Mirror]: NotificationCategory.Reactions,
    [NotificationType.Follow]: NotificationCategory.Reactions,
    [NotificationType.Act]: NotificationCategory.Reactions,
    [NotificationType.LikeSwap]: NotificationCategory.Reactions,
    [NotificationType.LikeMatters]: NotificationCategory.Reactions,
    [NotificationType.LikeMirror]: NotificationCategory.Reactions,
    [NotificationType.LikeParagraph]: NotificationCategory.Reactions,
    [NotificationType.LikeLimo]: NotificationCategory.Reactions,
    [NotificationType.LikeBets]: NotificationCategory.Reactions,
    [NotificationType.LikeDAO]: NotificationCategory.Reactions,
    [NotificationType.Tips]: NotificationCategory.Firefly,
    [NotificationType.Schedule]: NotificationCategory.Firefly,
    [NotificationType.PredictionReward]: NotificationCategory.Firefly,
    [NotificationType.Announcement]: NotificationCategory.Firefly,
};

/**
 * Sorts a notification type into its behavior category. `null` means the type
 * does not belong to any category (e.g. an unknown backend-only type).
 */
export function resolveNotificationCategory(type: NotificationType | string): NotificationCategory | null {
    if (TRADES_NOTIFICATION_TYPES.includes(type as (typeof TRADES_NOTIFICATION_TYPES)[number])) {
        return NotificationCategory.Trades;
    }
    return CATEGORY_BY_TYPE[type] ?? null;
}
