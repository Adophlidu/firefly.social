/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { Menu } from '#/components/SideBar/Menu.js';

const { menuState } = vi.hoisted(() => ({
    menuState: {
        isLogin: false,
        isLoginFirefly: false,
        mounted: true,
        profilesReady: true,
        fireflyUID: undefined as string | undefined,
        pathname: '/',
    },
}));

const ACCOUNT_MENUS = ['Notifications', 'Bookmarks', 'Profile'];

function renderMenu() {
    return render(createElement(Menu), { wrapper: createQueryClientWrapper() });
}

function accountMenuItems() {
    return ACCOUNT_MENUS.map((name) => screen.getByText(name).closest('li'));
}

function sessionOnlyAttributes() {
    return accountMenuItems().map((item) => item?.getAttribute('data-session-only'));
}

function selectedMenuNames() {
    return Array.from(document.querySelectorAll('[data-selected="true"]')).map((item) => item.textContent);
}

function menuItemMock(name: string) {
    return ({ isSelected }: { isSelected: boolean }) =>
        createElement('span', { 'data-selected': String(isSelected) }, name);
}

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({
    useIsLarge: () => true,
}));

vi.mock('@dimensiondev/hooks/useMounted', () => ({
    useMounted: () => menuState.mounted,
}));

vi.mock('@dimensiondev/ui/BaseMenuItem', () => ({
    BaseMenuItem: ({ menuName }: { menuName: ReactNode }) => createElement('span', null, menuName),
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => menuState.pathname,
}));

vi.mock('#/components/Link.js', () => ({
    Link: ({ children }: { children?: ReactNode }) => createElement('a', null, children),
}));

vi.mock('#/components/Perps/marketSelection.js', () => ({
    DEFAULT_PERPS_MARKET: 'BTC-USDC',
    toPerpsMarketPath: (market: string) => `/perpetuals/${market}`,
}));

vi.mock('#/components/SideBar/BookmarkMenu.js', () => ({
    BookmarkMenu: () => createElement('span', null, 'Bookmarks'),
}));

vi.mock('#/components/SideBar/ChatMenu.js', () => ({
    ChatMenu: ({ isSelected }: { isSelected: boolean }) =>
        createElement('span', { 'data-selected': String(isSelected) }, 'Chat'),
}));

vi.mock('#/components/SideBar/ExclusiveEvents.js', () => ({
    ExclusiveEvents: () => createElement('span', null, 'Exclusive Events'),
}));

vi.mock('#/components/SideBar/ExploreEntranceMenu.js', () => ({
    ExploreEntranceMenu: menuItemMock('Explore'),
}));

vi.mock('#/components/SideBar/HomeEntry.js', () => ({
    HomeEntry: () => createElement('span', null, 'Home'),
}));

vi.mock('#/components/SideBar/MessagesMenu.js', () => ({
    MessagesMenu: () => createElement('span', null, 'Messages'),
}));

vi.mock('#/components/SideBar/NotificationMenu.js', () => ({
    NotificationMenu: () => createElement('span', null, 'Notifications'),
}));

vi.mock('#/components/SideBar/Post.js', () => ({
    Post: () => null,
}));

vi.mock('#/components/SideBar/PredictionMenu.js', () => ({
    PredictionMenu: menuItemMock('Predictions'),
}));

vi.mock('#/components/SideBar/Profile.js', () => ({
    Profile: () => createElement('span', null, 'Profile'),
}));

vi.mock('#/components/SideBar/Footer.js', () => ({
    Footer: () => null,
}));

vi.mock('#/constants/featureFlags.js', () => ({
    FEATURE_FLAGS: { messages: false, perpetuals: false },
}));

vi.mock('#/esm/dynamic.js', () => ({
    dynamic: () => () => null,
}));

vi.mock('#/hooks/useIsLogin.js', () => ({
    useIsLogin: () => menuState.isLogin,
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => menuState.isLoginFirefly,
}));

vi.mock('#/hooks/useCurrentFireflyAccountUID.js', () => ({
    useCurrentFireflyAccountUID: () => menuState.fireflyUID,
}));

vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => menuState.profilesReady,
}));

vi.mock('#/providers/telemetry/capturePerpsEvent.js', () => ({
    capturePerpsEvent: () => undefined,
}));

vi.mock('#/store/useNavigatorStore.js', () => ({
    useNavigatorState: () => ({ updateSidebarOpen: vi.fn() }),
}));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { external: { NEXT_PUBLIC_CHAT: 'enabled' } },
}));

