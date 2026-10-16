/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';

import { HomeTabs } from '#/components/HomeTab/index.js';

const SOURCE_LABEL: Partial<Record<Source, string>> = {
    [Source.Posts]: 'Posts',
    [Source.Prediction]: 'Predictions',
    [Source.Activities]: 'Activities',
};

const { navigationState } = vi.hoisted(() => ({
    navigationState: { pathname: '/following/posts' },
}));

vi.mock('@dimensiondev/assets/arrow-circle-down.svg', () => ({
    default: () => null,
}));
vi.mock('@dimensiondev/assets/arrow-left.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/arrow-right.svg', () => ({ default: () => null }));

vi.mock('@headlessui/react', () => ({
    MenuButton: ({ children }: { children?: ReactNode }) => createElement('button', null, children),
    MenuItem: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    MenuItems: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));

vi.mock('#/components/HomeTab/ActivitiesFilter.js', () => ({ ActivitiesFilter: () => null }));
vi.mock('#/components/HomeTab/DiscoverFilter.js', () => ({ DiscoverFilter: () => null }));
vi.mock('#/components/HomeTab/IntentPrefetchLink.js', () => ({
    IntentPrefetchLink: ({ children, ...rest }: { children?: ReactNode }) => createElement('a', rest, children),
    NoPrefetchLink: ({ children, ...rest }: { children?: ReactNode }) => createElement('a', rest, children),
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

vi.mock('next/navigation.js', () => ({
    usePathname: () => navigationState.pathname,
}));

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEvent: vi.fn() },
}));

vi.mock('#/store/useTransactionsStore.js', () => ({
    useTransactionsStateStore: () => ({ hasOpenSwap: true, setHasOpenSwap: vi.fn() }),
}));

// The sticky bar observes a sentinel to decide when its glass backdrop turns
// on. jsdom ships no IntersectionObserver, and these tests only assert the tab
// markup, so a no-op stub is enough — the sentinel simply never reports.
beforeAll(() => {
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe = vi.fn();
            unobserve = vi.fn();
            disconnect = vi.fn();
            takeRecords = vi.fn(() => []);
            root = null;
            rootMargin = '';
            thresholds = [];
        },
    );
});

afterAll(() => {
    vi.unstubAllGlobals();
});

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

        expect(screen.queryByText('Home')).toBeNull();

        // navs[0] = first-level feed tabs, navs[1] = second-level source tabs
        const [feedNav, sourceNav] = screen.getAllByRole('navigation');

        expect(within(feedNav).getAllByRole('link')).toHaveLength(2);
        expect(feedNav.querySelector('[aria-current="page"]')?.textContent).toBe(expectedTab);

        expect(within(sourceNav).getAllByRole('link')).toHaveLength(Number(expectedSourceCount));
        expect(sourceNav.querySelector('[aria-current="page"]')?.textContent).toBe(SOURCE_LABEL[expectedSource]);
    });
});
