import { AsyncStatus, SessionType } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    rehydrate: undefined as undefined | ((state: unknown) => Promise<void>),
    getBootSession: vi.fn(),
    signOut: vi.fn(),
    connectThirdPartySession: vi.fn(),
    reportThirdPartySessionError: vi.fn(),
    removeSession: vi.fn(),
}));

vi.mock('@dimensiondev/utils/bom', () => ({
    bom: { window: {}, location: { pathname: '/following/posts' } },
}));
vi.mock('next-auth/react', () => ({
    signOut: mocks.signOut,
}));
vi.mock('#/helpers/createSelector.js', () => ({
    createSelectors: (state: unknown) => state,
}));
vi.mock('#/helpers/getBootSession.js', () => ({
    getBootSession: mocks.getBootSession,
}));
vi.mock('#/providers/third-party/SessionHolder.js', () => ({
    thirdPartySessionHolder: {
        removeSession: mocks.removeSession,
    },
}));
vi.mock('#/providers/twitter/AuthTransition.js', () => ({
    runTwitterAuthCleanup: (fn: () => unknown) => fn(),
}));
vi.mock('#/services/connectThirdPartySession.js', () => ({
    connectThirdPartySession: mocks.connectThirdPartySession,
    reportThirdPartySessionError: mocks.reportThirdPartySessionError,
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

import { Source } from '@dimensiondev/enums';

import { FireflyAlreadyBoundError } from '#/constants/error.js';
import '#/store/useProfileStore/useThirdPartyProfileStore.js';

function createState(accounts: unknown[] = []) {
    return {
        accounts,
        status: AsyncStatus.Idle,
        upgrade: vi.fn(),
        clear: vi.fn(),
        __setStatus__: vi.fn(),
    };
}

function createRecentGoogleBootSession() {
    const nowSec = Math.floor(Date.now() / 1000);
    return {
        type: SessionType.Google,
        user: { id: 'google-sub-1', email: 'alice@gmail.com', image: 'https://example.com/a.png' },
        token: { id_token: 'id-tok', createdAt: nowSec, expiresAt: nowSec + 3600 },
    };
}

describe('useThirdPartyProfileStore conflict handling', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.signOut.mockResolvedValue(undefined);
    });

    it('clears the transient NextAuth cookie on FireflyAlreadyBoundError while preserving existing email state', async () => {
        const existingEmailAccount = {
            profile: { profileSource: Source.Email },
            session: { type: SessionType.Email, profileId: 'email-1' },
        };
        const state = createState([existingEmailAccount]);
        mocks.getBootSession.mockResolvedValueOnce(createRecentGoogleBootSession());
        const conflict = new FireflyAlreadyBoundError(Source.Google, 'google-sub-1');
        mocks.connectThirdPartySession.mockRejectedValueOnce(conflict);

        await mocks.rehydrate!(state);

        expect(mocks.signOut).toHaveBeenCalledWith({ redirect: false });
        expect(mocks.reportThirdPartySessionError).toHaveBeenCalledWith(
            conflict,
            expect.objectContaining({ type: SessionType.Google }),
            { email: 'alice@gmail.com', image: 'https://example.com/a.png' },
        );
        expect(state.clear).not.toHaveBeenCalled();
        expect(mocks.removeSession).not.toHaveBeenCalled();
    });

    it('preserves an existing Email account when a new Google connect fails with a non-conflict error', async () => {
        const existingEmailAccount = {
            profile: { profileSource: Source.Email },
            session: { type: SessionType.Email, profileId: 'email-1' },
        };
        const state = createState([existingEmailAccount]);
        mocks.getBootSession.mockResolvedValueOnce(createRecentGoogleBootSession());
        mocks.connectThirdPartySession.mockRejectedValueOnce(new Error('500'));
        mocks.reportThirdPartySessionError.mockReturnValueOnce(false);

        await mocks.rehydrate!(state);

        expect(mocks.signOut).toHaveBeenCalledWith({ redirect: false });
        expect(state.clear).not.toHaveBeenCalled();
        expect(mocks.removeSession).not.toHaveBeenCalled();
    });

    it('clears local state on unexpected error when no prior third-party account existed', async () => {
        const state = createState([]);
        mocks.getBootSession.mockResolvedValueOnce(createRecentGoogleBootSession());
        mocks.connectThirdPartySession.mockRejectedValueOnce(new Error('500'));
        mocks.reportThirdPartySessionError.mockReturnValueOnce(false);

        await mocks.rehydrate!(state);

        expect(mocks.signOut).toHaveBeenCalledWith({ redirect: false });
        expect(state.clear).toHaveBeenCalledOnce();
        expect(mocks.removeSession).toHaveBeenCalledOnce();
    });
});
