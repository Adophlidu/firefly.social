/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { HomeEntry } from '#/components/SideBar/HomeEntry.js';

const { homeState } = vi.hoisted(() => ({
    homeState: { isLogin: true, pathname: '/following/posts' },
}));

vi.mock('@dimensiondev/assets/home.selected.svg', () => ({
    default: () => createElement('svg', { 'data-testid': 'home-selected-icon' }),
}));

vi.mock('@dimensiondev/assets/home.svg', () => ({
    default: () => createElement('svg', { 'data-testid': 'home-icon' }),
}));

vi.mock('@dimensiondev/ui/BaseMenuItem', () => ({
    BaseMenuItem: ({ href, icon, isSelected }: { href: string; icon: ReactNode; isSelected: boolean }) =>
        createElement('a', { href, 'data-selected': String(isSelected) }, icon),
}));

vi.mock('#/components/Link.js', () => ({ Link: () => null }));

vi.mock('next/navigation.js', () => ({
    usePathname: () => homeState.pathname,
}));

vi.mock('#/hooks/useIsLogin.js', () => ({
    useIsLoginDiscoverSource: () => homeState.isLogin,
}));

vi.mock('#/store/useNavigatorStore.js', () => ({
    useNavigatorState: () => ({ updateSidebarOpen: vi.fn() }),
}));

afterEach(() => {
    cleanup();
    homeState.isLogin = true;
    homeState.pathname = '/following/posts';
});

describe('HomeEntry', () => {
    test.each([
        { expectedHref: '/following/posts', isLogin: true, pathname: '/following/posts' },
        { expectedHref: '/following/posts', isLogin: true, pathname: '/zh-Hans/following/posts' },
        { expectedHref: '/following/posts', isLogin: true, pathname: '/following/predictions' },
        { expectedHref: '/following/posts', isLogin: true, pathname: '/following/prediction' },
        { expectedHref: '/following/posts', isLogin: true, pathname: '/world-cup-feed' },
        { expectedHref: '/following/posts', isLogin: true, pathname: '/zh-Hant/world-cup-feed' },
        { expectedHref: '/posts', isLogin: false, pathname: '/zh-Hans/following/posts' },
        { expectedHref: '/posts', isLogin: false, pathname: '/posts' },
        { expectedHref: '/posts', isLogin: false, pathname: '/predictions' },
        { expectedHref: '/posts', isLogin: false, pathname: '/prediction' },
        { expectedHref: '/posts', isLogin: false, pathname: '/activities' },
        { expectedHref: '/posts', isLogin: false, pathname: '/zh-Hant/posts' },
        { expectedHref: '/posts', isLogin: false, pathname: '/world-cup-feed' },
        { expectedHref: '/posts', isLogin: false, pathname: '/zh-Hans/world-cup-feed' },
    ])('selects Home for $pathname without changing its destination', ({ expectedHref, isLogin, pathname }) => {
        homeState.isLogin = isLogin;
        homeState.pathname = pathname;

        render(createElement(HomeEntry, { collapsed: false }));

        const homeLink = screen.getByRole('link');
        expect(homeLink.getAttribute('data-selected')).toBe('true');
        expect(homeLink.getAttribute('href')).toBe(expectedHref);
        expect(screen.getByTestId('home-selected-icon')).toBeTruthy();
    });
});
