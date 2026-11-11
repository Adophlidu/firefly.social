import { NotificationSourceType, NotificationTab } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    NOTIFICATION_TAB_LEGACY_SEGMENTS,
    resolveNotificationSourceTab,
    resolveNotificationTabFromSegment,
} from '#/helpers/resolveNotificationTab.js';

describe('resolveNotificationTabFromSegment', () => {
    test('resolves every rendered tab segment', () => {
        expect(resolveNotificationTabFromSegment('all')).toBe(NotificationTab.All);
        expect(resolveNotificationTabFromSegment('me')).toBe(NotificationTab.Me);
        expect(resolveNotificationTabFromSegment('reactions')).toBe(NotificationTab.Reactions);
        expect(resolveNotificationTabFromSegment('firefly')).toBe(NotificationTab.Firefly);
        expect(resolveNotificationTabFromSegment('trades')).toBe(NotificationTab.Trades);
        expect(resolveNotificationTabFromSegment('lens')).toBe(NotificationTab.Lens);
        expect(resolveNotificationTabFromSegment('farcaster')).toBe(NotificationTab.Farcaster);
    });

    test('returns null for the removed protocol segments', () => {
        expect(resolveNotificationTabFromSegment('x')).toBeNull();
        expect(resolveNotificationTabFromSegment('bsky')).toBeNull();
        expect(resolveNotificationTabFromSegment('twitter')).toBeNull();
    });

    test('returns null for the retired behavior segments and unknown segments', () => {
        expect(resolveNotificationTabFromSegment('system-alerts')).toBeNull();
        expect(resolveNotificationTabFromSegment('mentions')).toBeNull();
        expect(resolveNotificationTabFromSegment('interactions')).toBeNull();
        expect(resolveNotificationTabFromSegment('trading')).toBeNull();
        expect(resolveNotificationTabFromSegment('garbage')).toBeNull();
    });
});

describe('NOTIFICATION_TAB_LEGACY_SEGMENTS', () => {
    test('redirects every removed segment to its replacement tab', () => {
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS['system-alerts']).toBe(NotificationTab.Firefly);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.mentions).toBe(NotificationTab.Me);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.interactions).toBe(NotificationTab.Reactions);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.trading).toBe(NotificationTab.Trades);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.x).toBe(NotificationTab.All);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.bsky).toBe(NotificationTab.All);
        expect(NOTIFICATION_TAB_LEGACY_SEGMENTS.twitter).toBe(NotificationTab.All);
    });
});

describe('resolveNotificationSourceTab', () => {
    test('routes tips and schedule markers to the Firefly tab', () => {
        expect(resolveNotificationSourceTab(NotificationSourceType.Tips)).toBe(NotificationTab.Firefly);
        expect(resolveNotificationSourceTab(NotificationSourceType.Schedule)).toBe(NotificationTab.Firefly);
    });

    test('keeps protocol markers on their protocol tab', () => {
        expect(resolveNotificationSourceTab(NotificationSourceType.Lens)).toBe(NotificationTab.Lens);
        expect(resolveNotificationSourceTab(NotificationSourceType.Farcaster)).toBe(NotificationTab.Farcaster);
    });

    test('routes X and Bluesky markers to the merged All tab', () => {
        expect(resolveNotificationSourceTab(NotificationSourceType.X)).toBe(NotificationTab.All);
        expect(resolveNotificationSourceTab(NotificationSourceType.Bsky)).toBe(NotificationTab.All);
    });
});
