import {
    NOTIFICATION_TAB_SOCIAL_TYPES,
    NOTIFICATION_TAB_V2_QUERIES,
    SOCIAL_NOTIFICATION_TYPES,
    SORTED_NOTIFICATION_TABS,
} from '@dimensiondev/constants/computed';
import { NotificationTab, NotificationType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE,
    resolveUnifiedNotificationType,
} from '#/helpers/resolveUnifiedNotificationType.js';
import { NotificationType as FireflyNotificationType } from '#/providers/types/Firefly.js';

describe('resolveUnifiedNotificationType', () => {
    test('maps farcaster subTypes back to the numeric hub types', () => {
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.likes).toBe(FireflyNotificationType.CastBeLiked);
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.recasts).toBe(FireflyNotificationType.CastBeRecasted);
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.reply).toBe(FireflyNotificationType.CastBeReplied);
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.follows).toBe(FireflyNotificationType.BeFollowed);
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.mention).toBe(FireflyNotificationType.BeMentioned);
        expect(FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE.quote).toBe(FireflyNotificationType.BeQuoted);

        expect(resolveUnifiedNotificationType('farcaster', 'likes')).toEqual({
            kind: 'farcaster',
            notificationType: FireflyNotificationType.CastBeLiked,
        });
    });

    test('maps lens subTypes to social notification types', () => {
        expect(resolveUnifiedNotificationType('lens', 'follows')).toEqual({
            kind: 'lens',
            type: NotificationType.Follow,
        });
        expect(resolveUnifiedNotificationType('lens', 'comment')).toEqual({
            kind: 'lens',
            type: NotificationType.Comment,
        });
    });

    test('maps the business main types', () => {
        expect(resolveUnifiedNotificationType('copyTrade', 'copy')).toEqual({
            kind: 'firefly',
            type: NotificationType.Copy,
        });
        expect(resolveUnifiedNotificationType('copy', 'copy')).toEqual({
            kind: 'firefly',
            type: NotificationType.Copy,
        });
        expect(resolveUnifiedNotificationType('like', 'like_swap')).toEqual({
            kind: 'firefly',
            type: NotificationType.LikeSwap,
        });
        expect(resolveUnifiedNotificationType('quote', 'quote')).toEqual({ kind: 'swapQuote' });
        expect(resolveUnifiedNotificationType('rank_reward', 'rank_reward')).toEqual({
            kind: 'firefly',
            type: NotificationType.PredictionReward,
        });
        // The iOS app queries both aliases; keep them aligned.
        expect(resolveUnifiedNotificationType('polymarket_reward', 'polymarket_reward')).toEqual({
            kind: 'firefly',
            type: NotificationType.PredictionReward,
        });
        expect(resolveUnifiedNotificationType('perps_filled', 'perps_filled')).toEqual({
            kind: 'firefly',
            type: NotificationType.PerpsFilled,
        });
        expect(resolveUnifiedNotificationType('perps_liquidated', 'perps_liquidated')).toEqual({
            kind: 'firefly',
            type: NotificationType.PerpsLiquidated,
        });
        expect(resolveUnifiedNotificationType('perps_sl', 'perps_sl')).toEqual({
            kind: 'firefly',
            type: NotificationType.PerpsSl,
        });
        expect(resolveUnifiedNotificationType('perps_tp', 'perps_tp')).toEqual({
            kind: 'firefly',
            type: NotificationType.PerpsTp,
        });
    });

    test('returns null for unknown or untabbed types', () => {
        expect(resolveUnifiedNotificationType('swaps', 'swaps')).toBeNull();
        expect(resolveUnifiedNotificationType('tokens', 'change')).toBeNull();
        expect(resolveUnifiedNotificationType('farcaster', 'collect')).toBeNull();
        expect(resolveUnifiedNotificationType('lens', 'collect')).toBeNull();
        expect(resolveUnifiedNotificationType('perps_near_liq', 'perps_near_liq')).toBeNull();
        expect(resolveUnifiedNotificationType('brand_new', 'brand_new')).toBeNull();
    });
});

describe('NOTIFICATION_TAB_V2_QUERIES', () => {
    test('covers every rendered tab', () => {
        for (const tab of SORTED_NOTIFICATION_TABS) {
            // Lens is the exception: the backend never writes v2 lens rows,
            // so the Lens tab merges the direct Lens provider instead.
            if (tab === NotificationTab.Lens) {
                expect(NOTIFICATION_TAB_V2_QUERIES[tab]).toEqual([]);
                continue;
            }
            expect(NOTIFICATION_TAB_V2_QUERIES[tab].length).toBeGreaterThan(0);
        }
    });

    test('All requests an explicit union that excludes the untabbed types', () => {
        const mainTypes = NOTIFICATION_TAB_V2_QUERIES[NotificationTab.All][0].mainTypes;
        expect(mainTypes).toContain('copyTrade');
        expect(mainTypes).toContain('rank_reward');
        expect(mainTypes).toContain('polymarket_reward');
        expect(mainTypes).not.toContain('swaps');
        expect(mainTypes).not.toContain('tokens');
        // Tips and schedule keep coming from their v1 endpoints.
        expect(mainTypes).not.toContain('token_tips');
        expect(mainTypes).not.toContain('schedule_posts');
        // The backend always excludes lens rows from v2.
        expect(mainTypes).not.toContain('lens');
    });

    test('Me splits into two sources to avoid the mainTypes×subTypes cross-product', () => {
        const [social, quote] = NOTIFICATION_TAB_V2_QUERIES[NotificationTab.Me];
        expect(social.mainTypes).toEqual(['farcaster']);
        expect(social.subTypes).toEqual(['reply', 'comment', 'mention', 'quote']);
        expect(quote.mainTypes).toEqual(['quote']);
        expect(quote.subTypes).toBeUndefined();
    });

    test('Reactions covers both like shapes', () => {
        const [, likes] = NOTIFICATION_TAB_V2_QUERIES[NotificationTab.Reactions];
        expect(likes.mainTypes).toEqual(expect.arrayContaining(['like', 'like_matters', 'like_bets', 'like_dao']));
    });

    test('protocol tabs query their own main type only, and lens never reaches v2', () => {
        // The backend always excludes lens rows; the Lens tab merges the
        // direct Lens provider instead of issuing a dead v2 query.
        expect(NOTIFICATION_TAB_V2_QUERIES[NotificationTab.Lens]).toEqual([]);
        expect(NOTIFICATION_TAB_V2_QUERIES[NotificationTab.Farcaster]).toEqual([{ mainTypes: ['farcaster'] }]);
        // Both reward aliases, iOS-aligned.
        expect(NOTIFICATION_TAB_V2_QUERIES[NotificationTab.Firefly]).toEqual([
            { mainTypes: ['rank_reward', 'polymarket_reward'] },
        ]);
    });

    test('only All, Me, Reactions and Lens merge social providers', () => {
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.All].length).toBeGreaterThan(0);
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Me]).toEqual([
            NotificationType.Comment,
            NotificationType.Quote,
            NotificationType.Mention,
        ]);
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Reactions]).toEqual([
            NotificationType.Reaction,
            NotificationType.Mirror,
            NotificationType.Follow,
            NotificationType.Act,
        ]);
        // The backend writes no v2 lens rows: the Lens tab merges the direct
        // Lens provider instead, so every social type stays available there.
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Lens]).toEqual(SOCIAL_NOTIFICATION_TYPES);
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Firefly]).toEqual([]);
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Trades]).toEqual([]);
        expect(NOTIFICATION_TAB_SOCIAL_TYPES[NotificationTab.Farcaster]).toEqual([]);
    });
});
