/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { Footer } from '#/components/SideBar/Footer.js';

const { footerState } = vi.hoisted(() => ({
    footerState: {
        isLogin: true,
        isLoginFirefly: true,
        isLoading: false,
        profiles: [{ source: 'Farcaster' }, { source: 'Lens' }, { source: 'Twitter' }, { source: 'Bsky' }],
    },
}));

vi.mock('@lingui/react/macro', () => ({
    ...createLinguiMacroMock(),
    useLingui: () => ({ t: (strings: TemplateStringsArray) => strings[0] }),
}));

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children?: ReactNode }) => children,
}));

vi.mock('#/components/ProfileSourceIcon.js', () => ({
    ProfileSourceIcon: ({ source }: { source: string }) => createElement('span', { 'data-source-icon': source }),
}));

vi.mock('#/controllers/openLoginModal.js', () => ({
    openLoginModalWithGuard: vi.fn(),
}));

vi.mock('#/hooks/useAsyncStatus.js', () => ({
    useAsyncStatusAll: () => footerState.isLoading,
}));

vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfiles: () => footerState.profiles,
}));

vi.mock('#/hooks/useIsLogin.js', () => ({
    useIsLogin: () => footerState.isLogin,
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => footerState.isLoginFirefly,
}));

vi.mock('#/services/restoreFarcasterAccounts.js', () => ({
    restoreFarcasterAccountsIfNeeded: vi.fn(),
}));

vi.mock('#/store/useNavigatorStore.js', () => ({
    useNavigatorState: () => ({ updateSidebarOpen: vi.fn() }),
}));

vi.mock('#/store/useProfileStore/useFarcasterProfileStore.js', () => ({
    useFarcasterProfileStore: {
        use: {
            accounts: () => [],
        },
    },
}));

afterEach(() => {
    cleanup();
    footerState.isLogin = true;
    footerState.isLoginFirefly = true;
    footerState.isLoading = false;
});

describe('SideBar Footer', () => {
    test('keeps the desktop footer in normal flex flow so short viewports never clip it', () => {
        const { container } = render(createElement(Footer));
        const footer = container.querySelector('footer');
        const classes = footer?.className.split(' ') ?? [];

        expect(classes).toContain('shrink-0');
        expect(classes).not.toContain('absolute');
        expect(classes).toContain('pl-2');
        expect(classes).toContain('lg:pl-6');
        expect(classes).not.toContain('md:pl-6');
    });

    test('constrains My Accounts to the sidebar width while keeping all platform icons unclipped', () => {
        const { container } = render(createElement(Footer));
        const button = screen.getByRole('button');
        const label = screen.getByText('My Accounts');
        const icons = container.querySelectorAll('[data-source-icon]');

        expect(button.className.split(' ')).toContain('max-w-full');
        expect(label.className.split(' ')).toContain('truncate');
        expect(icons).toHaveLength(4);
        expect(icons[0]?.parentElement?.className.split(' ')).toContain('shrink-0');
    });

    test('keeps the compact footer aligned to the icon rail', () => {
        const { container } = render(createElement(Footer, { collapsed: true }));
        const footer = container.querySelector('footer');

        expect(footer?.getAttribute('data-sidebar-mode')).toBe('compact');
        expect(footer?.className.split(' ')).toContain('md:pl-[14px]');
    });
});