afterEach(() => {
    cleanup();
    menuState.isLogin = false;
    menuState.isLoginFirefly = false;
    menuState.mounted = true;
    menuState.profilesReady = true;
    menuState.fireflyUID = undefined;
    menuState.pathname = '/';
});

describe('Menu', () => {
    test.each([
        { pathname: '/explore/prediction/trending', selected: ['Explore'] },
        // Static prerenders render under the locale-prefixed route while the browser URL stays bare.
        { pathname: '/zh-Hans/explore/prediction/trending', selected: ['Explore'] },
        { pathname: '/predictions/category/trending', selected: ['Predictions'] },
        { pathname: '/en/predictions/category/trending', selected: ['Predictions'] },
        { pathname: '/en/', selected: [] },
    ])('selects the menu matching $pathname', ({ pathname, selected }) => {
        menuState.pathname = pathname;

        renderMenu();

        expect(selectedMenuNames()).toEqual(selected);
    });

    test('drops notifications, bookmarks, chat, and profile once the user is known to be logged out', () => {
        renderMenu();

        expect(screen.queryByText('Notifications')).toBeNull();
        expect(screen.queryByText('Bookmarks')).toBeNull();
        expect(screen.queryByText('Chat')).toBeNull();
        expect(screen.queryByText('Profile')).toBeNull();
        expect(screen.getByText('Explore')).toBeTruthy();
        expect(screen.getByText('Settings')).toBeTruthy();
    });

    test('shows notifications, bookmarks, chat, and profile after a social login', () => {
        menuState.isLogin = true;

        renderMenu();

        expect(screen.getByText('Chat')).toBeTruthy();
        expect(sessionOnlyAttributes()).toEqual([null, null, null]);
    });

    test('shows notifications, bookmarks, chat, and profile after a Firefly login', () => {
        menuState.isLoginFirefly = true;

        renderMenu();

        expect(screen.getByText('Chat')).toBeTruthy();
        expect(sessionOnlyAttributes()).toEqual([null, null, null]);
    });

    test('shows chat to a signed-in account that is not whitelisted, so it can reach the invite gate', () => {
        menuState.isLoginFirefly = true;
        menuState.fireflyUID = '1';

        renderMenu();

        expect(screen.getByText('Chat').closest('li')?.getAttribute('data-session-only')).toBeNull();
    });

    test('reserves the account menus until the persisted profiles are ready', () => {
        menuState.profilesReady = false;

        renderMenu();

        expect(sessionOnlyAttributes()).toEqual(['', '', '']);
    });

    test('keeps the reserved account menus inert so a stale session hint exposes no live links', () => {
        menuState.profilesReady = false;

        renderMenu();

        for (const item of accountMenuItems()) {
            expect(item?.className.split(' ')).toContain('pointer-events-none');
            expect(item?.getAttribute('aria-disabled')).toBe('true');
        }
    });

    test('makes the account menus interactive once the session has resolved', () => {
        menuState.isLogin = true;

        renderMenu();

        for (const item of accountMenuItems()) {
            expect(item?.className.split(' ')).not.toContain('pointer-events-none');
            expect(item?.hasAttribute('aria-disabled')).toBe(false);
        }
    });

    test('selects chat on the locale-prefixed pathname a prerendered page reads on the server', () => {
        menuState.isLogin = true;
        menuState.pathname = '/en/chat';

        renderMenu();

        expect(screen.getByText('Chat').getAttribute('data-selected')).toBe('true');
    });

    test('lets the desktop menu list scroll independently without a hardcoded min-height', () => {
        const { container } = renderMenu();
        const nav = container.querySelector('nav');
        const menu = container.querySelector('menu');

        expect(nav?.className.split(' ')).toContain('min-h-0');
        expect(nav?.className).not.toContain('min-h-[658px]');
        expect(menu?.className.split(' ')).toEqual(expect.arrayContaining(['min-h-0', 'overflow-y-auto']));
    });

    test('keeps the mobile drawer menu non-scrolling so the drawer container owns scroll', () => {
        const { container } = render(createElement(Menu, { footer: 'none' }), {
            wrapper: createQueryClientWrapper(),
        });
        const nav = container.querySelector('nav');
        const menu = container.querySelector('menu');

        expect(nav?.className.split(' ')).not.toContain('min-h-0');
        expect(menu?.className.split(' ')).toContain('overflow-hidden');
        expect(menu?.className.split(' ')).not.toContain('overflow-y-auto');
    });
});
