// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
    isLogin: false,
    profilesReady: false,
}));

vi.mock('#/components/NotLoginFallback.js', () => ({
    NotLoginFallback: ({ source }: { source: string }) =>
        createElement('div', { 'data-source': source, 'data-testid': 'login-fallback' }),
}));
vi.mock('#/hooks/useIsLogin.js', () => ({
    useIsLogin: () => state.isLogin,
}));
vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => state.profilesReady,
}));

import { LoginRequiredGuard } from '#/components/LoginRequiredGuard.js';

describe('LoginRequiredGuard', () => {
    beforeEach(() => {
        state.isLogin = false;
        state.profilesReady = false;
    });
    afterEach(cleanup);

    test('keeps children mounted while persisted profiles are still restoring', () => {
        const view = render(
            createElement(
                LoginRequiredGuard,
                { source: Source.Posts },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).not.toBeNull();
        expect(view.queryByTestId('login-fallback')).toBeNull();
    });

    test('does not flash the login fallback while restore is pending even when isLogin is false', () => {
        state.isLogin = false;
        state.profilesReady = false;
        const view = render(
            createElement(
                LoginRequiredGuard,
                { source: Source.Farcaster },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).not.toBeNull();
        expect(view.queryByTestId('login-fallback')).toBeNull();
    });

    test('shows the login fallback after restore when the visitor is signed out', () => {
        state.profilesReady = true;
        const view = render(
            createElement(
                LoginRequiredGuard,
                { source: Source.Posts },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).toBeNull();
        expect(view.getByTestId('login-fallback').getAttribute('data-source')).toBe(Source.Posts);
    });

    test('renders a custom fallback after restore when the visitor is signed out', () => {
        state.profilesReady = true;
        const view = render(
            createElement(
                LoginRequiredGuard,
                {
                    fallback: createElement('div', { 'data-testid': 'custom-fallback' }),
                    source: Source.Farcaster,
                },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).toBeNull();
        expect(view.queryByTestId('custom-fallback')).not.toBeNull();
        expect(view.queryByTestId('login-fallback')).toBeNull();
    });

    test('renders children after restore when the visitor is signed in', () => {
        state.isLogin = true;
        state.profilesReady = true;
        const view = render(
            createElement(
                LoginRequiredGuard,
                { source: Source.Posts },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).not.toBeNull();
        expect(view.queryByTestId('login-fallback')).toBeNull();
    });

    test('skips the login check when required is false', () => {
        state.profilesReady = true;
        const view = render(
            createElement(
                LoginRequiredGuard,
                { required: false, source: Source.Farcaster },
                createElement('div', { 'data-testid': 'gated-page' }),
            ),
        );

        expect(view.queryByTestId('gated-page')).not.toBeNull();
        expect(view.queryByTestId('login-fallback')).toBeNull();
    });
});
