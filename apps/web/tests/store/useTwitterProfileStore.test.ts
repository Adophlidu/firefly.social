import { AsyncStatus, SessionType } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    fireflySession: null as unknown,
    getSession: vi.fn(),
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
    runInSafeAsync: vi.fn(),
    twitterAuthProvider: { login: vi.fn() },
    twitterSessionHolder: {
        clearSession: vi.fn(),
        logoutRemote: vi.fn(),
        removeSession: vi.fn(),
        resumeSession: vi.fn(),
    },
    addTwitterAccount: vi.fn(),
    fetchTwitterAccountProfile: vi.fn(),
    switchTwitterAccount: vi.fn(),
    forceTwitterSignOut: vi.fn(),
    checkTwitterAppCredentialError: vi.fn(),
    enqueueWarningMessage: vi.fn(),
    enqueueForbiddenMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
    openBindConflictModal: vi.fn(),
}));

vi.mock('@dimensiondev/constants/static', () => ({ HIDDEN_SECRET: '__hidden__' }));
vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('@dimensiondev/utils/runInSafe', () => ({ runInSafeAsync: mocks.runInSafeAsync }));
vi.mock('#/helpers/getBootSession.js', () => ({ getBootSession: mocks.getSession }));
vi.mock('#/constants/error.js', () => {
    class FetchError extends Error {}
    class FireflyAlreadyBoundError extends Error {
        constructor(
            public source: string,
            public profileId?: string,
            public session?: unknown,
        ) {
            super('already bound');
        }
    }
    return { FetchError, FireflyAlreadyBoundError };
});
vi.mock('#/controllers/openBindConflictModal.js', () => ({
    openBindConflictModal: mocks.openBindConflictModal,
}));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueForbiddenMessage: mocks.enqueueForbiddenMessage,
    enqueueMessageFromError: mocks.enqueueMessageFromError,
    enqueueWarningMessage: mocks.enqueueWarningMessage,
}));
vi.mock('#/providers/twitter/addTwitterAccount.js', () => ({
    addTwitterAccount: mocks.addTwitterAccount,
    fetchTwitterAccountProfile: mocks.fetchTwitterAccountProfile,
    switchTwitterAccount: mocks.switchTwitterAccount,
}));
vi.mock('#/providers/twitter/Auth.js', () => ({ TwitterAuthProvider: mocks.twitterAuthProvider }));
vi.mock('#/providers/twitter/AuthTransition.js', () => ({
    beginTwitterAuthTransition: vi.fn(() => ({})),
    isTwitterAuthTransitionCurrent: vi.fn(() => true),
    runTwitterAuthTransition: vi.fn((_transition: unknown, fn: (signal: unknown) => unknown) =>
        fn({ throwIfAborted: () => {} }),
    ),
    runTwitterAuthFollowUp: vi.fn((_transition: unknown, fn: (signal: unknown) => unknown) =>
        fn({ throwIfAborted: () => {} }),
    ),
    TwitterAuthBlockedError: class extends Error {},
    TwitterAuthTransitionSupersededError: class extends Error {},
}));
vi.mock('#/providers/twitter/checkTwitterAppCredentialError.js', () => ({
    checkTwitterAppCredentialError: mocks.checkTwitterAppCredentialError,
    isTwitterAppCredentialRevokedError: () => false,
}));
vi.mock('#/providers/twitter/forceSignOut.js', () => ({ forceTwitterSignOut: mocks.forceTwitterSignOut }));
vi.mock('#/providers/twitter/Session.js', () => ({
    TwitterSession: Object.assign(class TwitterSession {}, { from: vi.fn(() => ({})) }),
}));
vi.mock('#/providers/twitter/SessionHolder.js', () => ({
    twitterSessionHolder: mocks.twitterSessionHolder,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: mocks.fireflySession }) },
}));
vi.mock('#/store/useProfileStore/createProfileState.js', () => ({
    createProfileState: (
        _provider: unknown,
        options: { onRehydrateStorage: () => (state: unknown) => Promise<void> },
    ) => {
        mocks.rehydrate = options.onRehydrateStorage();
        return {};
    },
    customSelectors: {},
}));

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    clear: () => storage.clear(),
});

import '#/store/useProfileStore/useTwitterProfileStore.js';

import type { TwitterSession } from '#/providers/twitter/Session.js';

function createSession(): TwitterSession {
    return { profileId: '37168426', payload: {} } as unknown as TwitterSession;
}

