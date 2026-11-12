import { NotificationType, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { aggregateLikeNotifications } from '#/helpers/aggregateLikeNotifications.js';
import type { FireflyNotificationUser, LikeSwapNotification, UnifiedNotification } from '#/providers/types/Firefly.js';
import type { Notification } from '#/providers/types/SocialMedia.js';

function createUser(id: string, name = id): FireflyNotificationUser {
    return { _id: Number(id.slice(-3)), account_id: id, display_name: name, avatar: `avatar-${id}` };
}

function createLikeNotification(
    type: NotificationType,
    data: Record<string, unknown>,
    userId = 'user-a',
    timestamp = 1000,
): UnifiedNotification {
    return {
        source: Source.Firefly,
        type,
        data: { user: createUser(userId), ...data },
        timestamp,
        notificationId: `id-${type}-${userId}-${JSON.stringify(data)}`,
    } as UnifiedNotification;
}

function createSwapLike(reactionId: string, chainId: number, userId: string, timestamp = 1000): LikeSwapNotification {
    return {
        source: Source.Firefly,
        type: NotificationType.LikeSwap,
        data: {
            reaction_id: reactionId,
            chain_id: chainId,
            reaction_owner_id: 'owner',
            user: createUser(userId),
            created_at: '',
        },
        timestamp,
        notificationId: `swap-like-${reactionId}-${chainId}-${userId}`,
    };
}

describe('aggregateLikeNotifications', () => {
    test('merges swap likes reacting to the same transaction', () => {
        const first = createSwapLike('0xhash', 1, 'user-a', 1000);
        const second = createSwapLike('0xhash', 1, 'user-b', 2000);

        const result = aggregateLikeNotifications([first, second]);

        expect(result).toHaveLength(1);
        expect((result[0] as LikeSwapNotification).data.users).toEqual([createUser('user-a'), createUser('user-b')]);
        expect(result[0].timestamp).toBe(2000);
    });

    test('merges current-ingestion swap likes anchored on post_id', () => {
        // The current ingestion shape names the anchor post_id (the swap tx
        // hash) and keeps the chain id only inside the swap record.
        const rows = [
            createLikeNotification(NotificationType.LikeSwap, { post_id: '0xhash' }, 'user-a', 1000),
            createLikeNotification(NotificationType.LikeSwap, { post_id: '0xhash' }, 'user-b', 2000),
        ];

        const result = aggregateLikeNotifications(rows);

        expect(result).toHaveLength(1);
        expect((result[0] as UnifiedNotification).data.users).toEqual([createUser('user-a'), createUser('user-b')]);
    });

    test('keeps swap likes on different chains or transactions separate', () => {
        const rows = [
            createSwapLike('0xhash', 1, 'user-a'),
            createSwapLike('0xhash', 2, 'user-b'),
            createSwapLike('0xother', 1, 'user-c'),
        ];

        expect(aggregateLikeNotifications(rows)).toHaveLength(3);
    });

    test('merges article likes per platform type on the same article id', () => {
        const first = createLikeNotification(NotificationType.LikeMatters, { article_id: 'art-1' }, 'user-a', 1000);
        const second = createLikeNotification(NotificationType.LikeMatters, { article_id: 'art-1' }, 'user-b', 2000);
        // The same article liked on another platform stays its own row.
        const crossPlatform = createLikeNotification(
            NotificationType.LikeParagraph,
            { article_id: 'art-1' },
            'user-c',
            3000,
        );

        const result = aggregateLikeNotifications([first, second, crossPlatform]);

        expect(result).toHaveLength(2);
        expect((result[0] as UnifiedNotification).data.users).toEqual([createUser('user-a'), createUser('user-b')]);
        expect(result[0].timestamp).toBe(2000);
        expect(result[1]).toBe(crossPlatform);
    });

    test('merges bets and DAO likes on their reaction anchor', () => {
        const bets = [
            createLikeNotification(NotificationType.LikeBets, { reaction_id: 'bet-1', chain_id: 1 }, 'user-a', 1000),
            createLikeNotification(NotificationType.LikeBets, { reaction_id: 'bet-1', chain_id: 1 }, 'user-b', 2000),
        ];
        const dao = [
            createLikeNotification(NotificationType.LikeDAO, { reaction_id: 'dao-1', chain_id: 1 }, 'user-a', 1000),
            createLikeNotification(NotificationType.LikeDAO, { reaction_id: 'dao-1', chain_id: 1 }, 'user-b', 2000),
        ];
        // Legacy v1 shapes anchor on target_id instead (no chain on those rows).
        const legacyDao = [
            createLikeNotification(NotificationType.LikeDAO, { target_id: 'dao-2' }, 'user-a', 1000),
            createLikeNotification(NotificationType.LikeDAO, { target_id: 'dao-2' }, 'user-b', 2000),
        ];

        expect(aggregateLikeNotifications(bets)).toHaveLength(1);
        expect(aggregateLikeNotifications(dao)).toHaveLength(1);
        expect((aggregateLikeNotifications(dao)[0] as UnifiedNotification).data.users).toEqual([
            createUser('user-a'),
            createUser('user-b'),
        ]);
        expect(aggregateLikeNotifications(legacyDao)).toHaveLength(1);
    });

    test('never merges like rows without an anchor', () => {
        const rows = [
            createLikeNotification(NotificationType.LikeBets, {}, 'user-a', 1000),
            createLikeNotification(NotificationType.LikeBets, {}, 'user-b', 2000),
        ];

        expect(aggregateLikeNotifications(rows)).toHaveLength(2);
        expect((rows[0] as UnifiedNotification).data.users).toBeUndefined();
    });

    test('dedupes the same liker within one group', () => {
        const rows = [createSwapLike('0xhash', 1, 'user-a', 1000), createSwapLike('0xhash', 1, 'user-a', 2000)];

        const result = aggregateLikeNotifications(rows);

        expect(result).toHaveLength(1);
        expect((result[0] as LikeSwapNotification).data.users).toEqual([createUser('user-a')]);
        expect(result[0].timestamp).toBe(2000);
    });

    test('passes non-like and non-Firefly rows through untouched', () => {
        const follow = {
            source: Source.Lens,
            type: NotificationType.Follow,
            followers: [],
            timestamp: 1000,
            notificationId: 'follow',
        } as unknown as Notification;
        const fireflyCopy = createLikeNotification(NotificationType.Copy, { hash: '0x1' }, 'user-a', 1000);
        const swapLike = createSwapLike('0xhash', 1, 'user-a');

        const result = aggregateLikeNotifications([follow, fireflyCopy, swapLike]);

        expect(result).toHaveLength(3);
        expect(result[0]).toBe(follow);
        expect(result[1]).toBe(fireflyCopy);
    });
});
