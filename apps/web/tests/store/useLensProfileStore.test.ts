import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, expect, test, vi } from 'vitest';

import { createLensLikeAccount } from '@tests/fixtures/lensAccount.js';

const mocks = vi.hoisted(() => ({
    captureException: vi.fn(),
    ensureProfileSessionInStore: vi.fn(),
    lensSessionHolder: {
        removeSession: vi.fn(),
        resumeSession: vi.fn(),
        transitionGeneration: 0,
    },
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('@dimensiondev/utils/bom', () => ({ bom: { window: {} } }));
vi.mock('#/helpers/createSelector.js', () => ({ createSelectors: (state: unknown) => state }));
vi.mock('#/helpers/isInternalLensHandle.js', () => ({ isInternalLensHandle: () => false }));
vi.mock('#/providers/lens/SessionHolder.js', () => ({ lensSessionHolder: mocks.lensSessionHolder }));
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

import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import type { Account } from '#/providers/types/Account.js';
import type { ProfileState } from '#/store/useProfileStore/createProfileState.js';
import '#/store/useProfileStore/useLensProfileStore.js';

function createAccount(profileId: string): Account {
    return createLensLikeAccount(profileId, {
        profileSource: Source.Lens,
        source: Source.Lens,
        type: SessionType.Lens,
    });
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
    state.clear = vi.fn(() => {
        state.accounts = [];
        state.currentProfile = null;
        state.currentProfileSession = null;
        state.status = AsyncStatus.Idle;
    });
    state.resetCurrentAccount = vi.fn(() => {
        state.currentProfile = null;
        state.currentProfileSession = null;
    });
    state.updateAccounts = (accounts) => {
        state.accounts = accounts;
    };
    state.updateCurrentAccount = (account) => {
        state.accounts = state.accounts.some((item) => item.profile.profileId === account.profile.profileId)
            ? state.accounts.map((item) => (item.profile.profileId === account.profile.profileId ? account : item))
            : [...state.accounts, account];
        state.currentProfile = account.profile;
        state.currentProfileSession = account.session;
    };
    state.upgrade = vi.fn();
    return state;
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.lensSessionHolder.transitionGeneration = 0;
    mocks.lensSessionHolder.removeSession.mockImplementation(() => {
        mocks.lensSessionHolder.transitionGeneration += 1;
    });
    // Mirrors the real holder, whose resumeSession bumps the generation the store
    // matches against in its finally block.
    mocks.lensSessionHolder.resumeSession.mockImplementation(() => {
        mocks.lensSessionHolder.transitionGeneration += 1;
    });
});

test('does not let hydration overwrite a newer interactive account switch', async () => {
    const accountA = createAccount('lens-a');
    const accountB = createAccount('lens-b');
    const state = createState(accountA);
    let releaseValidation!: () => void;
    mocks.ensureProfileSessionInStore.mockImplementation(
        async (_source: Source, profileState: ProfileState, isTransitionCurrent: () => boolean) => {
            await new Promise<void>((resolve) => {
                releaseValidation = resolve;
            });
            if (isTransitionCurrent()) profileState.updateCurrentAccount(accountA);
        },
    );

    const hydration = mocks.rehydrate!(state);
    await vi.waitFor(() => expect(mocks.ensureProfileSessionInStore).toHaveBeenCalledOnce());
    mocks.lensSessionHolder.transitionGeneration += 1;
    state.updateCurrentAccount(accountB);
    state.__setStatus__(AsyncStatus.Pending);
    releaseValidation();
    await hydration;

    expect(state.currentProfileSession).toBe(accountB.session);
    expect(state.status).toBe(AsyncStatus.Pending);
    expect(mocks.lensSessionHolder.resumeSession).not.toHaveBeenCalled();
    expect(state.clear).not.toHaveBeenCalled();
});

test('keeps persisted accounts after a transient SDK resume failure', async () => {
    const accountA = createAccount('lens-a');
    const state = createState(accountA);
    mocks.ensureProfileSessionInStore.mockResolvedValue(undefined);
    mocks.lensSessionHolder.resumeSession.mockImplementation(async () => {
        mocks.lensSessionHolder.transitionGeneration += 1;
        throw new Error('Lens unavailable');
    });

    await mocks.rehydrate!(state);

    expect(state.accounts).toEqual([accountA]);
    expect(state.currentProfileSession).toBe(accountA.session);
    expect(state.clear).not.toHaveBeenCalled();
    expect(mocks.lensSessionHolder.removeSession).toHaveBeenCalledOnce();
    expect(mocks.captureException).toHaveBeenCalledOnce();
    expect(state.status).toBe(AsyncStatus.Idle);
});

test('keeps status Idle while a persisted session revalidates', async () => {
    const accountA = createAccount('lens-a');
    const state = createState(accountA);
    const statuses: AsyncStatus[] = [];
    const setStatus = state.__setStatus__;
    state.__setStatus__ = (status: AsyncStatus) => {
        statuses.push(status);
        setStatus(status);
    };
    mocks.ensureProfileSessionInStore.mockResolvedValue(undefined);
    mocks.lensSessionHolder.resumeSession.mockResolvedValue(undefined);

    await mocks.rehydrate!(state);

    expect(statuses).not.toContain(AsyncStatus.Pending);
    expect(state.status).toBe(AsyncStatus.Idle);
    expect(mocks.lensSessionHolder.resumeSession).toHaveBeenCalledWith(accountA.session);
});

test('does not clear the newer account when hydration resume is superseded', async () => {
    const accountA = createAccount('lens-a');
    const accountB = createAccount('lens-b');
    const state = createState(accountA);
    mocks.ensureProfileSessionInStore.mockResolvedValue(undefined);
    mocks.lensSessionHolder.resumeSession.mockImplementation(async () => {
        mocks.lensSessionHolder.transitionGeneration += 2;
        state.updateCurrentAccount(accountB);
        throw new SessionTransitionSupersededError();
    });

    await mocks.rehydrate!(state);

    expect(state.currentProfileSession).toBe(accountB.session);
    expect(state.clear).not.toHaveBeenCalled();
    expect(mocks.lensSessionHolder.removeSession).not.toHaveBeenCalled();
    expect(mocks.captureException).not.toHaveBeenCalled();
});
