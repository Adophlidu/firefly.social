/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';
import { createQueryClientWrapper } from '@tests/fixtures/queryClient.js';

import { Menu } from '#/components/SideBar/Menu.js';
import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';

const { menuState } = vi.hoisted(() => ({
    menuState: {
        isLogin: false,
        isLoginFirefly: false,
        mounted: true,
        profilesReady: true,
        fireflyUID: undefined as string | undefined,
        isProduction: true,
    },
}));

const ACCOUNT_MENUS = ['Notifications', 'Bookmarks', 'Profile'];
const WHITELISTED_UID = CHAT_WHITELIST_UID_SET.values().next().value as string;

function renderMenu() {
    return render(createElement(Menu), { wrapper: createQueryClientWrapper() });
}

function accountMenuItems() {
    return ACCOUNT_MENUS.map((name) => screen.getByText(name).closest('li'));
}

function sessionOnlyAttributes() {
    return accountMenuItems().map((item) => item?.getAttribute('data-session-only'));
}

vi.mock('@dimensiondev/assets/circle-share.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/perpetuals.selected.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/perpetuals.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/setting.selected.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/setting.svg', () => ({ default: () => null }));

vi.mock('@lingui/react/macro', () => createLinguiMacroMock());

vi.mock('#/libs/ChatAccessApi.js', () => ({
    getChatAccess: vi.fn(async () => ({ whitelisted: false, invitePath: null })),
}));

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
    usePathname: () => '/',
}));

vi.mock('#/components/Link.js', () => ({
    Link: ({ children }: { children?: ReactNode }) => createElement('a', null, children),
}));

vi.mock('#/components/OpenFireflyAppButton.js', () => ({
    OpenFireflyAppButton: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
}));

vi.mock('#/components/Perps/marketSelection.js', () => ({
    DEFAULT_PERPS_MARKET: 'BTC-USDC',
    toPerpsMarketPath: (market: string) => `/perpetuals/${market}`,
}));

vi.mock('#/components/SideBar/BookmarkMenu.js', () => ({
    BookmarkMenu: () => createElement('span', null, 'Bookmarks'),
}));

vi.mock('#/components/SideBar/ChatMenu.js', () => ({
    ChatMenu: () => createElement('span', null, 'Chat'),
}));

vi.mock('#/components/SideBar/ExclusiveEvents.js', () => ({
    ExclusiveEvents: () => createElement('span', null, 'Exclusive Events'),
}));

vi.mock('#/components/SideBar/ExploreEntranceMenu.js', () => ({
    ExploreEntranceMenu: () => createElement('span', null, 'Explore'),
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
    PredictionMenu: () => createElement('span', null, 'Predictions'),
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

vi.mock('@dimensiondev/constants', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/constants')>()),
    get IS_PRODUCTION() {
        return menuState.isProduction;
    },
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
    menuState.isProduction = true;
});

describe('Menu', () => {
    test('drops notifications, bookmarks, chat, and profile once the user is known to be logged out', () => {
        renderMenu();

        expect(screen.queryByText('Notifications')).toBeNull();
        expect(screen.queryByText('Bookmarks')).toBeNull();
        expect(screen.queryByText('Chat')).toBeNull();
        expect(screen.queryByText('Profile')).toBeNull();
        expect(screen.getByText('Explore')).toBeTruthy();
        expect(screen.getByText('Settings')).toBeTruthy();
    });

    test('shows notifications, bookmarks, and profile after a social login', () => {
        menuState.isLogin = true;

        renderMenu();

        expect(screen.queryByText('Chat')).toBeNull();
        expect(sessionOnlyAttributes()).toEqual([null, null, null]);
    });

    test('shows notifications, bookmarks, and profile after a Firefly login', () => {
        menuState.isLoginFirefly = true;

        renderMenu();

        expect(screen.queryByText('Chat')).toBeNull();
        expect(sessionOnlyAttributes()).toEqual([null, null, null]);
    });

    test('shows chat only for a whitelisted Firefly account', () => {
        menuState.isLoginFirefly = true;
        menuState.fireflyUID = WHITELISTED_UID;

        renderMenu();

        expect(screen.getByText('Chat').closest('li')?.getAttribute('data-session-only')).toBeNull();
    });

    test('shows chat for any logged-in account outside production', () => {
        menuState.isLoginFirefly = true;
        menuState.isProduction = false;

        renderMenu();

        expect(screen.getByText('Chat')).toBeTruthy();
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
});
