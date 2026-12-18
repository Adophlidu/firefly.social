import { NotificationType, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { formatUnifiedNotificationRow } from '#/providers/firefly/formatUnifiedNotificationRow.js';
import type { V2NotificationRow } from '#/providers/types/Firefly.js';

describe('formatUnifiedNotificationRow', () => {
    test('formats a Confluence-shaped rank_reward row', () => {
        const row: V2NotificationRow = {
            mainType: 'rank_reward',
            subType: 'rank_reward',
            record_type: 'polymarket_activity_rank_reward',
            amount_usd: 0.2,
            biz_id: 'biz-1',
            created_at: '2026-08-19T00:00:00.000Z',
        };

        const formatted = formatUnifiedNotificationRow(row);

        expect(formatted).toMatchObject({
            type: NotificationType.PredictionReward,
            // biz_id is the stable dedup id when the row carries one.
            notificationId: 'biz-1',
            data: { record_type: 'polymarket_activity_rank_reward' },
        });
        expect(formatted?.timestamp).toBe(new Date('2026-08-19T00:00:00.000Z').getTime());
    });

    test('still formats a rank_reward row without record_type', () => {
        // FW-8395: rows the producer writes without record_type must render
        // degraded, not be dropped.
        const row: V2NotificationRow = {
            mainType: 'rank_reward',
            subType: 'rank_reward',
            amount_usd: 0.17,
            biz_id: 'biz-2',
            event_time: 1762920000,
        };

        const formatted = formatUnifiedNotificationRow(row);

        expect(formatted).not.toBeNull();
        expect(formatted?.type).toBe(NotificationType.PredictionReward);
        expect(formatted?.notificationId).toBe('biz-2');
    });

    test('resolves the polymarket_reward alias', () => {
        const row: V2NotificationRow = {
            mainType: 'polymarket_reward',
            subType: 'polymarket_reward',
            record_type: 'polymarket_activity_rank_reward',
            amount_usd: 0.2,
            biz_id: 'biz-3',
        };

        const formatted = formatUnifiedNotificationRow(row);

        expect(formatted?.type).toBe(NotificationType.PredictionReward);
        expect(formatted?.notificationId).toBe('biz-3');
    });

    test('formats a v2 reward row with title and post_body as PredictionReward instead of unknown fallback', () => {
        const row: V2NotificationRow = {
            mainType: 'reward',
            subType: 'reward_daily',
            title: '🎁 Daily check-in reward received!',
            post_body: 'Your $4.00 daily reward has arrived. Check your wallet!',
            created_at: '2026-12-12T03:00:00Z',
        };

        const formatted = formatUnifiedNotificationRow(row);

        expect(formatted).toMatchObject({
            source: Source.Firefly,
            type: NotificationType.PredictionReward,
            data: {
                title: '🎁 Daily check-in reward received!',
                post_body: 'Your $4.00 daily reward has arrived. Check your wallet!',
            },
            timestamp: new Date('2026-12-12T03:00:00Z').getTime(),
        });
    });

    test('resolves the timestamp and id from the bare reward fields', () => {
        // No created_at, no biz_id: event_time is seconds and the id composes
        // from the type pair.
        const row: V2NotificationRow = {
            mainType: 'rank_reward',
            subType: 'rank_reward',
            event_time: 1762920000,
        };

        const formatted = formatUnifiedNotificationRow(row);

        expect(formatted?.timestamp).toBe(1762920000000);
        expect(formatted?.notificationId).toBe(`rank_reward-rank_reward-1762920000000-`);
    });
    test('formats an announcement row', () => {
        const row: V2NotificationRow = {
            notificationId: 'announcement:service-update-2026-12',
            mainType: 'announcement',
            subType: 'announcement',
            title: 'Firefly 服务公告',
            post_body: '查看本次服务更新详情 https://firefly.social/example',
            link_url: 'https://firefly.social/example',
            created_at: '2026-12-07T03:00:00Z',
        };

        expect(formatUnifiedNotificationRow(row)).toEqual({
            source: Source.Firefly,
            notificationId: 'announcement:service-update-2026-12',
            type: NotificationType.Announcement,
            data: {
                variant: 'announcement',
                title: 'Firefly 服务公告',
                body: '查看本次服务更新详情 https://firefly.social/example',
                linkUrl: 'https://firefly.social/example',
            },
            timestamp: new Date('2026-12-07T03:00:00Z').getTime(),
        });
    });

    test('shows an unknown type through its title and body', () => {
        const formatted = formatUnifiedNotificationRow({
            mainType: 'brand_new',
            subType: 'brand_new',
            post_body: 'Something new happened',
            created_at: '2026-12-07T03:00:00Z',
        });

        expect(formatted?.type).toBe(NotificationType.Announcement);
        expect(formatted).toMatchObject({
            data: { variant: 'fallback', title: undefined, body: 'Something new happened' },
        });
    });

    test('drops an unknown type with neither title nor body', () => {
        expect(formatUnifiedNotificationRow({ mainType: 'brand_new', subType: 'brand_new', title: '  ' })).toBeNull();
    });

    test('keeps only http(s) link urls', () => {
        const formatted = formatUnifiedNotificationRow({
            mainType: 'announcement',
            subType: 'announcement',
            title: 'Hi',
            link_url: 'javascript:alert(1)',
        });

        expect(formatted).toMatchObject({ data: { linkUrl: undefined } });
    });

    test('drops the types web skips on purpose', () => {
        // Tips and schedule posts render from their v1 endpoints; swaps/tokens
        // have no renderer. A title must not pull them into the fallback.
        for (const mainType of ['token_tips', 'schedule_posts', 'swaps', 'tokens']) {
            expect(
                formatUnifiedNotificationRow({ mainType, subType: mainType, title: 'x', tx_hash: '0x1' }),
            ).toBeNull();
        }
    });
});
