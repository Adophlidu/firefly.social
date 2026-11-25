import { AsyncStatus } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createDummyProfile: vi.fn(),
    fireflySessionHolder: { resumeSession: vi.fn() },
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
}));

vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('#/constants/error.js', () => {
    class FetchError extends Error {}
    return { FetchError };
});
vi.mock('#/helpers/createDummyProfile.js', () => ({ createDummyProfile: mocks.createDummyProfile }));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: mocks.fireflySessionHolder,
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

import '#/store/useProfileStore/useFireflyProfileStore.js';

function createState(session: unknown) {
    const state = {
        accounts: [],
        currentProfile: session ? { profileId: 'firefly' } : null,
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
    state.updateCurrentAccount = vi.fn((account: { profile: unknown; session: unknown }) => {
        state.currentProfile = account.profile;
        state.currentProfileSession = account.session;
    });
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
    const session = { profileId: 'firefly-1' };
    const state = createState(session);
    const statuses = trackStatusTransitions(state);
    const dummyProfile = { profileId: 'firefly-1' };
    mocks.createDummyProfile.mockReturnValue(dummyProfile);
    let releaseResume!: () => void;
    mocks.fireflySessionHolder.resumeSession.mockImplementationOnce(
        () => new Promise<void>((resolve) => (releaseResume = resolve)),
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.fireflySessionHolder.resumeSession).toHaveBeenCalledOnce());

    expect(state.status).toBe(AsyncStatus.Idle);

    releaseResume();
    await hydration;

    expect(statuses).not.toContain(AsyncStatus.Pending);
    expect(state.updateCurrentAccount).toHaveBeenCalledWith({ profile: dummyProfile, session });
    expect(state.status).toBe(AsyncStatus.Idle);
});

test('stays Pending while there is no persisted session to render from', async () => {
    const state = createState(null);
    const statuses = trackStatusTransitions(state);

    await mocks.rehydrate!(state);

    expect(statuses).toContain(AsyncStatus.Pending);
    expect(state.clear).toHaveBeenCalledOnce();
    expect(state.status).toBe(AsyncStatus.Idle);
    expect(mocks.fireflySessionHolder.resumeSession).not.toHaveBeenCalled();
});
