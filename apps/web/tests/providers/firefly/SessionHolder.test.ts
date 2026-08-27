import { SessionType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => {
    const storage = new Map<string, string>();
    return {
        authListener: undefined as undefined | ((token: string | null) => void),
        dispatchCustomEvent: vi.fn(),
        fetchJson: vi.fn(),
        getAccessToken: vi.fn(),
        getSessionFromStorage: vi.fn(),
        localStorageAccessError: undefined as unknown,
        localStorage: {
            getItem: vi.fn((key: string) => storage.get(key) ?? null),
            removeItem: vi.fn((key: string) => storage.delete(key)),
            setItem: vi.fn((key: string, value: string) => storage.set(key, value)),
        },
        refresh: vi.fn(),
        storage,
        subscribe: vi.fn(),
    };
});

vi.mock('@dimensiondev/auth', () => ({
    FireflyAuthClient: class FireflyAuthClient {
        getAccessToken = mocks.getAccessToken;
        refresh = mocks.refresh;
        subscribe(listener: (token: string | null) => void) {
            mocks.authListener = listener;
            return mocks.subscribe(listener);
        }
    },
}));
vi.mock('@dimensiondev/envs/web', () => ({
    envs: { external: { NEXT_PUBLIC_FIREFLY_JWT_V3: 'Disabled' } },
}));
vi.mock('@dimensiondev/native-bridge', () => ({
    nativeBridgeProvider: { supported: false },
    SupportedMethod: { GET_AUTHORIZATION: 'GET_AUTHORIZATION' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({
    bom: {
        get localStorage() {
            if (mocks.localStorageAccessError) throw mocks.localStorageAccessError;
            return mocks.localStorage;
        },
    },
}));
vi.mock('#/helpers/dispatchCustomEvents.js', () => ({ dispatchCustomEvent: mocks.dispatchCustomEvent }));
vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.firefly.land' } }));

import { FetchError } from '#/constants/error.js';
import { EVENT_FIREFLY_SESSION_SWITCHED } from '#/constants/event.js';
import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import {
    beginFireflySessionReplacement,
    finishFireflySessionReplacement,
    fireflySessionHolder,
    getOwnedFireflySessionReplacement,
} from '#/providers/firefly/SessionHolder.js';

function createSession(profileId: string): FireflySession {
    return {
        createdAt: 0,
        destroy: vi.fn(),
        expiresAt: 0,
        jwtPayload: null,
        parent: null,
        profileId,
        refresh: vi.fn(),
        serialize: vi.fn(() => ''),
        token: `token-${profileId}`,
        type: SessionType.Firefly,
    } as unknown as FireflySession;
}

describe('FireflySessionHolder', () => {
    beforeEach(() => {
        vi.useRealTimers();
        fireflySessionHolder.removeSession();
        mocks.storage.clear();
        vi.clearAllMocks();
        mocks.localStorageAccessError = undefined;
        mocks.getAccessToken.mockResolvedValue('token-account-a');
        mocks.refresh.mockResolvedValue('refreshed-account-a');
        mocks.fetchJson.mockResolvedValue({ ok: true });
    });

    test('resets the terminal unauthorized latch on a new session and logout', async () => {
        const accountA = createSession('account-a');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        Reflect.set(fireflySessionHolder, 'unauthorized', true);
        await fireflySessionHolder.resumeSession(accountA);
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(false);

        Reflect.set(fireflySessionHolder, 'unauthorized', true);
        fireflySessionHolder.removeSession();
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(false);
    });

    test('does not send a token resolved after the holder switches identity', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);

        let resolveToken!: (token: string) => void;
        mocks.getAccessToken.mockReturnValueOnce(
            new Promise<string>((resolve) => {
                resolveToken = resolve;
            }),
        );
        const request = fireflySessionHolder.fetchWithSession('https://api.firefly.land/private');
        await vi.waitFor(() => expect(mocks.getAccessToken).toHaveBeenCalledOnce());

        mocks.getSessionFromStorage.mockReturnValue(accountB);
        await fireflySessionHolder.resumeSession(accountB);
        resolveToken('token-account-b');

        await expect(request).rejects.toBeInstanceOf(SessionTransitionSupersededError);
        expect(mocks.fetchJson).not.toHaveBeenCalled();
    });

    test('aborts while access-token acquisition is still pending', async () => {
        const accountA = createSession('account-a');
        const controller = new AbortController();
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        mocks.getAccessToken.mockReturnValue(new Promise(() => {}));
        await fireflySessionHolder.resumeSession(accountA);

        const request = fireflySessionHolder.fetchWithSession('https://api.firefly.land/private', {
            signal: controller.signal,
        });
        await vi.waitFor(() => expect(mocks.getAccessToken).toHaveBeenCalledOnce());
        controller.abort(new DOMException('Stopped.', 'AbortError'));

        await expect(request).rejects.toMatchObject({ name: 'AbortError' });
        expect(mocks.fetchJson).not.toHaveBeenCalled();
    });

    test('does not return a successful private response after the holder switches identity', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);

        let resolveRequest!: (value: { owner: string }) => void;
        mocks.fetchJson.mockReturnValueOnce(
            new Promise<{ owner: string }>((resolve) => {
                resolveRequest = resolve;
            }),
        );
        const request = fireflySessionHolder.fetchWithSession<{ owner: string }>('https://api.firefly.land/private');
        await vi.waitFor(() => expect(mocks.fetchJson).toHaveBeenCalledOnce());

        mocks.getSessionFromStorage.mockReturnValue(accountB);
        await fireflySessionHolder.resumeSession(accountB);
        resolveRequest({ owner: 'account-a' });

        await expect(request).rejects.toBeInstanceOf(SessionTransitionSupersededError);
    });

    test('does not refresh, retry, or sign out B after a late A 401', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);

        let rejectRequest!: (error: Error) => void;
        mocks.fetchJson.mockReturnValueOnce(
            new Promise((_, reject) => {
                rejectRequest = reject;
            }),
        );
        const request = fireflySessionHolder.fetchWithSession('https://api.firefly.land/private');
        await vi.waitFor(() => expect(mocks.fetchJson).toHaveBeenCalledOnce());

        mocks.getSessionFromStorage.mockReturnValue(accountB);
        await fireflySessionHolder.resumeSession(accountB);
        rejectRequest(new FetchError('Unauthorized', 'https://api.firefly.land/private', 401, 'Unauthorized', ''));

        await expect(request).rejects.toBeInstanceOf(SessionTransitionSupersededError);
        expect(mocks.refresh).not.toHaveBeenCalled();
        expect(mocks.fetchJson).toHaveBeenCalledOnce();
        expect(mocks.dispatchCustomEvent).not.toHaveBeenCalled();
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(false);
    });

    test('rejects a cross-tab token when persisted identity changed underneath holder A', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);
        mocks.getAccessToken.mockImplementationOnce(async () => {
            mocks.getSessionFromStorage.mockReturnValue(accountB);
            return 'token-account-b';
        });

        await expect(fireflySessionHolder.fetchWithSession('https://api.firefly.land/private')).rejects.toBeInstanceOf(
            SessionTransitionSupersededError,
        );
        expect(mocks.fetchJson).not.toHaveBeenCalled();
    });

    test('fails closed immediately when another tab removes the persisted session', async () => {
        const accountA = createSession('account-a');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);

        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.authListener?.(null);

        expect(fireflySessionHolder.session).toBeNull();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledOnce();
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(true);
    });

    test('reloads local state without treating another tab account switch as a global logout', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);

        mocks.getSessionFromStorage.mockReturnValue(accountB);
        mocks.authListener?.('token-account-b');

        expect(fireflySessionHolder.session).toBeNull();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledOnce();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledWith(EVENT_FIREFLY_SESSION_SWITCHED);
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(false);
    });

    test('ignores the temporary null snapshot during an explicit cross-tab replacement', async () => {
        const accountA = createSession('account-a');
        const accountB = createSession('account-b');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);
        const replacementId = beginFireflySessionReplacement();

        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.authListener?.(null);

        expect(fireflySessionHolder.session).toBe(accountA);
        expect(mocks.dispatchCustomEvent).not.toHaveBeenCalled();

        mocks.getSessionFromStorage.mockReturnValue(accountB);
        mocks.authListener?.('token-account-b');
        finishFireflySessionReplacement(replacementId);

        expect(fireflySessionHolder.session).toBeNull();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledOnce();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledWith(EVENT_FIREFLY_SESSION_SWITCHED);
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(false);
    });

    test('fails closed when a replacement never commits another session', async () => {
        vi.useFakeTimers();
        const accountA = createSession('account-a');
        mocks.getSessionFromStorage.mockReturnValue(accountA);
        await fireflySessionHolder.resumeSession(accountA);
        beginFireflySessionReplacement();

        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.authListener?.(null);
        await vi.advanceTimersByTimeAsync(30_001);

        expect(fireflySessionHolder.session).toBeNull();
        expect(mocks.dispatchCustomEvent).toHaveBeenCalledOnce();
        expect(Reflect.get(fireflySessionHolder, 'unauthorized')).toBe(true);
    });

    test('does not let an older or unowned transition remove the active marker', () => {
        const olderReplacement = beginFireflySessionReplacement();
        const activeReplacement = beginFireflySessionReplacement();

        finishFireflySessionReplacement(olderReplacement);
        finishFireflySessionReplacement(undefined);

        expect(mocks.storage.get('firefly-session-replacement')).toContain(activeReplacement);

        finishFireflySessionReplacement(activeReplacement);
        expect(mocks.storage.has('firefly-session-replacement')).toBe(false);
    });

    test('treats an inaccessible local storage replacement marker as absent', () => {
        mocks.localStorageAccessError = new DOMException('Storage is blocked.', 'SecurityError');

        expect(beginFireflySessionReplacement()).toBeUndefined();
        expect(getOwnedFireflySessionReplacement()).toBeUndefined();
        expect(() => finishFireflySessionReplacement('replacement')).not.toThrow();
    });
});
