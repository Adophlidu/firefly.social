import { TRADING_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import { NotificationCategory, NotificationType } from '@dimensiondev/enums';

const CATEGORY_BY_TYPE: Record<string, NotificationCategory> = {
    [NotificationType.Comment]: NotificationCategory.Mentions,
    [NotificationType.Quote]: NotificationCategory.Mentions,
    [NotificationType.Mention]: NotificationCategory.Mentions,
    [NotificationType.Reaction]: NotificationCategory.Interactions,
    [NotificationType.Mirror]: NotificationCategory.Interactions,
    [NotificationType.Follow]: NotificationCategory.Interactions,
    [NotificationType.Act]: NotificationCategory.Interactions,
    [NotificationType.LikeSwap]: NotificationCategory.Interactions,
    [NotificationType.LikeMatters]: NotificationCategory.Interactions,
    [NotificationType.LikeMirror]: NotificationCategory.Interactions,
    [NotificationType.LikeParagraph]: NotificationCategory.Interactions,
    [NotificationType.LikeLimo]: NotificationCategory.Interactions,
    [NotificationType.LikeBets]: NotificationCategory.Interactions,
    [NotificationType.LikeDAO]: NotificationCategory.Interactions,
    [NotificationType.Tips]: NotificationCategory.SystemAlerts,
    [NotificationType.Schedule]: NotificationCategory.SystemAlerts,
    [NotificationType.PredictionReward]: NotificationCategory.SystemAlerts,
};

/**
 * Sorts a notification type into its behavior category. `null` means the type
 * does not belong to any category (e.g. an unknown backend-only type).
 */
export function resolveNotificationCategory(type: NotificationType | string): NotificationCategory | null {
    if (TRADING_NOTIFICATION_TYPES.includes(type as (typeof TRADING_NOTIFICATION_TYPES)[number])) {
        return NotificationCategory.Trading;
    }
    return CATEGORY_BY_TYPE[type] ?? null;
}