function createState(session: TwitterSession | null) {
    const state = {
        accounts: [],
        currentProfile: session ? { profileId: session.profileId } : null,
        currentProfileSession: session,
        status: AsyncStatus.Idle,
    } as Record<string, unknown>;
    state.__setStatus__ = (status: AsyncStatus) => {
        state.status = status;
    };
    state.clear = vi.fn(() => {
        state.accounts = [];
        state.currentProfile = null;
        state.currentProfileSession = null;
        state.status = AsyncStatus.Idle;
    });
    state.upgrade = vi.fn();
    return state;
}

function trackStatusTransitions(state: ReturnType<typeof createState>) {
    const statuses: AsyncStatus[] = [];
    const original = state.__setStatus__ as (status: AsyncStatus) => void;
    (state.__setStatus__ as (status: AsyncStatus) => void) = (status) => {
        statuses.push(status);
        original(status);
    };
    return statuses;
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.fireflySession = null;
    localStorage.clear();
    mocks.runInSafeAsync.mockImplementation(async (fn: () => unknown) => fn());
    mocks.twitterAuthProvider.login.mockResolvedValue({ clientId: 'client-id' });
    mocks.fetchTwitterAccountProfile.mockResolvedValue({ profileId: '37168426' });
});

test('keeps status Idle while a persisted session revalidates', async () => {
    const session = createSession();
    const state = createState(session);
    const statuses = trackStatusTransitions(state);
    let releaseResume!: () => void;
    mocks.getSession.mockResolvedValue(null);
    mocks.twitterSessionHolder.resumeSession.mockImplementationOnce(
        () => new Promise<void>((resolve) => (releaseResume = resolve)),
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.twitterSessionHolder.resumeSession).toHaveBeenCalledOnce());

    // The persisted session can already render; flipping to Pending here is what
    // unmounts the streamed Following feed for the whole revalidation.
    expect(state.status).toBe(AsyncStatus.Idle);

    releaseResume();
    await hydration;

    // The holder resumes before the session lookup so reads stay personalized.
    expect(mocks.twitterSessionHolder.resumeSession.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.getSession.mock.invocationCallOrder[0],
    );
    expect(statuses).not.toContain(AsyncStatus.Pending);
    expect(state.status).toBe(AsyncStatus.Idle);
    expect(state.clear).not.toHaveBeenCalled();
});

test('stays Pending while restoring from the server cookie without a persisted session', async () => {
    const state = createState(null);
    const statuses = trackStatusTransitions(state);
    let releaseGetSession!: () => void;
    mocks.getSession.mockImplementationOnce(() => new Promise((resolve) => (releaseGetSession = () => resolve(null))));

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.getSession).toHaveBeenCalledOnce());

    expect(state.status).toBe(AsyncStatus.Pending);

    releaseGetSession();
    await hydration;

    // Signed out on the server too: nothing to restore.
    expect(statuses).toContain(AsyncStatus.Pending);
    expect(state.clear).toHaveBeenCalledOnce();
    expect(state.status).toBe(AsyncStatus.Idle);
});

function createServerSession(createdAtSeconds: number) {
    return {
        type: SessionType.Twitter,
        user: { id: '37168426' },
        token: { createdAt: createdAtSeconds },
    };
}

test('drops a stale server session quietly when the profile fetch fails', async () => {
    const state = createState(null);
    const error = new Error('Internal Server Error');
    mocks.getSession.mockResolvedValue(createServerSession(0));
    mocks.fetchTwitterAccountProfile.mockRejectedValueOnce(error);

    await mocks.rehydrate!(state);

    // The visitor did nothing on this page, so a failed background restore is reported, not toasted.
    expect(mocks.enqueueMessageFromError).not.toHaveBeenCalled();
    expect(mocks.captureException).toHaveBeenCalledWith('runtime-error', error, {
        handler: 'useTwitterProfileStore',
        op: 'restoreSession',
    });
    expect(state.clear).toHaveBeenCalledOnce();
    expect(mocks.twitterSessionHolder.removeSession).toHaveBeenCalledOnce();
});

test('toasts when a fresh X sign-in fails', async () => {
    const state = createState(null);
    const error = new Error('Internal Server Error');
    mocks.getSession.mockResolvedValue(createServerSession(Math.floor(Date.now() / 1000)));
    mocks.fetchTwitterAccountProfile.mockRejectedValueOnce(error);

    await mocks.rehydrate!(state);

    expect(mocks.enqueueMessageFromError).toHaveBeenCalledWith(error, expect.any(String));
    expect(state.clear).toHaveBeenCalledOnce();
});

