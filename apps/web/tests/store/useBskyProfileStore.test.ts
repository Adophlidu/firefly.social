import { AsyncStatus } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    bskySessionHolder: {
        removeSession: vi.fn(),
        resumeSession: vi.fn(),
    },
    ensureProfileSessionInStore: vi.fn(),
    logger: { error: vi.fn() },
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/libs/Logger.js', () => ({ logger: mocks.logger }));
vi.mock('#/providers/bsky/getBskyProfileById.js', () => ({ getBskyProfileById: vi.fn() }));
vi.mock('#/providers/bsky/SessionHolder.js', () => ({ bskySessionHolder: mocks.bskySessionHolder }));
vi.mock('#/services/ensureProfileSessionInStore.js', () => ({
    ensureProfileSessionInStore: mocks.ensureProfileSessionInStore,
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

import '#/store/useProfileStore/useBskyProfileStore.js';

function createState(session: unknown) {
    const state = {
        accounts: [],
        currentProfile: session ? { profileId: 'did:plc:a' } : null,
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
});

test('keeps status Idle and resumes the holder before validation while a persisted session revalidates', async () => {
    const persistedSession = { profileId: 'did:plc:a' };
    const refreshedSession = { profileId: 'did:plc:a', refreshed: true };
    const state = createState(persistedSession);
    const statuses = trackStatusTransitions(state);
    let releaseValidation!: () => void;
    mocks.ensureProfileSessionInStore.mockImplementationOnce(
        () =>
            new Promise<void>((resolve) => {
                releaseValidation = () => {
                    state.currentProfileSession = refreshedSession;
                    resolve();
                };
            }),
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.bskySessionHolder.resumeSession).toHaveBeenCalledOnce());

    // The holder must be live before validation completes: its agent is the public
    // one until resume, and consumers no longer wait out the validation.
    expect(mocks.bskySessionHolder.resumeSession).toHaveBeenCalledWith(persistedSession);
    expect(mocks.ensureProfileSessionInStore).toHaveBeenCalled();
    expect(state.status).toBe(AsyncStatus.Idle);

    releaseValidation();
    await hydration;

    expect(statuses).not.toContain(AsyncStatus.Pending);
    expect(mocks.bskySessionHolder.resumeSession).toHaveBeenCalledTimes(2);
    expect(mocks.bskySessionHolder.resumeSession).toHaveBeenLastCalledWith(refreshedSession);
    expect(mocks.bskySessionHolder.removeSession).not.toHaveBeenCalled();
    expect(state.status).toBe(AsyncStatus.Idle);
});

test('drops the holder session when validation clears the store', async () => {
    const persistedSession = { profileId: 'did:plc:a' };
    const state = createState(persistedSession);
    mocks.bskySessionHolder.resumeSession.mockResolvedValue(undefined);
    mocks.ensureProfileSessionInStore.mockImplementationOnce(async () => {
        state.currentProfileSession = null;
    });

    await mocks.rehydrate!(state);

    expect(mocks.bskySessionHolder.resumeSession).toHaveBeenCalledTimes(1);
    expect(mocks.bskySessionHolder.removeSession).toHaveBeenCalledOnce();
    expect(state.status).toBe(AsyncStatus.Idle);
});

test('stays Pending while there is no persisted session to render from', async () => {
    const state = createState(null);
    const statuses = trackStatusTransitions(state);
    mocks.ensureProfileSessionInStore.mockResolvedValue(undefined);

    await mocks.rehydrate!(state);

    expect(statuses).toContain(AsyncStatus.Pending);
    expect(mocks.bskySessionHolder.resumeSession).not.toHaveBeenCalled();
    expect(state.status).toBe(AsyncStatus.Idle);
});
