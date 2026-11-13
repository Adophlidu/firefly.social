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
    test('prefers coin, strips the -USDC suffix, and routes to the full pair', () => {
        expect(resolvePerpsNotificationDisplay({ coin: 'BTC-USDC' })).toMatchObject({
            coin: 'BTC',
            clickTarget: 'BTC-USDC',
        });
    });

    test('falls back to a bare symbol for both the display coin and the click target', () => {
        expect(resolvePerpsNotificationDisplay({ symbol: 'ETH' })).toMatchObject({
            coin: 'ETH',
            clickTarget: 'ETH',
        });
    });

    test('reads size as the amount when amount is missing or empty', () => {
        expect(resolvePerpsNotificationDisplay({ amount: '', size: '1.25', symbol: 'SOL-USDC' })).toMatchObject({
            amount: '1.25',
        });
        expect(resolvePerpsNotificationDisplay({ size: '1.25' })).toMatchObject({ amount: '1.25' });
    });

    test('tries the price candidates in order', () => {
        expect(resolvePerpsNotificationDisplay({ price: '1', avg_price: '42000', avgPrice: '2' })).toMatchObject({
            price: '1',
        });
        expect(resolvePerpsNotificationDisplay({ price: '', avg_price: '42000', avgPrice: '2' })).toMatchObject({
            price: '42000',
        });
        expect(resolvePerpsNotificationDisplay({ avgPrice: '99' })).toMatchObject({ price: '99' });
        expect(resolvePerpsNotificationDisplay({ symbol: 'BTC' })).toMatchObject({ price: null });
    });

    test('passes the raw side through and degrades an empty payload to nulls', () => {
        expect(resolvePerpsNotificationDisplay({ side: 'B' })).toMatchObject({ rawSide: 'B' });
        expect(resolvePerpsNotificationDisplay({})).toEqual({
            coin: null,
            amount: null,
            price: null,
            rawSide: undefined,
            clickTarget: null,
        });
    });
});

describe('PerpsNotificationItem', () => {
    test('renders the full filled sentence with a localized side and a bold title', () => {
        renderNotification({
            coin: 'BTC-USDC',
            side: 'B',
            amount: '0.5',
            price: '43000',
        });

        expect(screen.getByText('Order Filled').closest('span')?.className).toBe('font-bold');
        expect(screen.getByText('Your Buy order for 0.5 BTC filled at $43000.')).toBeTruthy();
    });

    test('maps the sell spellings and capitalizes unknown sides', () => {
        const first = renderNotification({ coin: 'BTC-USDC', side: 'S', amount: '1', price: '2' });
        expect(screen.getByText('Your Sell order for 1 BTC filled at $2.')).toBeTruthy();
        first.unmount();

        const second = renderNotification({ coin: 'BTC-USDC', side: 'sell', amount: '1', price: '2' });
        expect(screen.getByText('Your Sell order for 1 BTC filled at $2.')).toBeTruthy();
        second.unmount();

        renderNotification({ coin: 'BTC-USDC', side: 'hold', amount: '1', price: '2' });
        expect(screen.getByText('Your Hold order for 1 BTC filled at $2.')).toBeTruthy();
    });

    test('reads avg_price when price is absent', () => {
        renderNotification({ coin: 'BTC-USDC', side: 'buy', amount: '0.5', avg_price: '43000' });
        expect(screen.getByText('Your Buy order for 0.5 BTC filled at $43000.')).toBeTruthy();
    });

    test('degrades the filled subtitle field by field', () => {
        const cases: Array<[PerpsNotification['data'], string]> = [
            [{ coin: 'BTC-USDC', amount: '0.5', price: '43000' }, 'Your order for 0.5 BTC filled at $43000.'],
            [{ coin: 'BTC-USDC', side: 'B', amount: '0.5' }, 'Your Buy order for 0.5 BTC filled.'],
            [{ coin: 'BTC-USDC', amount: '0.5' }, 'Your order for 0.5 BTC filled.'],
            [{ coin: 'BTC-USDC' }, 'Your BTC order was filled.'],
            [{}, 'Your order was filled.'],
        ];
        for (const [data, expected] of cases) {
            const view = renderNotification(data);
            expect(screen.getByText(expected)).toBeTruthy();
            view.unmount();
        }
    });

    test('keeps the TP, SL and liquidated sentences', () => {
        const tp = renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsTp);
        expect(screen.getByText('Take Profit Executed').closest('span')?.className).toBe('font-bold');
        expect(screen.getByText('Your BTC TP order was filled.')).toBeTruthy();
        tp.unmount();

        const sl = renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsSl);
        expect(screen.getByText('Your BTC SL order was triggered to protect your capital.')).toBeTruthy();
        sl.unmount();

        renderNotification({ coin: 'BTC-USDC' }, NotificationType.PerpsLiquidated);
        expect(screen.getByText('Position Liquidated')).toBeTruthy();
        expect(screen.getByText('Your BTC position has been liquidated.')).toBeTruthy();
    });

    test('clicking pushes the perps market page, also for a bare symbol, and does nothing without one', () => {
        const full = renderNotification({ coin: 'BTC-USDC', side: 'B', amount: '0.5', price: '43000' });
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenCalledExactlyOnceWith('/perpetuals/BTC');
        full.unmount();

        const bare = renderNotification({ symbol: 'ETH' });
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenLastCalledWith('/perpetuals/ETH');
        bare.unmount();

        renderNotification({});
        fireEvent.click(screen.getByTestId('perps-row'));
        expect(mocks.push).toHaveBeenCalledTimes(2);
    });
});
