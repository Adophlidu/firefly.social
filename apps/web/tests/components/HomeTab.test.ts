/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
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
vi.mock('#/components/HomeTab/IntentPrefetchLink.js', () => ({
    IntentPrefetchLink: ({ children, href }: { children?: ReactNode; href: string }) =>
        createElement('a', { href }, children),
    NoPrefetchLink: ({ children, href }: { children?: ReactNode; href: string }) =>
        createElement('a', { href }, children),
}));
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
    SolidTabs: ({ data, isSelected }: { data: Source[]; isSelected: (source: Source) => boolean }) =>
        createElement('div', {
            'data-testid': 'home-sources',
            'data-source-count': String(data.length),
            'data-selected-source': data.find(isSelected),
        }),
}));

vi.mock('next/navigation.js', () => ({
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
        {
            expectedSource: Source.Posts,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/posts',
        },
        {
            expectedSource: Source.Posts,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/zh-Hans/posts',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/predictions',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/prediction',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/zh-Hans/predictions',
        },
        {
            expectedSource: Source.Activities,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/activities',
        },
        {
            expectedSource: Source.Activities,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/zh-Hant/activities',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/world-cup-feed',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '3',
            expectedTab: 'For you',
            pathname: '/zh-Hant/world-cup-feed',
        },
        {
            expectedSource: Source.Posts,
            expectedSourceCount: '4',
            expectedTab: 'Following',
            pathname: '/following/posts',
        },
        {
            expectedSource: Source.Posts,
            expectedSourceCount: '4',
            expectedTab: 'Following',
            pathname: '/zh-Hans/following/posts',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '4',
            expectedTab: 'Following',
            pathname: '/following/predictions',
        },
        {
            expectedSource: Source.Prediction,
            expectedSourceCount: '4',
            expectedTab: 'Following',
            pathname: '/following/prediction',
        },
        {
            expectedSource: Source.Activities,
            expectedSourceCount: '4',
            expectedTab: 'Following',
            pathname: '/following/activities',
        },
    ])('renders the route tab for $pathname', ({ expectedSource, expectedSourceCount, expectedTab, pathname }) => {
        navigationState.pathname = pathname;

        render(createElement(HomeTabs));

        expect(screen.getByRole('button', { name: expectedTab })).toBeTruthy();
        expect(screen.queryByText('Home')).toBeNull();
        const homeSources = screen.getByTestId('home-sources');
        expect(homeSources.getAttribute('data-source-count')).toBe(expectedSourceCount);
        expect(homeSources.getAttribute('data-selected-source')).toBe(expectedSource);
    });
});
