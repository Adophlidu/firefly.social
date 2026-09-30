/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { PassthroughComponent } from '@tests/fixtures/components.js';
import { createLinguiMacroMock } from '@tests/fixtures/lingui.js';

import { Post } from '#/components/SideBar/Post.js';

const { postState, openComposeModal, activateComposeModalOnIdle, cancelIdleActivation } = vi.hoisted(() => ({
    postState: { isLogin: false, profilesReady: true },
    openComposeModal: vi.fn(),
    cancelIdleActivation: vi.fn(),
    activateComposeModalOnIdle: vi.fn(() => cancelIdleActivation),
}));

vi.mock('@lingui/core/macro', () => ({
    t: (strings: TemplateStringsArray) => strings[0],
}));
vi.mock('@lingui/react/macro', () => createLinguiMacroMock());

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children?: ReactNode }) => children,
}));

vi.mock('#/controllers/openComposeModal.js', () => ({ openComposeModal }));

vi.mock('#/controllers/activateComposeModal.js', () => ({ activateComposeModalOnIdle }));

vi.mock('#/hooks/useCurrentVisitingChannel.js', () => ({
    useCurrentVisitingChannel: () => null,
}));

vi.mock('#/hooks/useIsLogin.js', () => ({
    useIsLogin: () => postState.isLogin,
}));

vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => postState.profilesReady,
}));

vi.mock('#/components/Link.js', () => ({ Link: PassthroughComponent }));

afterEach(() => {
    cleanup();
    openComposeModal.mockReset();
    activateComposeModalOnIdle.mockClear();
    cancelIdleActivation.mockClear();
    postState.isLogin = false;
    postState.profilesReady = true;
});

describe('Post', () => {
    test('renders an enabled button once the user is known to be logged in', () => {
        postState.isLogin = true;

        render(createElement(Post));

        const button = screen.getByRole('button');
        expect(button.closest('li')?.getAttribute('data-session-only')).toBeNull();
        expect(button.getAttribute('aria-disabled')).toBe('false');
        expect(button.hasAttribute('disabled')).toBe(false);

        button.click();
        expect(openComposeModal).toHaveBeenCalledTimes(1);
    });

    test('reserves an inactive button until the persisted profiles are ready', () => {
        postState.profilesReady = false;

        render(createElement(Post));

        const button = screen.getByRole('button');
        expect(button.closest('li')?.getAttribute('data-session-only')).toBe('');
        expect(button.getAttribute('aria-disabled')).toBe('true');
        // Never the native attribute: it would dim the button and flash once the session resolves.
        expect(button.hasAttribute('disabled')).toBe(false);

        button.click();
        expect(openComposeModal).not.toHaveBeenCalled();
    });

    test('reserves an inactive button for a signed-in user before rehydration too', () => {
        postState.isLogin = true;
        postState.profilesReady = false;

        render(createElement(Post));

        const button = screen.getByRole('button');
        expect(button.closest('li')?.getAttribute('data-session-only')).toBe('');
        expect(button.getAttribute('aria-disabled')).toBe('true');

        button.click();
        expect(openComposeModal).not.toHaveBeenCalled();
    });

    test('warms the composer on idle once signed in and cancels on unmount', () => {
        postState.isLogin = true;

        const { unmount } = render(createElement(Post));
        expect(activateComposeModalOnIdle).toHaveBeenCalledTimes(1);

        unmount();
        expect(cancelIdleActivation).toHaveBeenCalledTimes(1);
    });

    test('does not warm the composer while the session is pending or signed out', () => {
        postState.profilesReady = false;
        render(createElement(Post));
        cleanup();

        render(createElement(Post));
        expect(activateComposeModalOnIdle).not.toHaveBeenCalled();
    });

    test('renders nothing once the user is known to be logged out', () => {
        const { container } = render(createElement(Post));

        expect(container.firstChild).toBeNull();
    });

    test('keeps the collapsed variant on the same states', () => {
        postState.profilesReady = false;

        const { container } = render(createElement(Post, { collapsed: true }));

        const item = container.querySelector('li');
        expect(item?.getAttribute('data-sidebar-mode')).toBe('compact');
        expect(item?.getAttribute('data-session-only')).toBe('');
        expect(screen.getByRole('button').getAttribute('aria-label')).toBe('Post');
    });
});
