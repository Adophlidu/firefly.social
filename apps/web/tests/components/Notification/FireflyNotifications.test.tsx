// @vitest-environment jsdom

import { NotificationTab, NotificationType, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { FireflyNotifications } from '#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/FireflyNotifications.js';
import { formatUnifiedNotificationRow } from '#/providers/firefly/formatUnifiedNotificationRow.js';
import type { Notification } from '#/providers/types/SocialMedia.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

const mocks = vi.hoisted(() => ({
    getUnifiedNotifications: vi.fn(),
    getTipsNotifications: vi.fn(),
    getScheduleNotifications: vi.fn(),
}));

vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfilesAll: () => ({}),
}));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => true,
}));
vi.mock('#/hooks/useNotificationSocialSources.js', () => ({
    useNotificationSocialSources: () => [],
}));
vi.mock('#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/getNotificationItemContent.js', () => ({
    getNotificationItemContent: vi.fn(),
}));
vi.mock('#/app/[locale]/(normal)/(tabs)/notifications/[source]/pages/updateNotificationReadStatus.js', () => ({
    updateNotificationReadStatus: vi.fn(),
}));
vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: vi.fn(),
}));
vi.mock('#/providers/firefly/endpoint/getUnifiedNotifications.js', () => ({
    getUnifiedNotifications: (...args: unknown[]) => mocks.getUnifiedNotifications(...args),
}));
vi.mock('#/providers/firefly/endpoint/getTipsNotifications.js', () => ({
    getTipsNotifications: (...args: unknown[]) => mocks.getTipsNotifications(...args),
}));
vi.mock('#/providers/firefly/endpoint/getScheduleNotifications.js', () => ({
    getScheduleNotifications: (...args: unknown[]) => mocks.getScheduleNotifications(...args),
}));
vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: ({ queryResult }: { queryResult: { data?: Notification[] } }) =>
        createElement(
            'div',
            { 'data-testid': 'notification-list' },
            (queryResult.data ?? []).map((item) =>
                createElement(
                    'div',
                    { key: item.notificationId, 'data-testid': `row-${item.notificationId}` },
                    item.notificationId,
                ),
            ),
        ),
}));

function renderTab(tab: NotificationTab) {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    return render(
        createElement(QueryClientProvider, { client: queryClient }, createElement(FireflyNotifications, { tab })),
    );
}

beforeEach(() => {
    useNotificationStateStore.getState().setTypes(NotificationTab.All, []);
    useNotificationStateStore.getState().setTypes(NotificationTab.Firefly, []);
    mocks.getTipsNotifications.mockResolvedValue(createPageable([], createIndicator()));
    mocks.getScheduleNotifications.mockResolvedValue(createPageable([], createIndicator()));
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('FireflyNotifications', () => {
    test('queries and keeps both reward and announcement rows on the Firefly tab', async () => {
        const reward = formatUnifiedNotificationRow({
            notificationId: 'reward:daily-1',
            mainType: 'reward',
            subType: 'reward_daily',
            title: '🎁 Daily check-in reward received!',
            post_body: 'Your $4.00 daily reward has arrived. Check your wallet!',
            created_at: '2026-12-12T03:00:00Z',
        })!;
        const announcement = formatUnifiedNotificationRow({
            notificationId: 'announcement:restored-1',
            mainType: 'announcement',
            subType: 'announcement',
            title: '🔥Firefly Services Fully Restored',
            post_body: 'Firefly is back now.',
            link_url: 'https://firefly.social/event/firefly-is-back',
            created_at: '2026-12-08T03:00:00Z',
        })!;

        mocks.getUnifiedNotifications.mockResolvedValue(createPageable([reward, announcement], createIndicator()));

        renderTab(NotificationTab.Firefly);

        await waitFor(() => {
            expect(screen.getByTestId('row-reward:daily-1')).toBeTruthy();
            expect(screen.getByTestId('row-announcement:restored-1')).toBeTruthy();
        });

        expect(mocks.getUnifiedNotifications).toHaveBeenCalledWith(
            expect.objectContaining({
                mainTypes: ['reward', 'rank_reward', 'polymarket_reward', 'announcement'],
            }),
            expect.anything(),
        );
    });

    test('filtering All by Announcement keeps genuine announcements and excludes unknown fallback rows', async () => {
        useNotificationStateStore.getState().setTypes(NotificationTab.All, [NotificationType.Announcement]);

        const announcement = formatUnifiedNotificationRow({
            notificationId: 'announcement:restored-1',
            mainType: 'announcement',
            subType: 'announcement',
            title: '🔥Firefly Services Fully Restored',
            post_body: 'Firefly is back now.',
            created_at: '2026-12-08T03:00:00Z',
        })!;
        const unknownFallback = formatUnifiedNotificationRow({
            notificationId: 'unknown:future-1',
            mainType: 'future_type',
            subType: 'future_type',
            title: 'Future system event',
            post_body: 'Body text',
            created_at: '2026-12-09T03:00:00Z',
        })!;
        const reward: Notification = {
            source: Source.Firefly,
            notificationId: 'reward:daily-1',
            type: NotificationType.PredictionReward,
            data: { title: '🎁 Daily check-in reward received!' },
            timestamp: Date.now(),
        };

        mocks.getUnifiedNotifications.mockResolvedValue(
            createPageable([unknownFallback, announcement, reward], createIndicator()),
        );

        renderTab(NotificationTab.All);

        await waitFor(() => {
            expect(screen.getByTestId('row-announcement:restored-1')).toBeTruthy();
        });
        expect(screen.queryByTestId('row-unknown:future-1')).toBeNull();
        expect(screen.queryByTestId('row-reward:daily-1')).toBeNull();
    });
});
