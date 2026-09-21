import { NotificationCategory, NotificationType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveNotificationCategory } from '#/helpers/resolveNotificationCategory.js';

describe('resolveNotificationCategory', () => {
    test('sorts mentions types into Mentions', () => {
        expect(resolveNotificationCategory(NotificationType.Comment)).toBe(NotificationCategory.Mentions);
        expect(resolveNotificationCategory(NotificationType.Quote)).toBe(NotificationCategory.Mentions);
        expect(resolveNotificationCategory(NotificationType.Mention)).toBe(NotificationCategory.Mentions);
    });

    test('sorts every like variant plus social interactions into Interactions', () => {
        expect(resolveNotificationCategory(NotificationType.Reaction)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.Mirror)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.Follow)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.Act)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.LikeSwap)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.LikeMatters)).toBe(NotificationCategory.Interactions);
        expect(resolveNotificationCategory(NotificationType.LikeDAO)).toBe(NotificationCategory.Interactions);
    });

    test('sorts tips, schedule and rewards into SystemAlerts', () => {
        expect(resolveNotificationCategory(NotificationType.Tips)).toBe(NotificationCategory.SystemAlerts);
        expect(resolveNotificationCategory(NotificationType.Schedule)).toBe(NotificationCategory.SystemAlerts);
        expect(resolveNotificationCategory(NotificationType.PredictionReward)).toBe(NotificationCategory.SystemAlerts);
    });

    test('sorts the deferred trading types into Trading', () => {
        expect(resolveNotificationCategory('copy')).toBe(NotificationCategory.Trading);
        expect(resolveNotificationCategory('perps_filled')).toBe(NotificationCategory.Trading);
        expect(resolveNotificationCategory('perps_liquidated')).toBe(NotificationCategory.Trading);
        expect(resolveNotificationCategory('perps_sl')).toBe(NotificationCategory.Trading);
        expect(resolveNotificationCategory('perps_tp')).toBe(NotificationCategory.Trading);
    });

    test('returns null for an unmapped type', () => {
        expect(resolveNotificationCategory('like_nft')).toBeNull();
    });
});
