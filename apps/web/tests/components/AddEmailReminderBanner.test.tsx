/// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { AddEmailReminderBanner } from '#/components/AddEmailReminderBanner.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import {
    captureEmailReminderClickEvent,
    captureEmailReminderExposeEvent,
} from '#/providers/telemetry/captureEmailReminderEvent.js';

const { loginState, connectionsState, sessionState, routeState } = vi.hoisted(() => ({
    routeState: { pathname: '/following/posts' },
    loginState: { firefly: true },
    connectionsState: { data: null as { __origin__: object } | null },
    sessionState: { session: { profileId: 'account-1' } as object | null },
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => routeState.pathname,
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => loginState.firefly,
}));

vi.mock('#/hooks/useAllConnections.js', () => ({
    useAllConnections: () => connectionsState,
}));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { use: { currentProfileSession: () => sessionState.session } },
}));

vi.mock('#/controllers/openLoginModal.js', () => ({
    openLoginModal: vi.fn(),
}));

vi.mock('#/providers/telemetry/captureEmailReminderEvent.js', () => ({
    captureEmailReminderExposeEvent: vi.fn(),
    captureEmailReminderClickEvent: vi.fn(),
}));

/** hasEmailConnection reads only the google/email connection lists. */
function withConnections(connected: { google: number; email: number }) {
    return {
        __origin__: {
            google: { connected: Array.from({ length: connected.google }, (_, i) => i) },
            email: { connected: Array.from({ length: connected.email }, (_, i) => i) },
        },
    };
}

beforeEach(() => {
    routeState.pathname = '/following/posts';
    connectionsState.data = withConnections({ google: 0, email: 0 });
    loginState.firefly = true;
    sessionState.session = { profileId: 'account-1' };
    localStorage.clear();
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('AddEmailReminderBanner', () => {
    test.each(['/posts', '/following/posts', '/zh-Hans/posts'])('shows on the home feed %s', (pathname) => {
        routeState.pathname = pathname;
        render(<AddEmailReminderBanner />);

        expect(screen.getByRole('button', { name: 'Add email' })).toBeTruthy();
    });

    test.each(['/notifications', '/bookmarks', '/posts/abc', '/profile/farcaster/1'])(
        'stays hidden off the home feeds, on %s',
        (pathname) => {
            routeState.pathname = pathname;
            const { container } = render(<AddEmailReminderBanner />);

            expect(container.firstChild).toBeNull();
            expect(captureEmailReminderExposeEvent).not.toHaveBeenCalled();
        },
    );

    test('shows for a signed-in account without an email connection and reports one exposure', () => {
        render(<AddEmailReminderBanner />);

        expect(screen.getByRole('button', { name: 'Add email' })).toBeTruthy();
        expect(captureEmailReminderExposeEvent).toHaveBeenCalledTimes(1);
    });

    test('stays hidden once the account has an email connection, or when signed out', () => {
        connectionsState.data = withConnections({ google: 1, email: 0 });
        const withEmail = render(<AddEmailReminderBanner />);
        expect(withEmail.container.firstChild).toBeNull();
        withEmail.unmount();

        connectionsState.data = withConnections({ google: 0, email: 0 });
        loginState.firefly = false;
        const signedOut = render(<AddEmailReminderBanner />);
        expect(signedOut.container.firstChild).toBeNull();
        expect(captureEmailReminderExposeEvent).not.toHaveBeenCalled();
    });

    test('the CTA opens the login modal on the email view and reports the click', () => {
        render(<AddEmailReminderBanner />);

        fireEvent.click(screen.getByRole('button', { name: 'Add email' }));

        expect(openLoginModal).toHaveBeenCalledWith({ source: Source.Email });
        expect(captureEmailReminderClickEvent).toHaveBeenCalledTimes(1);
    });

    test('dismissing hides the banner for that account, also after a reload', () => {
        const { container } = render(<AddEmailReminderBanner />);
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

        expect(container.firstChild).toBeNull();
        expect(localStorage.getItem('firefly:email-reminder-dismissed')).toContain('account-1');

        // a fresh mount (the next visit) keeps the banner hidden for the account…
        const reloaded = render(<AddEmailReminderBanner />);
        expect(reloaded.container.firstChild).toBeNull();
        reloaded.unmount();

        // …but a different account still gets reminded
        sessionState.session = { profileId: 'account-2' };
        const other = render(<AddEmailReminderBanner />);
        expect(other.getByRole('button', { name: 'Add email' })).toBeTruthy();
    });
});
