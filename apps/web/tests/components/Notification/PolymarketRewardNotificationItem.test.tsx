// @vitest-environment jsdom

import { NotificationType, Source } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { PolymarketRewardNotificationItem } from '#/components/Notification/PolymarketRewardNotificationItem.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import type { PolymarketRewardNotification } from '#/providers/types/Firefly.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

vi.mock('#/components/TimeStampFormatter.js', () => ({
    TimestampFormatter: ({ time }: { time: number }) => createElement('span', { 'data-testid': 'timestamp' }, time),
}));

function makeRewardNotification(data: PolymarketRewardNotification['data']): PolymarketRewardNotification {
    return {
        source: Source.Firefly,
        type: NotificationType.PredictionReward,
        data,
        timestamp: 1_765_500_000_000,
        notificationId: 'reward-1',
    };
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('PolymarketRewardNotificationItem', () => {
    test('renders pre-formatted title and post_body from v2 reward rows', () => {
        render(
            createElement(PolymarketRewardNotificationItem, {
                notification: makeRewardNotification({
                    title: '🎁 Daily check-in reward received!',
                    post_body: 'Your $4.00 daily reward has arrived. Check your wallet!',
                }),
            }),
        );

        expect(screen.getByText('🎁 Daily check-in reward received!')).toBeTruthy();
        expect(screen.getByText('Your $4.00 daily reward has arrived. Check your wallet!')).toBeTruthy();
        expect(screen.queryByText('Firefly Rewards')).toBeNull();
    });

    test('falls back to Firefly Rewards and formatted amount sentence when title/post_body are absent', () => {
        render(
            createElement(PolymarketRewardNotificationItem, {
                notification: makeRewardNotification({
                    record_type: 'polymarket_activity_rank_reward',
                    amount_usd: 1.5,
                }),
            }),
        );

        expect(screen.getByText('Firefly Rewards')).toBeTruthy();
        expect(screen.getByText('$1.50')).toBeTruthy();
    });

    test('opens the wallet iframe at Prediction trading activities when clicked', async () => {
        const requestSpy = vi.spyOn(iframeBridgeProvider, 'request').mockResolvedValue(undefined as never);
        useFireflyWalletStore.setState({ isAuthorized: true });
        useGlobalState.setState({ fireflyWalletIsOpen: false });

        render(
            createElement(PolymarketRewardNotificationItem, {
                notification: makeRewardNotification({
                    title: '🎁 Daily check-in reward received!',
                    post_body: 'Your $4.00 daily reward has arrived. Check your wallet!',
                }),
            }),
        );

        fireEvent.click(screen.getByText('🎁 Daily check-in reward received!'));

        await waitFor(() => {
            expect(requestSpy).toHaveBeenCalledWith(
                IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE,
                { path: '/bet/history?tab=trading-activities' },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            );
        });
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
    });
});
