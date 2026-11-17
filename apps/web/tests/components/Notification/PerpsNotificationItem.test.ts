// @vitest-environment jsdom

import { fireEvent, render } from '@testing-library/react';
import { NotificationType, Source } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PerpsNotification } from '#/providers/types/Firefly.js';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('#/components/Notification/UnifiedNotificationItem.js', () => ({
    UnifiedNotificationBase: ({
        children,
        onClick,
        isClickable,
    }: {
        children?: ReactNode;
        onClick?: () => void;
        isClickable?: boolean;
    }) => createElement('div', { 'data-testid': 'row', 'data-clickable': String(isClickable), onClick }, children),
}));

import { PerpsNotificationItem } from '#/components/Notification/PerpsNotificationItem.js';

function perpsNotification(data: PerpsNotification['data']): PerpsNotification {
    return {
        source: Source.Firefly,
        type: NotificationType.PerpsFilled,
        data,
        timestamp: 1,
        notificationId: 'notification',
    };
}

function getRow() {
    return document.querySelector<HTMLDivElement>('[data-testid="row"]')!;
}

describe('PerpsNotificationItem click target', () => {
    beforeEach(() => {
        mocks.push.mockClear();
    });

    it('is clickable with a bare symbol and routes to the perps market', () => {
        const view = render(
            createElement(PerpsNotificationItem, { notification: perpsNotification({ symbol: 'BTC' }) }),
        );

        expect(getRow().dataset.clickable).toBe('true');
        fireEvent.click(getRow());
        expect(mocks.push).toHaveBeenCalledWith('/perpetuals/BTC');
        view.unmount();
    });

    it('routes a full market pair to the same market path', () => {
        const view = render(
            createElement(PerpsNotificationItem, {
                notification: perpsNotification({ coin: 'ETH-USDC' }),
            }),
        );

        expect(getRow().dataset.clickable).toBe('true');
        fireEvent.click(getRow());
        expect(mocks.push).toHaveBeenCalledWith('/perpetuals/ETH');
        view.unmount();
    });

    it('stays non-clickable without coin or symbol', () => {
        const view = render(createElement(PerpsNotificationItem, { notification: perpsNotification({}) }));

        expect(getRow().dataset.clickable).toBe('false');
        expect(mocks.push).not.toHaveBeenCalled();
        view.unmount();
    });

    it('routes a live row through location_url, keeping its query', () => {
        const view = render(
            createElement(PerpsNotificationItem, {
                notification: perpsNotification({
                    post_body: 'Your Sell order for 2.8 NEAR filled at $3.6.',
                    location_url: 'https://staging.firefly.social/perpetuals/NEAR?accountTab=positions',
                }),
            }),
        );

        expect(getRow().dataset.clickable).toBe('true');
        fireEvent.click(getRow());
        expect(mocks.push).toHaveBeenCalledWith('/perpetuals/NEAR?accountTab=positions');
        view.unmount();
    });
});
