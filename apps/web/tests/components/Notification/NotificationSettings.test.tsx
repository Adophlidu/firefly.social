// @vitest-environment jsdom

import { NotificationTab, NotificationType } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NotificationSettings } from '#/components/Notification/NotificationSettings.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

vi.mock('#/components/FilterPopover.js', () => ({
    FilterPopover: ({
        children,
    }: {
        children: ReactNode | ((ctx: { open: boolean; close: () => void }) => ReactNode);
    }) =>
        createElement(
            'div',
            { 'data-testid': 'filter-popover' },
            typeof children === 'function' ? children({ open: true, close: () => {} }) : children,
        ),
}));

vi.mock('#/providers/telemetry/captureFilterTabEvent.js', () => ({
    captureQualityFilterOffEvent: vi.fn(),
    captureTypeFilterClickEvent: vi.fn(),
}));

beforeEach(() => {
    useNotificationStateStore.getState().setTypes(NotificationTab.All, []);
    useNotificationStateStore.getState().setTypes(NotificationTab.Firefly, []);
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('NotificationSettings', () => {
    test('lists Tip, Schedule, Rewards, and Announcement on the Firefly tab and updates selected types', () => {
        render(createElement(NotificationSettings, { tab: NotificationTab.Firefly }));

        expect(screen.getByText('Tip')).toBeTruthy();
        expect(screen.getByText('Schedule')).toBeTruthy();
        expect(screen.getByText('Rewards')).toBeTruthy();
        expect(screen.getByText('Announcement')).toBeTruthy();

        fireEvent.click(screen.getByText('Announcement'));
        expect(useNotificationStateStore.getState()[NotificationTab.Firefly].types).toEqual([
            NotificationType.Announcement,
        ]);

        fireEvent.click(screen.getByText('Rewards'));
        expect(useNotificationStateStore.getState()[NotificationTab.Firefly].types).toEqual([
            NotificationType.PredictionReward,
            NotificationType.Announcement,
        ]);
    });

    test('includes Announcement in the All tab filter options', () => {
        render(createElement(NotificationSettings, { tab: NotificationTab.All }));

        expect(screen.getByText('Rewards')).toBeTruthy();
        expect(screen.getByText('Announcement')).toBeTruthy();

        fireEvent.click(screen.getByText('Announcement'));
        expect(useNotificationStateStore.getState()[NotificationTab.All].types).toEqual([
            NotificationType.Announcement,
        ]);
    });
});
