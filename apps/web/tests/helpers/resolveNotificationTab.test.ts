import { NotificationSourceType, NotificationTab, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    resolveNotificationSocialSource,
    resolveNotificationSourceTab,
    resolveNotificationTabFromSegment,
} from '#/helpers/resolveNotificationTab.js';

describe('resolveNotificationTabFromSegment', () => {
    test('resolves every rendered tab segment', () => {
        expect(resolveNotificationTabFromSegment('all')).toBe(NotificationTab.All);
        expect(resolveNotificationTabFromSegment('system-alerts')).toBe(NotificationTab.SystemAlerts);
        expect(resolveNotificationTabFromSegment('mentions')).toBe(NotificationTab.Mentions);
        expect(resolveNotificationTabFromSegment('interactions')).toBe(NotificationTab.Interactions);
        expect(resolveNotificationTabFromSegment('lens')).toBe(NotificationTab.Lens);
        expect(resolveNotificationTabFromSegment('farcaster')).toBe(NotificationTab.Farcaster);
    });

    test('returns null for the removed protocol segments', () => {
        expect(resolveNotificationTabFromSegment('x')).toBeNull();
        expect(resolveNotificationTabFromSegment('bsky')).toBeNull();
        expect(resolveNotificationTabFromSegment('twitter')).toBeNull();
    });

    test('returns null for the deferred trading segment and unknown segments', () => {
        expect(resolveNotificationTabFromSegment('trading')).toBeNull();
        expect(resolveNotificationTabFromSegment('garbage')).toBeNull();
    });
});

describe('resolveNotificationSourceTab', () => {
    test('routes tips and schedule markers to the System Alerts tab', () => {
        expect(resolveNotificationSourceTab(NotificationSourceType.Tips)).toBe(NotificationTab.SystemAlerts);
        expect(resolveNotificationSourceTab(NotificationSourceType.Schedule)).toBe(NotificationTab.SystemAlerts);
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

describe('resolveNotificationSocialSource', () => {
    test('maps the protocol tabs back to their social source', () => {
        expect(resolveNotificationSocialSource(NotificationTab.Lens)).toBe(Source.Lens);
        expect(resolveNotificationSocialSource(NotificationTab.Farcaster)).toBe(Source.Farcaster);
    });

    test('behavior-based tabs have no social source', () => {
        expect(resolveNotificationSocialSource(NotificationTab.All)).toBeNull();
        expect(resolveNotificationSocialSource(NotificationTab.Mentions)).toBeNull();
    });
});
