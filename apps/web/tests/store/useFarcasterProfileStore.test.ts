import { AsyncStatus } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    farcasterSessionHolder: { resumeSession: vi.fn() },
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/providers/farcaster/SessionHolder.js', () => ({
    farcasterSessionHolder: mocks.farcasterSessionHolder,
}));
vi.mock('#/providers/firefly/farcaster-hub-v3/getFarcasterProfileById.js', () => ({
    getFarcasterProfileById: vi.fn(),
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

import '#/store/useProfileStore/useFarcasterProfileStore.js';

function createState(session: unknown) {
    const state = {
        accounts: [],
        // isProUser set so revalidation skips the profile refresh roundtrip.
        currentProfile: session ? { profileId: 'farcaster-a', isProUser: false } : null,
        currentProfileSession: session,
        status: AsyncStatus.Idle,
    } as Record<string, unknown>;
    state.__setStatus__ = (status: AsyncStatus) => {
        state.status = status;
    };
    state.refreshCurrentAccount = vi.fn();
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

test('keeps status Idle while a persisted session revalidates', async () => {
    const session = { profileId: 'farcaster-a' };
    const state = createState(session);
    const statuses = trackStatusTransitions(state);
    let releaseResume!: () => void;
    mocks.farcasterSessionHolder.resumeSession.mockImplementationOnce(
        () => new Promise<void>((resolve) => (releaseResume = resolve)),
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.farcasterSessionHolder.resumeSession).toHaveBeenCalledOnce());

    expect(state.status).toBe(AsyncStatus.Idle);

    releaseResume();
    await hydration;

    expect(statuses).not.toContain(AsyncStatus.Pending);
    expect(mocks.farcasterSessionHolder.resumeSession).toHaveBeenCalledWith(session);
    expect(state.status).toBe(AsyncStatus.Idle);
});

test('stays Pending while there is no persisted session to render from', async () => {
    const state = createState(null);
    const statuses = trackStatusTransitions(state);
    mocks.farcasterSessionHolder.resumeSession.mockResolvedValue(undefined);

    await mocks.rehydrate!(state);

    expect(statuses).toContain(AsyncStatus.Pending);
    expect(mocks.farcasterSessionHolder.resumeSession).not.toHaveBeenCalled();
    expect(state.status).toBe(AsyncStatus.Idle);
});
