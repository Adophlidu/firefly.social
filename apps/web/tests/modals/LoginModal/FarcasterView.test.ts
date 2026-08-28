// @vitest-environment jsdom

import { FarcasterSignType } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
    isLogin: false,
    loginMounts: 0,
    loginUnmounts: 0,
    queryLoading: false,
    queryEnabled: undefined as boolean | undefined,
    connections: undefined as undefined | { social: { Farcaster: { connected: unknown[] } } },
    search: { signType: null as FarcasterSignType | null },
}));

vi.mock('@dimensiondev/ui/LoadingIcon', () => ({
    LoadingIcon: () => createElement('div', { 'data-testid': 'loading' }),
}));
vi.mock('@tanstack/react-query', () => ({
    useQuery: (options: { enabled?: boolean }) => {
        state.queryEnabled = options.enabled;
        return {
            data: state.connections,
            isLoading: state.queryLoading,
        };
    },
}));
vi.mock('@tanstack/react-router', () => ({
    useLocation: () => ({ search: state.search }),
}));
vi.mock('#/constants/browser.js', () => ({ IS_MOBILE_DEVICE: false }));
vi.mock('#/esm/dynamic.js', async () => {
    const { createElement, useEffect } = await import('react');
    return {
        dynamic: () =>
            function LoginFarcaster({ signType }: { signType: FarcasterSignType | null }) {
                useEffect(() => {
                    state.loginMounts += 1;
                    return () => {
                        state.loginUnmounts += 1;
                    };
                }, []);
                return createElement('div', {
                    'data-testid': 'login-farcaster',
                    'data-sign-type': signType,
                });
            },
    };
});
vi.mock('#/helpers/queryMyAllConnections.js', () => ({
    queryMyAllConnections: { queryKey: ['all-connections'] },
}));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => state.isLogin,
}));

import { FarcasterView } from '#/modals/LoginModal/FarcasterView.js';

describe('FarcasterView', () => {
    beforeEach(() => {
        state.isLogin = false;
        state.loginMounts = 0;
        state.loginUnmounts = 0;
        state.queryLoading = false;
        state.queryEnabled = undefined;
        state.connections = undefined;
        state.search.signType = null;
    });
    afterEach(cleanup);

    test('keeps the active relay login mounted while the Firefly session is staged', () => {
        const view = render(createElement(FarcasterView));
        const login = screen.getByTestId('login-farcaster');

        expect(login.getAttribute('data-sign-type')).toBe(FarcasterSignType.RelayService);
        expect(state.loginMounts).toBe(1);
        expect(state.loginUnmounts).toBe(0);
        expect(state.queryEnabled).toBe(false);

        state.isLogin = true;
        state.queryLoading = true;
        state.connections = { social: { Farcaster: { connected: [] } } };
        view.rerender(createElement(FarcasterView));

        expect(state.queryEnabled).toBe(false);
        expect(state.loginMounts).toBe(1);
        expect(state.loginUnmounts).toBe(0);
        expect(screen.getByTestId('login-farcaster')).toBe(login);
        expect(login.getAttribute('data-sign-type')).toBe(FarcasterSignType.RelayService);
        expect(screen.queryByTestId('loading')).toBeNull();
    });

    test('loads connections before choosing a sign type for an existing Firefly session', () => {
        state.isLogin = true;
        state.queryLoading = true;
        const view = render(createElement(FarcasterView));

        expect(state.queryEnabled).toBe(true);
        expect(screen.getByTestId('loading')).toBeTruthy();
        expect(screen.queryByTestId('login-farcaster')).toBeNull();

        state.queryLoading = false;
        state.connections = { social: { Farcaster: { connected: [] } } };
        view.rerender(createElement(FarcasterView));

        expect(screen.getByTestId('login-farcaster').getAttribute('data-sign-type')).toBe(
            FarcasterSignType.FireflySponsorship,
        );
    });
});