function createSignedInState() {
    const session = createSession();
    const state = createState(session);
    state.accounts = [{ profile: { profileId: session.profileId }, session }];
    mocks.fireflySession = {};
    mocks.getSession.mockResolvedValue(createServerSession(0));
    return state;
}

test('skips the X round trips for a session revalidated within 6 hours', async () => {
    const state = createSignedInState();
    localStorage.setItem('twitter-revalidated-at', JSON.stringify({ profileId: '37168426', at: Date.now() - 60_000 }));

    await mocks.rehydrate!(state);

    expect(mocks.twitterSessionHolder.resumeSession).toHaveBeenCalledOnce();
    expect(mocks.twitterAuthProvider.login).not.toHaveBeenCalled();
    expect(mocks.fetchTwitterAccountProfile).not.toHaveBeenCalled();
    expect(mocks.addTwitterAccount).not.toHaveBeenCalled();
    expect(state.clear).not.toHaveBeenCalled();
});

test('revalidates a stale session and records when', async () => {
    const state = createSignedInState();
    localStorage.setItem(
        'twitter-revalidated-at',
        JSON.stringify({ profileId: '37168426', at: Date.now() - 7 * 60 * 60 * 1000 }),
    );

    await mocks.rehydrate!(state);

    expect(mocks.twitterAuthProvider.login).toHaveBeenCalledOnce();
    expect(mocks.fetchTwitterAccountProfile).toHaveBeenCalledOnce();
    const stored = JSON.parse(localStorage.getItem('twitter-revalidated-at')!) as { profileId: string; at: number };
    expect(stored.profileId).toBe('37168426');
    expect(Date.now() - stored.at).toBeLessThan(5_000);
});

test('revalidates when the cookie belongs to another account', async () => {
    const state = createSignedInState();
    localStorage.setItem('twitter-revalidated-at', JSON.stringify({ profileId: '37168426', at: Date.now() }));
    mocks.getSession.mockResolvedValue({ ...createServerSession(0), user: { id: '999' } });

    await mocks.rehydrate!(state);

    expect(mocks.twitterAuthProvider.login).toHaveBeenCalledOnce();
});

test('revalidates without a Firefly session so a half-login is restored', async () => {
    const state = createSignedInState();
    mocks.fireflySession = null;
    localStorage.setItem('twitter-revalidated-at', JSON.stringify({ profileId: '37168426', at: Date.now() }));

    await mocks.rehydrate!(state);

    expect(mocks.twitterAuthProvider.login).toHaveBeenCalledOnce();
});

test('opens BindConflictModal and clears NextAuth cookie without dropping Firefly on fresh X bind conflict', async () => {
    const { FireflyAlreadyBoundError } = await import('#/constants/error.js');
    const { TwitterSession } = await import('#/providers/twitter/Session.js');
    const state = createState(null);
    mocks.fireflySession = { profileId: '2713988180' };
    mocks.getSession.mockResolvedValue(createServerSession(Math.floor(Date.now() / 1000)));
    mocks.fetchTwitterAccountProfile.mockResolvedValue({ profileId: '37168426', handle: 'alice_x' });
    const conflictSession = new TwitterSession('37168426', 'tok', 0, 0, {} as never);
    mocks.addTwitterAccount.mockRejectedValueOnce(
        new FireflyAlreadyBoundError('Twitter' as never, '37168426', conflictSession),
    );

    await mocks.rehydrate!(state);

    expect(mocks.forceTwitterSignOut).toHaveBeenCalledOnce();
    expect(state.clear).not.toHaveBeenCalled();
    expect(mocks.openBindConflictModal).toHaveBeenCalledWith(
        expect.objectContaining({
            source: 'Twitter',
            accountLabel: '@alice_x',
            lookup: { twitterId: '37168426' },
            onSwitchAccount: expect.any(Function),
        }),
    );
});

test('toasts and clears NextAuth cookie without dropping Firefly on fresh X bind FetchError', async () => {
    const { FetchError } = await import('#/constants/error.js');
    const state = createState(null);
    mocks.fireflySession = { profileId: '2713988180' };
    mocks.getSession.mockResolvedValue(createServerSession(Math.floor(Date.now() / 1000)));
    const fetchError = new FetchError('POST 500 /exchange/bindTwitter', 'https://api.firefly.land', 500, '', '');
    mocks.addTwitterAccount.mockRejectedValueOnce(fetchError);

    await mocks.rehydrate!(state);

    expect(mocks.forceTwitterSignOut).toHaveBeenCalledOnce();
    expect(mocks.enqueueMessageFromError).toHaveBeenCalledWith(fetchError, expect.any(String));
    expect(state.clear).not.toHaveBeenCalled();
});
