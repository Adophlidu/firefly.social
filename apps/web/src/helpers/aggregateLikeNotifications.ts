import { NotificationType, Source } from '@dimensiondev/enums';

import type { FireflyNotificationUser, UnifiedNotification } from '#/providers/types/Firefly.js';
import type { Notification } from '#/providers/types/SocialMedia.js';

/** Like types the v2 endpoints return one row per liker; these merge per page. */
const AGGREGATABLE_LIKE_TYPES = new Set<NotificationType>([
    NotificationType.LikeSwap,
    NotificationType.LikeMatters,
    NotificationType.LikeMirror,
    NotificationType.LikeParagraph,
    NotificationType.LikeLimo,
    NotificationType.LikeBets,
    NotificationType.LikeDAO,
]);

function readStringField(data: Record<string, unknown>, key: string): string | null {
    const value = data[key];
    return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * The content anchor a like row groups by (what was liked). Rows without an
 * anchor never merge: a missing id cannot prove two rows share the content.
 */
function readLikeAnchor(type: NotificationType, data: Record<string, unknown>): string | null {
    switch (type) {
        case NotificationType.LikeMatters:
        case NotificationType.LikeMirror:
        case NotificationType.LikeParagraph:
        case NotificationType.LikeLimo:
            return readStringField(data, 'article_id');
        case NotificationType.LikeSwap:
        case NotificationType.LikeBets:
        case NotificationType.LikeDAO:
            // v2 rows anchor on reaction_id (+ chain); the current ingestion
            // names it post_id (the swap tx hash) and target_id is the legacy
            // anchor.
            return (
                readStringField(data, 'reaction_id') ??
                readStringField(data, 'post_id') ??
                readStringField(data, 'target_id')
            );
        default:
            return null;
    }
}

function readUserKey(user: FireflyNotificationUser): string {
    return user.account_id || String(user._id ?? '');
}

/**
 * Merges consecutive like rows reacting to the same content within one page
 * into a single "A, B and N others" notification, accumulating `data.users`.
 * The merge key includes the notification type, so the same anchor liked via
 * different surfaces (e.g. an article id liked on Matters and Paragraph) stays
 * separate. Aggregation is client-side: it resets at page boundaries (the
 * backend does not group these rows yet).
 */
export function aggregateLikeNotifications(notifications: Notification[]): Notification[] {
    const result: Notification[] = [];
    const groups = new Map<string, Notification>();

    for (const notification of notifications) {
        if (notification.source !== Source.Firefly) {
            result.push(notification);
            continue;
        }

        const type = notification.type as NotificationType;
        if (!AGGREGATABLE_LIKE_TYPES.has(type)) {
            result.push(notification);
            continue;
        }

        const data = notification.data as Record<string, unknown> | undefined;
        const anchor = data ? readLikeAnchor(type, data) : null;
        if (!anchor || !data?.user) {
            // No anchor (or no liker) to group by: keep the row standalone.
            result.push(notification);
            continue;
        }

        const chainId = typeof data.chain_id === 'number' ? data.chain_id : '';
        const key = `${type}:${anchor}-${chainId}`;
        const existing = groups.get(key);
        if (!existing) {
            groups.set(key, notification);
            result.push(notification);
            continue;
        }

        const existingData = (existing as UnifiedNotification).data as Record<string, unknown>;
        const users = [
            ...((existingData.users as FireflyNotificationUser[] | undefined) ?? [
                existingData.user as FireflyNotificationUser,
            ]),
            data.user as FireflyNotificationUser,
        ].filter(Boolean);
        const seen = new Set<string>();
        existingData.users = users.filter((user) => {
            const userKey = readUserKey(user);
            if (!userKey || seen.has(userKey)) return false;
            seen.add(userKey);
            return true;
        });
        existing.timestamp = Math.max(existing.timestamp ?? 0, notification.timestamp ?? 0);
    }

    return result;
}
