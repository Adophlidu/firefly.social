import { NotificationCategory, NotificationType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { resolveNotificationCategory } from '#/helpers/resolveNotificationCategory.js';

describe('resolveNotificationCategory', () => {
    test('sorts mention types into Me', () => {
        expect(resolveNotificationCategory(NotificationType.Comment)).toBe(NotificationCategory.Me);
        expect(resolveNotificationCategory(NotificationType.Quote)).toBe(NotificationCategory.Me);
        expect(resolveNotificationCategory(NotificationType.Mention)).toBe(NotificationCategory.Me);
    });

    test('sorts every like variant plus social interactions into Reactions', () => {
        expect(resolveNotificationCategory(NotificationType.Reaction)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.Mirror)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.Follow)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.Act)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.LikeSwap)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.LikeMatters)).toBe(NotificationCategory.Reactions);
        expect(resolveNotificationCategory(NotificationType.LikeDAO)).toBe(NotificationCategory.Reactions);
    });

    test('sorts tips, schedule, rewards and announcements into Firefly', () => {
        expect(resolveNotificationCategory(NotificationType.Tips)).toBe(NotificationCategory.Firefly);
        expect(resolveNotificationCategory(NotificationType.Schedule)).toBe(NotificationCategory.Firefly);
        expect(resolveNotificationCategory(NotificationType.PredictionReward)).toBe(NotificationCategory.Firefly);
        expect(resolveNotificationCategory(NotificationType.Announcement)).toBe(NotificationCategory.Firefly);
    });

    test('sorts the trading types into Trades', () => {
        expect(resolveNotificationCategory(NotificationType.Copy)).toBe(NotificationCategory.Trades);
        expect(resolveNotificationCategory(NotificationType.PerpsFilled)).toBe(NotificationCategory.Trades);
        expect(resolveNotificationCategory(NotificationType.PerpsLiquidated)).toBe(NotificationCategory.Trades);
        expect(resolveNotificationCategory(NotificationType.PerpsNearLiq)).toBe(NotificationCategory.Trades);
        expect(resolveNotificationCategory(NotificationType.PerpsSl)).toBe(NotificationCategory.Trades);
        expect(resolveNotificationCategory(NotificationType.PerpsTp)).toBe(NotificationCategory.Trades);
    });

    test('returns null for an unmapped type', () => {
        expect(resolveNotificationCategory('like_nft')).toBeNull();
        expect(resolveNotificationCategory('swaps')).toBeNull();
        expect(resolveNotificationCategory('tokens')).toBeNull();
    });
});
