// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { NotificationType, Source } from '@dimensiondev/enums';

import { CopyTradeNotificationItem } from '#/components/Notification/CopyTradeNotificationItem.js';
import type { CopyTradeNotification, FireflyNotificationUser } from '#/providers/types/Firefly.js';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ prefetch: vi.fn(), push: mocks.push }),
}));
vi.mock('#/components/Notification/UnifiedNotificationItem.js', () => ({
    UnifiedNotificationBase: ({ user }: { user?: FireflyNotificationUser }) =>
        createElement('div', { 'data-testid': 'copy-row' }, user?.avatar ?? 'NO-AVATAR'),
}));

function makeNotification(user: FireflyNotificationUser): CopyTradeNotification {
    return {
        source: Source.Firefly,
        type: NotificationType.Copy,
        data: { user, created_at: '2026-11-16T15:58:32Z' } as CopyTradeNotification['data'],
        timestamp: 1_731_400_000_000,
        notificationId: 'copy-1',
    };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('CopyTradeNotificationItem', () => {
    test('falls back to the stamp service when the producer left the avatar empty', () => {
        render(
            createElement(CopyTradeNotificationItem, {
                notification: makeNotification({
                    _id: 5861,
                    account_id: '3044260605',
                    display_name: '0xWeb3AI',
                    avatar: '',
                }),
            }),
        );
        // The stamp route serves the real photo when the account has one and
        // a generated avatar otherwise — the same fallback the native apps use.
        expect(screen.getByTestId('copy-row').textContent).toContain('/avatar/firefly/3044260605');
    });

    test('keeps the producer-supplied avatar', () => {
        render(
            createElement(CopyTradeNotificationItem, {
                notification: makeNotification({
                    _id: 5861,
                    account_id: '3044260605',
                    display_name: '0xWeb3AI',
                    avatar: 'https://media.firefly.land/a.png',
                }),
            }),
        );
        expect(screen.getByTestId('copy-row').textContent).toBe('https://media.firefly.land/a.png');
    });
});
