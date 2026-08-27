import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    ensureFireflyLensSessionInStore: vi.fn(),
    fireflyLensSessionHolder: {
        removeSession: vi.fn(),
        resumeSession: vi.fn(),
        transitionGeneration: 0,
    },
    fireflySessionHolder: { session: {} as unknown },
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
}));

vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: mocks.fireflySessionHolder }));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: mocks.fireflyLensSessionHolder,
}));
vi.mock('#/services/ensureFireflyLensSessionInStore.js', () => ({
    ensureFireflyLensSessionInStore: mocks.ensureFireflyLensSessionInStore,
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
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        persist: {
            hasHydrated: () => true,
            onFinishHydration: vi.fn(),
        },
    },
}));

import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import type { Account } from '#/providers/types/Account.js';
import type { ProfileState } from '#/store/useProfileStore/createProfileState.js';
import '#/store/useProfileStore/useFireflyLensProfileStore.js';

function createAccount(profileId: string): Account {
    return {
        profile: {
            displayName: profileId,
            handle: profileId,
            pfp: '',
            profileId,
            profileSource: Source.FireflyLens,
            source: Source.Lens,
        },
        session: {
            createdAt: 0,
            expiresAt: Number.POSITIVE_INFINITY,
            parent: null,
            profileId,
            refreshToken: `refresh-${profileId}`,
            serialize: vi.fn(() => profileId),
            token: `token-${profileId}`,
            type: SessionType.FireflyLens,
        } as unknown as FireflyLensSession,
    } as unknown as Account;
}

function createState(initial: Account): ProfileState {
    const state = {
        accounts: [initial],
        currentProfile: initial.profile,
        currentProfileSession: initial.session,
        status: AsyncStatus.Idle,
    } as ProfileState;
    state.__setStatus__ = (status) => {
        state.status = status;
    };
    state.addAccount = (account, setAsCurrent) => {
        state.accounts = [account];
        if (setAsCurrent) {
            state.currentProfile = account.profile;
            state.currentProfileSession = account.session;
        }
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

beforeEach(() => {
    vi.clearAllMocks();
    mocks.fireflyLensSessionHolder.transitionGeneration = 0;
    mocks.fireflySessionHolder.session = {};
});

test('does not resume a recovered Firefly Lens session after logout revokes hydration ownership', async () => {
    const account = createAccount('firefly-lens-a');
    const state = createState(account);
    let releaseRecovery!: () => void;
    mocks.ensureFireflyLensSessionInStore.mockImplementation(
        async (profileState: ProfileState, isTransitionCurrent: () => boolean) => {
            await new Promise<void>((resolve) => {
                releaseRecovery = resolve;
            });
            if (isTransitionCurrent()) profileState.addAccount(account, true);
        },
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.ensureFireflyLensSessionInStore).toHaveBeenCalledOnce());
    mocks.fireflyLensSessionHolder.transitionGeneration += 1;
    mocks.fireflySessionHolder.session = null;
    state.clear();
    releaseRecovery();
    await hydration;

    expect(state.accounts).toEqual([]);
    expect(mocks.fireflyLensSessionHolder.resumeSession).not.toHaveBeenCalled();
});
