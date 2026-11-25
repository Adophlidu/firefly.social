import { AsyncStatus } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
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
    forceTwitterSignOut: vi.fn(),
    checkTwitterAppCredentialError: vi.fn(),
    enqueueWarningMessage: vi.fn(),
    enqueueForbiddenMessage: vi.fn(),
    enqueueMessageFromError: vi.fn(),
}));

vi.mock('@dimensiondev/constants/static', () => ({ HIDDEN_SECRET: '__hidden__' }));
vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('@dimensiondev/utils/runInSafe', () => ({ runInSafeAsync: mocks.runInSafeAsync }));
vi.mock('next-auth/react', () => ({ getSession: mocks.getSession }));
vi.mock('#/constants/error.js', () => {
    class FetchError extends Error {}
    class FireflyAlreadyBoundError extends Error {}
    return { FetchError, FireflyAlreadyBoundError };
});
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueForbiddenMessage: mocks.enqueueForbiddenMessage,
    enqueueMessageFromError: mocks.enqueueMessageFromError,
    enqueueWarningMessage: mocks.enqueueWarningMessage,
}));
vi.mock('#/providers/twitter/addTwitterAccount.js', () => ({
    addTwitterAccount: mocks.addTwitterAccount,
    fetchTwitterAccountProfile: mocks.fetchTwitterAccountProfile,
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
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: null }) },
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
