// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { NotificationType, Source } from '@dimensiondev/enums';

import {
    PerpsNotificationItem,
    resolvePerpsNotificationDisplay,
} from '#/components/Notification/PerpsNotificationItem.js';
import type { PerpsNotification } from '#/providers/types/Firefly.js';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ prefetch: vi.fn(), push: mocks.push }),
}));
vi.mock('#/components/Notification/UnifiedNotificationItem.js', () => ({
    UnifiedNotificationBase: ({
        title,
        children,
        onClick,
    }: {
        title?: ReactNode;
        children?: ReactNode;
        onClick?: () => void;
    }) => createElement('div', { 'data-testid': 'perps-row', onClick }, title, children),
}));

function makeNotification(
    data: PerpsNotification['data'],
    type: PerpsNotification['type'] = NotificationType.PerpsFilled,
): PerpsNotification {
    return { source: Source.Firefly, type, data, timestamp: 1_731_400_000_000, notificationId: 'perps-1' };
}

function renderNotification(
    data: PerpsNotification['data'],
    type?: PerpsNotification['type'],
): ReturnType<typeof render> {
    return render(createElement(PerpsNotificationItem, { notification: makeNotification(data, type) }));
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('resolvePerpsNotificationDisplay', () => {
    test('reads post_body verbatim', () => {
        expect(
            resolvePerpsNotificationDisplay({ post_body: 'Your Sell order for 2.8 NEAR filled at $3.6.' }),
        ).toMatchObject({ body: 'Your Sell order for 2.8 NEAR filled at $3.6.' });
        expect(resolvePerpsNotificationDisplay({ post_body: '' })).toMatchObject({ body: null });
    });

    test('prefers coin for the display fallback, strips the -USDC suffix, and routes to the full pair', () => {
        expect(resolvePerpsNotificationDisplay({ coin: 'BTC-USDC' })).toMatchObject({
            coin: 'BTC',
            clickTarget: 'BTC-USDC',
        });
        expect(resolvePerpsNotificationDisplay({ symbol: 'ETH' })).toMatchObject({
            coin: 'ETH',
            clickTarget: 'ETH',
        });
    });

    test('degrades an empty payload to nulls', () => {
        expect(resolvePerpsNotificationDisplay({})).toEqual({
            coin: null,
            body: null,
            clickTarget: null,
        });
    });
});

describe('PerpsNotificationItem', () => {
    test('renders the raw post_body with a bold title, like the native apps', () => {
        renderNotification({ post_body: 'Your Sell order for 2.8 NEAR filled at $3.6.' });

        expect(screen.getByText('Order Filled').closest('span')?.className).toBe('font-bold');
        expect(screen.getByText('Your Sell order for 2.8 NEAR filled at $3.6.')).toBeTruthy();
    });

    test('falls back to the coin sentence when post_body is missing', () => {
        const filled = renderNotification({ coin: 'BTC-USDC' });
        expect(screen.getByText('Your BTC order was filled.')).toBeTruthy();
        filled.unmount();

        const tp = renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsTp);
        expect(screen.getByText('Take Profit Executed').closest('span')?.className).toBe('font-bold');
        expect(screen.getByText('Your BTC TP order was filled.')).toBeTruthy();
        tp.unmount();

        const sl = renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsSl);
        expect(screen.getByText('Stop Loss Triggered')).toBeTruthy();
        expect(screen.getByText('Your BTC SL order was triggered to protect your capital.')).toBeTruthy();
        sl.unmount();

        renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsLiquidated);
        expect(screen.getByText('Position Liquidated')).toBeTruthy();
        expect(screen.getByText('Your BTC position has been liquidated.')).toBeTruthy();
    });

    test('falls back to the bare filled sentence without a coin', () => {
        renderNotification({});
        expect(screen.getByText('Your order was filled.')).toBeTruthy();
    });

    test('renders the title alone when neither post_body nor coin is present on TP rows', () => {
        renderNotification({}, NotificationType.PerpsTp);
        expect(screen.getByText('Take Profit Executed')).toBeTruthy();
        expect(screen.queryByText('Your BTC TP order was filled.')).toBeNull();
    });

    test('clicking pushes the perps market page, also for a bare symbol, and does nothing without one', () => {
        const full = renderNotification({ coin: 'BTC-USDC', post_body: 'filled' });
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/perpetuals/BTC');
        full.unmount();

        const bare = renderNotification({ symbol: 'ETH', post_body: 'filled' });
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenLastCalledWith('/perpetuals/ETH');
        bare.unmount();

        renderNotification({ post_body: 'filled' });
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenCalledTimes(2);
    });
});
