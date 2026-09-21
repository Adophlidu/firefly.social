import { NotificationTab } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { parseOldNotification } from '#/helpers/parseOldNotification.js';

describe('parseOldNotification', () => {
    test('keeps Lens and Farcaster on their tabs', () => {
        expect(parseOldNotification(new URL('https://firefly.social/notifications?source=lens'))).toEqual({
            source: NotificationTab.Lens,
        });
        expect(parseOldNotification(new URL('https://firefly.social/notifications?source=farcaster'))).toEqual({
            source: NotificationTab.Farcaster,
        });
    });

    test('falls back to the All tab for X, Bluesky and unknown sources', () => {
        expect(parseOldNotification(new URL('https://firefly.social/notifications?source=x'))).toEqual({
            source: NotificationTab.All,
        });
        expect(parseOldNotification(new URL('https://firefly.social/notifications?source=bsky'))).toEqual({
            source: NotificationTab.All,
        });
        expect(parseOldNotification(new URL('https://firefly.social/notifications?source=garbage'))).toEqual({
            source: NotificationTab.All,
        });
    });

    test('defaults to the All tab when no source param exists', () => {
        expect(parseOldNotification(new URL('https://firefly.social/notifications'))).toEqual({
            source: NotificationTab.All,
        });
    });

    test('returns null off the notifications route', () => {
        expect(parseOldNotification(new URL('https://firefly.social/posts?source=lens'))).toBeNull();
        expect(parseOldNotification(new URL('https://firefly.social/'))).toBeNull();
    });
});
