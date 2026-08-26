/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HomeTabs } from '#/components/HomeTab/index.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/following/posts' },
}));

vi.mock('@dimensiondev/assets/arrow-circle-down.svg', () => ({
    default: () => null,
}));

vi.mock('@headlessui/react', () => ({
    MenuButton: ({ children }: { children?: ReactNode }) => createElement('button', null, children),
    MenuItem: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    MenuItems: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));

vi.mock('#/components/HomeTab/ActivitiesFilter.js', () => ({ ActivitiesFilter: () => null }));
vi.mock('#/components/HomeTab/DiscoverFilter.js', () => ({ DiscoverFilter: () => null }));
vi.mock('#/components/Swap/ChainFilter.js', () => ({ ChainFilter: () => null }));
vi.mock('#/components/Transactions/TradesTypeFilter.js', () => ({ TradesTypeFilter: () => null }));

vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children?: ReactNode; href: string }) => createElement('a', { href }, children),
}));

vi.mock('#/components/MoreActionMenu.js', () => ({
    MoreActionMenu: ({ renderMenu }: { renderMenu: ({ close }: { close: () => void }) => ReactNode }) =>
        createElement('div', null, renderMenu({ close: vi.fn() })),
}));

vi.mock('#/components/Tabs/SolidTabs.js', () => ({
    SolidTabs: ({ data }: { data: unknown[] }) =>
        createElement('div', {
            'data-testid': 'home-sources',
            'data-source-count': String(data.length),
        }),
}));

vi.mock('#/esm/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEvent: vi.fn() },
}));

vi.mock('#/store/useTransactionsStore.js', () => ({
    useTransactionsStateStore: () => ({ hasOpenSwap: true, setHasOpenSwap: vi.fn() }),
}));

afterEach(() => {
    cleanup();
    navigationState.pathname = '/following/posts';
});

describe('HomeTabs', () => {
    test.each([
        { expectedSourceCount: '3', expectedTab: 'For you', pathname: '/posts' },
        { expectedSourceCount: '3', expectedTab: 'For you', pathname: '/zh-Hans/posts' },
        { expectedSourceCount: '4', expectedTab: 'Following', pathname: '/following/posts' },
        { expectedSourceCount: '4', expectedTab: 'Following', pathname: '/zh-Hans/following/posts' },
    ])('renders the route tab for $pathname', ({ expectedSourceCount, expectedTab, pathname }) => {
        navigationState.pathname = pathname;

        render(createElement(HomeTabs));

        expect(screen.getByRole('button', { name: expectedTab })).toBeTruthy();
        expect(screen.queryByText('Home')).toBeNull();
        expect(screen.getByTestId('home-sources').getAttribute('data-source-count')).toBe(expectedSourceCount);
    });
});
