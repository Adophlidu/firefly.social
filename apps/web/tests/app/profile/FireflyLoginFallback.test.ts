// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { cleanup, render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
    isLoginFirefly: false,
    profiles: [] as Array<{ identity: { id: string; source: string } }>,
    redirect: vi.fn(),
}));

vi.mock('next/navigation.js', () => ({
    redirect: state.redirect,
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('#/components/NavigatorBar/index.js', () => ({
    NavigatorBar: () => null,
}));
vi.mock('#/components/NotLoginFallback.js', () => ({
    NotLoginFallback: ({ source, actionLabel }: { source: string; actionLabel?: ReactNode }) =>
        createElement('div', {
            'data-testid': 'login-fallback',
            'data-source': source,
            'data-signed-in': actionLabel ? 'true' : 'false',
        }),
}));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({
    useIsLoginFirefly: () => state.isLoginFirefly,
}));
vi.mock('#/hooks/useCurrentFireflyProfiles.js', () => ({
    useCurrentFireflyProfilesAll: () => state.profiles,
}));

import { FireflyLoginFallback } from '#/app/[locale]/(normal)/(detail)/profile/pages/FireflyLoginFallback.js';

describe('FireflyLoginFallback', () => {
    beforeEach(() => {
        state.isLoginFirefly = false;
        state.profiles = [];
        state.redirect.mockReset();
    });
    afterEach(cleanup);

    test('asks a signed-out visitor to sign in', () => {
        const view = render(createElement(FireflyLoginFallback));

        const fallback = view.getByTestId('login-fallback');
        expect(fallback.getAttribute('data-source')).toBe(Source.Posts);
        expect(fallback.getAttribute('data-signed-in')).toBe('false');
    });

    test('asks a signed-in account without social profiles to connect one instead of signing in', () => {
        state.isLoginFirefly = true;
        const view = render(createElement(FireflyLoginFallback));

        expect(view.getByTestId('login-fallback').getAttribute('data-signed-in')).toBe('true');
        expect(state.redirect).not.toHaveBeenCalled();
    });

    test('redirects to the social profile when one is connected', () => {
        state.isLoginFirefly = true;
        state.profiles = [{ identity: { id: '123', source: Source.Farcaster } }];
        render(createElement(FireflyLoginFallback));

        expect(state.redirect).toHaveBeenCalledTimes(1);
    });
});
