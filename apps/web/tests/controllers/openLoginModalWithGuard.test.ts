/// @vitest-environment jsdom

import { SessionType, STATUS } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { envState, state } = vi.hoisted(() => ({
    envState: { NEXT_PUBLIC_FORCE_SIGNUP: 'enabled' },
    state: {
        accountId: undefined as string | undefined,
        sources: [] as string[],
        checked: {} as Record<string, boolean>,
        dispatch: vi.fn(),
        openGuide: vi.fn(),
    },
}));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState }, SITE_URL: 'https://firefly.social' }));
vi.mock('#/controllers/dispatchModalEvent.js', () => ({
    dispatchModalEvent: state.dispatch,
    openAndWaitForCloseModalEvent: vi.fn(),
}));
vi.mock('#/controllers/openCreateFireflyAccountGuideModal.js', () => ({
    openCreateFireflyAccountGuideModal: state.openGuide,
}));
vi.mock('#/helpers/getCurrentAvailableSources.js', () => ({
    getCurrentAvailableSources: () => state.sources,
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: (type: SessionType) =>
        type === SessionType.Firefly && state.accountId ? { profileId: state.accountId } : null,
}));
vi.mock('#/store/usePreferenceStore.js', () => ({
    usePreferencesState: {
        getState: () => ({ preferences: { FIREFLY_ACCOUNT_CHECKED_MAP: state.checked } }),
    },
}));

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';

const realLocation = window.location;

function visit(url: string) {
    const { pathname, search } = new URL(url, 'https://firefly.social');
    const location = { pathname, search, href: '' };
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: location });
    return location;
}

beforeEach(() => {
    envState.NEXT_PUBLIC_FORCE_SIGNUP = STATUS.Enabled;
    state.accountId = undefined;
    state.sources = [];
    state.checked = {};
    state.dispatch.mockClear();
    state.openGuide.mockClear();
});

afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, writable: true, value: realLocation });
});

describe('openLoginModalWithGuard', () => {
    test('a signed-out user goes straight to the sign-in step of /signup, with the page as next', () => {
        const location = visit('/following/posts?source=lens');

        openLoginModalWithGuard({ source: undefined });

        expect(location.href).toBe('/signup?step=login_social_platform&next=%2Ffollowing%2Fposts%3Fsource%3Dlens');
        expect(state.dispatch).not.toHaveBeenCalled();
        expect(state.openGuide).not.toHaveBeenCalled();
    });

    test('the locale prefix is stripped from next, like the proxy does', () => {
        const location = visit('/zh-Hans/profile/lens/dudu');

        openLoginModalWithGuard();

        expect(location.href).toBe('/signup?step=login_social_platform&next=%2Fprofile%2Flens%2Fdudu');
    });

    test('forceOpen keeps the modal for callers that need it (iframe bridge)', () => {
        const location = visit('/following/posts');

        openLoginModalWithGuard(undefined, true);

        expect(location.href).toBe('');
        expect(state.dispatch).toHaveBeenCalledWith('login-modal', 'open', undefined);
    });

    test('a signed-in user with a checked Firefly profile gets the modal', () => {
        const location = visit('/following/posts');
        state.accountId = 'acc';
        state.checked = { acc: true };

        openLoginModalWithGuard();

        expect(location.href).toBe('');
        expect(state.dispatch).toHaveBeenCalledWith('login-modal', 'open', undefined);
    });

    test('a signed-in user without a Firefly profile gets the create-profile guide', () => {
        const location = visit('/following/posts');
        state.accountId = 'acc';

        openLoginModalWithGuard();

        expect(location.href).toBe('');
        expect(state.dispatch).not.toHaveBeenCalled();
        expect(state.openGuide).toHaveBeenCalledOnce();
    });

    test('a social session without a Firefly account still opens the modal', () => {
        const location = visit('/following/posts');
        state.sources = ['twitter'];

        openLoginModalWithGuard();

        expect(location.href).toBe('');
        expect(state.dispatch).toHaveBeenCalledWith('login-modal', 'open', undefined);
    });

    test('the flag off falls back to the modal', () => {
        const location = visit('/following/posts');
        envState.NEXT_PUBLIC_FORCE_SIGNUP = STATUS.Disabled;

        openLoginModalWithGuard();

        expect(location.href).toBe('');
        expect(state.dispatch).toHaveBeenCalledWith('login-modal', 'open', undefined);
    });
});
