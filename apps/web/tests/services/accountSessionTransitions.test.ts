import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';

const mocks = vi.hoisted(() => ({
    cancelAndRemoveFollowingQueries: vi.fn(),
    captureException: vi.fn(),
    closeLoginModal: vi.fn(),
    createLensAccount: vi.fn(),
    deleteMetrics: vi.fn(),
    downloadAccounts: vi.fn(),
    ensureSessionIsValid: vi.fn(),
    ensureCreatedFireflyWallet: vi.fn(),
    beginFireflySessionReplacement: vi.fn(),
    buildFireflyLensSessionFromResponse: vi.fn(),
    finishFireflySessionReplacement: vi.fn(),
    fireflyLensProfileState: {
        clear: vi.fn(),
    },
    fireflyLensSessionHolder: {
        removeSession: vi.fn(),
    },
    fireflySessionHolder: {
        session: null as unknown,
        resumeSession: vi.fn(),
        removeSession: vi.fn(),
    },
    getAllConnectionsFormatted: vi.fn(),
    getOwnedFireflySessionReplacement: vi.fn(),
    getAllProfiles: vi.fn(),
    getProfileState: vi.fn(),
    populateFireflyLensAccount: vi.fn(),
    twitterLogin: vi.fn(),
    twitterSessionHolder: {
        session: null as unknown,
        clearSession: vi.fn(),
        logoutRemote: vi.fn(),
        resumeSession: vi.fn(),
    },
    socialSessionHolder: {
        session: null as unknown,
        removeSession: vi.fn(),
        resumeSession: vi.fn(),
    },
    thirdPartyProfileState: {
        accounts: [] as Account[],
        clear: vi.fn(),
    },
    resetPreferences: vi.fn(),
    restoreFireflySession: vi.fn(),
    confirmFireflyConflict: vi.fn(),
    verifyAndGetPassword: vi.fn(),
    writeHomeSessionHint: vi.fn(),
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: mocks.captureException,
    ExceptionId: { RUNTIME_ERROR: 'runtime-error' },
}));
vi.mock('next-auth/react', () => ({ signOut: vi.fn() }));
vi.mock('#/helpers/followingQueryKeys.js', () => ({
    cancelAndRemoveFollowingQueries: mocks.cancelAndRemoveFollowingQueries,
}));
vi.mock('#/helpers/ensureCreatedFireflyWallet.js', () => ({
    ensureCreatedFireflyWallet: mocks.ensureCreatedFireflyWallet,
}));
vi.mock('#/helpers/getProfileState.js', () => ({ getProfileState: mocks.getProfileState }));
vi.mock('#/helpers/getAllProfiles.js', () => ({ getAllProfiles: mocks.getAllProfiles }));
vi.mock('#/helpers/homeSessionHint.js', () => ({ writeHomeSessionHint: mocks.writeHomeSessionHint }));
vi.mock('#/controllers/openConfirmFireflyModal.js', () => ({
    openAndWaitForCloseConfirmFireflyModal: mocks.confirmFireflyConflict,
}));
vi.mock('#/controllers/openLoginModal.js', () => ({ closeLoginModal: mocks.closeLoginModal }));
vi.mock('#/helpers/resolveSessionHolder.js', () => ({
    resolveSessionHolder: () => mocks.socialSessionHolder,
    resolveSessionHolderFromProfileSource: () => mocks.socialSessionHolder,
}));
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: mocks.getAllConnectionsFormatted,
}));
vi.mock('#/providers/firefly/metrics/deleteMetrics.js', () => ({ deleteMetrics: mocks.deleteMetrics }));
vi.mock('#/providers/firefly/lens-account/createLensAccount.js', () => ({
    createLensAccount: mocks.createLensAccount,
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    beginFireflySessionReplacement: mocks.beginFireflySessionReplacement,
    finishFireflySessionReplacement: mocks.finishFireflySessionReplacement,
    fireflySessionHolder: mocks.fireflySessionHolder,
    getOwnedFireflySessionReplacement: mocks.getOwnedFireflySessionReplacement,
}));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: mocks.fireflyLensSessionHolder,
}));
vi.mock('#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js', () => ({
    buildFireflyLensSessionFromResponse: mocks.buildFireflyLensSessionFromResponse,
}));
vi.mock('#/providers/firefly-lens/populateFireflyLensAccount.js', () => ({
    populateFireflyLensAccount: mocks.populateFireflyLensAccount,
}));
vi.mock('#/providers/twitter/Auth.js', () => ({ TwitterAuthProvider: { login: mocks.twitterLogin } }));
vi.mock('#/providers/twitter/SessionHolder.js', () => ({ twitterSessionHolder: mocks.twitterSessionHolder }));
vi.mock('#/services/metrics.js', () => ({ downloadAccounts: mocks.downloadAccounts }));
vi.mock('#/services/ensureSessionIsValid.js', () => ({ ensureSessionIsValid: mocks.ensureSessionIsValid }));
vi.mock('#/services/restoreFireflySession.js', () => ({ restoreFireflySession: mocks.restoreFireflySession }));
vi.mock('#/services/verifyAndGetPassword.js', () => ({ verifyAndGetPassword: mocks.verifyAndGetPassword }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => mocks.getProfileState(Source.Firefly) },
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { getState: () => mocks.fireflyLensProfileState },
}));
vi.mock('#/store/useProfileStore/useThirdPartyProfileStore.js', () => ({
    useThirdPartyProfileStore: { getState: () => mocks.thirdPartyProfileState },
}));
vi.mock('#/store/usePreferenceStore.js', () => ({
    usePreferencesState: { getState: () => ({ resetPreferences: mocks.resetPreferences }) },
}));

import type { FireflySession } from '#/providers/firefly/Session.js';
import { TwitterAuthTransitionSupersededError } from '#/providers/twitter/AuthTransition.js';
import type { Account } from '#/providers/types/Account.js';
import {
    addAccount,
    addAccounts,
    autoCreateLensAccount,
    removeAccountByProfileId,
    removeAllAccounts,
    resumeFireflySession,
    switchAccount,
} from '#/services/account.js';
import type { ProfileState } from '#/store/useProfileStore/createProfileState.js';

function createSession(profileId: string): FireflySession {
    return {
        createdAt: 0,
        expiresAt: Number.POSITIVE_INFINITY,
        jwtPayload: null,
        parent: null,
        payload: { uid: profileId },
        profileId,
        serialize: vi.fn(() => profileId),
        token: `token-${profileId}`,
        type: SessionType.Firefly,
    } as unknown as FireflySession;
}

function createAccount(profileId: string): Account {
    return {
        profile: {
            profileId,
            profileSource: Source.Firefly,
            source: Source.Farcaster,
            handle: profileId,
            displayName: profileId,
            pfp: '',
        },
        session: createSession(profileId),
    } as unknown as Account;
}

function createState(initial: Account): ProfileState {
    const state = {
        status: AsyncStatus.Idle,
        accounts: [initial],
        currentProfile: initial.profile,
        currentProfileSession: initial.session,
    } as ProfileState;

    state.__setStatus__ = (status) => {
        state.status = status;
    };
    state.updateAccounts = (accounts) => {
        state.accounts = accounts;
    };
    state.updateCurrentAccount = (account) => {
        state.currentProfile = account.profile;
        state.currentProfileSession = account.session;
        state.accounts = state.accounts.some((item) => item.session.profileId === account.session.profileId)
            ? state.accounts.map((item) => (item.session.profileId === account.session.profileId ? account : item))
            : [...state.accounts, account];
    };
    state.addAccount = (account, setAsCurrent) => {
        state.accounts = state.accounts.some((item) => item.session.profileId === account.session.profileId)
            ? state.accounts.map((item) => (item.session.profileId === account.session.profileId ? account : item))
            : [...state.accounts, account];
        if (setAsCurrent) {
            state.currentProfile = account.profile;
            state.currentProfileSession = account.session;
        }
    };
    state.removeAccount = (account) => {
        state.accounts = state.accounts.filter((item) => item.session.profileId !== account.session.profileId);
        if (state.currentProfile?.profileId === account.profile.profileId) {
            state.currentProfile = null;
            state.currentProfileSession = null;
        }
    };
    state.refreshCurrentAccount = vi.fn();
    state.resetCurrentAccount = () => {
        state.currentProfile = null;
        state.currentProfileSession = null;
    };
    state.clear = () => {
        state.status = AsyncStatus.Idle;
        state.accounts = [];
        state.currentProfile = null;
        state.currentProfileSession = null;
    };
    return state;
}

function connection(profileId: string) {
    return {
        fireflyAccount: { uid: profileId, avatar: `${profileId}.png`, displayName: profileId },
        __origin__: {
            account: [{ uid: profileId, avatar: `${profileId}.png`, connected: true, displayName: profileId }],
        },
    };
}

describe('resumeFireflySession identity transaction', () => {
    let state: ProfileState;

    beforeEach(() => {
        vi.clearAllMocks();
        queryClient.clear();
        mocks.getOwnedFireflySessionReplacement.mockReturnValue('replacement-1');
        const accountA = {
            ...createAccount('account-a'),
            fireflySession: createSession('parent-a'),
            origin: 'sync',
        } as Account;
        state = createState(accountA);
        mocks.getProfileState.mockReturnValue(state);
        mocks.fireflySessionHolder.session = accountA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.fireflySessionHolder.removeSession.mockImplementation(() => {
            mocks.fireflySessionHolder.session = null;
        });
    });

    test('stages the same B identity in storage and holder before the first B request', async () => {
        mocks.getAllConnectionsFormatted.mockImplementation(async () => {
            expect(state.status).toBe(AsyncStatus.Pending);
            expect(state.currentProfileSession?.profileId).toBe('account-b');
            expect((mocks.fireflySessionHolder.session as FireflySession).profileId).toBe('account-b');
            return connection('account-b');
        });

        await resumeFireflySession(createAccount('account-b'), undefined, 'replacement-1');

        expect(state.status).toBe(AsyncStatus.Idle);
        expect(state.currentProfileSession?.profileId).toBe('account-b');
        expect(mocks.writeHomeSessionHint).toHaveBeenLastCalledWith('1');
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledOnce();
        expect(queryClient.getQueryData(queryMyAllConnections.queryKey)).toEqual(connection('account-b'));
    });

    test('uses the connected B profile instead of an older disconnected A row', async () => {
        const connections = {
            ...connection('account-b'),
            __origin__: {
                account: [
                    { uid: 'account-a', connected: false, displayName: 'Account A' },
                    { uid: 'account-b', connected: true, displayName: 'Account B' },
                ],
            },
        };
        mocks.getAllConnectionsFormatted.mockResolvedValue(connections);

        await resumeFireflySession(createAccount('account-b'));

        expect(state.currentProfile?.profileId).toBe('account-b');
        expect(state.currentProfile?.displayName).toBe('account-b');
        expect(queryClient.getQueryData(queryMyAllConnections.queryKey)).toBe(connections);
    });

    test('does not commit a response that finishes after its transition is aborted', async () => {
        const controller = new AbortController();
        let releaseConnections!: (value: ReturnType<typeof connection>) => void;
        mocks.getAllConnectionsFormatted.mockImplementation(
            (signal?: AbortSignal) =>
                new Promise<ReturnType<typeof connection>>((resolve) => {
                    expect(signal).toBe(controller.signal);
                    releaseConnections = resolve;
                }),
        );

        const transition = resumeFireflySession(createAccount('account-b'), controller.signal, 'replacement-1');
        await vi.waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledOnce());
        controller.abort(new DOMException('Stopped.', 'AbortError'));
        releaseConnections(connection('account-b'));

        await expect(transition).rejects.toMatchObject({ name: 'AbortError' });
        expect(state.currentProfileSession?.profileId).toBe('account-a');
        expect(mocks.writeHomeSessionHint).not.toHaveBeenCalledWith('1');
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledOnce();
    });

    test('restores the full A store and holder when B fails', async () => {
        const accountA = state.accounts[0]!;
        mocks.getAllConnectionsFormatted.mockRejectedValue(new Error('upstream failed'));

        await expect(resumeFireflySession(createAccount('account-b'), undefined, 'replacement-1')).rejects.toThrow(
            'upstream failed',
        );

        expect(state).toMatchObject({
            status: AsyncStatus.Idle,
            accounts: [accountA],
            currentProfile: accountA.profile,
            currentProfileSession: accountA.session,
        });
        expect(mocks.fireflySessionHolder.session).toBe(accountA.session);
        expect(state.accounts[0]).toMatchObject({ fireflySession: accountA.fireflySession, origin: 'sync' });
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledOnce();
    });

    test('does not let a delayed B response overwrite a newer C commit', async () => {
        let releaseB!: (value: ReturnType<typeof connection>) => void;
        const delayedB = new Promise<ReturnType<typeof connection>>((resolve) => {
            releaseB = resolve;
        });
        mocks.getAllConnectionsFormatted.mockReturnValueOnce(delayedB).mockResolvedValueOnce(connection('account-c'));

        const transitionB = resumeFireflySession(createAccount('account-b'), undefined, 'replacement-1');
        await vi.waitFor(() => expect(mocks.getAllConnectionsFormatted).toHaveBeenCalledOnce());
        await resumeFireflySession(createAccount('account-c'), undefined, 'replacement-1');
        releaseB(connection('account-b'));

        await expect(transitionB).rejects.toThrow('superseded');
        expect(state.status).toBe(AsyncStatus.Idle);
        expect(state.currentProfileSession?.profileId).toBe('account-c');
        expect((mocks.fireflySessionHolder.session as FireflySession).profileId).toBe('account-c');
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledOnce();
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledWith('replacement-1');
    });

    test('clears the active generation and returns Idle when staging persistence throws', async () => {
        const updateAccounts = state.updateAccounts;
        state.updateAccounts = vi.fn((accounts) => {
            state.updateAccounts = updateAccounts;
            state.updateAccounts(accounts);
            throw new DOMException('Storage quota exceeded.', 'QuotaExceededError');
        });

        await expect(resumeFireflySession(createAccount('account-b'))).rejects.toThrow('Storage quota exceeded');
        expect(state.status).toBe(AsyncStatus.Idle);
        expect((mocks.fireflySessionHolder.session as FireflySession).profileId).toBe('account-a');

        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('account-c'));
        await resumeFireflySession(createAccount('account-c'));
        expect(state.currentProfileSession?.profileId).toBe('account-c');
    });

    test('fails closed and does not poison the next transition when restore persistence throws', async () => {
        const updateAccounts = state.updateAccounts;
        let updateCount = 0;
        state.updateAccounts = vi.fn((accounts) => {
            updateCount += 1;
            if (updateCount === 2) throw new DOMException('Restore failed.', 'QuotaExceededError');
            updateAccounts(accounts);
        });
        mocks.getAllConnectionsFormatted.mockRejectedValueOnce(new Error('upstream failed'));

        await expect(resumeFireflySession(createAccount('account-b'), undefined, 'replacement-1')).rejects.toThrow(
            'upstream failed',
        );
        expect(state.status).toBe(AsyncStatus.Idle);
        expect(mocks.fireflySessionHolder.session).toBeNull();
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledOnce();

        state.updateAccounts = updateAccounts;
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('account-c'));
        await resumeFireflySession(createAccount('account-c'));
        expect(state.currentProfileSession?.profileId).toBe('account-c');
    });
});

function createTwitterAccount(profileId: string): Account {
    return {
        profile: {
            profileId,
            profileSource: Source.Twitter,
            source: Source.Twitter,
            handle: profileId,
            displayName: profileId,
            pfp: '',
        },
        session: {
            createdAt: 0,
            expiresAt: Number.POSITIVE_INFINITY,
            parent: null,
            payload: {
                accessToken: '',
                accessTokenSecret: '',
                clientId: profileId,
                consumerKey: '',
                consumerSecret: '',
            },
            profileId,
            serialize: vi.fn(() => profileId),
            token: '',
            type: SessionType.Twitter,
        },
    } as unknown as Account;
}

function createFarcasterAccount(profileId: string): Account {
    return {
        profile: {
            profileId,
            profileSource: Source.Farcaster,
            source: Source.Farcaster,
            handle: profileId,
            displayName: profileId,
            pfp: '',
        },
        session: {
            createdAt: 0,
            expiresAt: Number.POSITIVE_INFINITY,
            parent: null,
            profileId,
            serialize: vi.fn(() => profileId),
            token: `token-${profileId}`,
            type: SessionType.Farcaster,
        },
    } as unknown as Account;
}

function createLensAccount(profileId: string, fireflyProfileId: string): Account {
    return {
        profile: {
            profileId,
            profileSource: Source.Lens,
            source: Source.Lens,
            handle: profileId,
            displayName: profileId,
            pfp: '',
        },
        session: {
            createdAt: 0,
            expiresAt: Number.POSITIVE_INFINITY,
            parent: null,
            profileId,
            serialize: vi.fn(() => profileId),
            token: `token-${profileId}`,
            type: SessionType.Lens,
        },
        fireflySession: createSession(fireflyProfileId),
    } as unknown as Account;
}

beforeEach(() => {
    mocks.ensureSessionIsValid.mockImplementation(async (session) => session);
});

describe('switchAccount Twitter rollback transaction', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('a superseded rollback cannot clear or invalidate the newer account switch', async () => {
        const accountA = createTwitterAccount('account-a');
        const accountB = createTwitterAccount('account-b');
        const accountC = createTwitterAccount('account-c');
        const state = createState(accountA);
        mocks.getProfileState.mockReturnValue(state);
        mocks.twitterSessionHolder.session = accountA.session;
        mocks.twitterSessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.twitterSessionHolder.session = session;
        });
        mocks.twitterSessionHolder.clearSession.mockImplementation(() => {
            mocks.twitterSessionHolder.session = null;
        });
        mocks.twitterSessionHolder.logoutRemote.mockResolvedValue(undefined);

        let finishRollback!: (value: object) => void;
        mocks.twitterLogin
            .mockRejectedValueOnce(new Error('B login failed'))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishRollback = resolve;
                }),
            )
            .mockResolvedValueOnce({ account: 'account-c' });

        const switchToB = switchAccount(accountB);
        await vi.waitFor(() => expect(mocks.twitterLogin).toHaveBeenCalledTimes(2));
        const switchToC = switchAccount(accountC);
        finishRollback({ account: 'account-a' });

        await expect(switchToB).rejects.toBeInstanceOf(TwitterAuthTransitionSupersededError);
        await switchToC;

        expect(mocks.twitterSessionHolder.clearSession).not.toHaveBeenCalled();
        expect(state.status).toBe(AsyncStatus.Idle);
        expect(state.currentProfileSession?.profileId).toBe('account-c');
        expect((mocks.twitterSessionHolder.session as { profileId: string }).profileId).toBe('account-c');
    });
});

describe('account switch preflight ordering', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.ensureSessionIsValid.mockImplementation(async (session) => session);
    });

    test('a slower Firefly restore cannot overwrite a newer account', async () => {
        const accountA = createAccount('account-a');
        const state = createState(accountA);
        const fireflyB = createSession('firefly-b');
        const fireflyC = createSession('firefly-c');
        let releaseB!: (session: FireflySession) => void;
        const delayedB = new Promise<FireflySession>((resolve) => {
            releaseB = resolve;
        });
        mocks.getProfileState.mockReturnValue(state);
        mocks.fireflySessionHolder.session = accountA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.restoreFireflySession.mockReturnValueOnce(delayedB).mockResolvedValueOnce(fireflyC);
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-c'));

        const switchToB = resumeFireflySession(createFarcasterAccount('social-b'));
        await vi.waitFor(() => expect(mocks.restoreFireflySession).toHaveBeenCalledOnce());
        await resumeFireflySession(createFarcasterAccount('social-c'));
        releaseB(fireflyB);

        await expect(switchToB).rejects.toThrow('superseded');
        expect(state.currentProfileSession?.profileId).toBe('firefly-c');
        expect((mocks.fireflySessionHolder.session as FireflySession).profileId).toBe('firefly-c');
    });

    test('a slower social validation cannot overwrite a newer account', async () => {
        const accountA = createFarcasterAccount('account-a');
        const accountB = createFarcasterAccount('account-b');
        const accountC = createFarcasterAccount('account-c');
        const state = createState(accountA);
        let releaseB!: (session: Account['session']) => void;
        const delayedB = new Promise<Account['session']>((resolve) => {
            releaseB = resolve;
        });
        mocks.getProfileState.mockReturnValue(state);
        mocks.socialSessionHolder.session = accountA.session;
        mocks.socialSessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.socialSessionHolder.session = session;
        });
        mocks.ensureSessionIsValid.mockReturnValueOnce(delayedB).mockResolvedValueOnce(accountC.session);

        const switchToB = switchAccount(accountB);
        await vi.waitFor(() => expect(mocks.ensureSessionIsValid).toHaveBeenCalledOnce());
        await switchAccount(accountC);
        releaseB(accountB.session);

        await expect(switchToB).rejects.toThrow('superseded');
        expect(state.currentProfileSession?.profileId).toBe('account-c');
        expect((mocks.socialSessionHolder.session as { profileId: string }).profileId).toBe('account-c');
    });
});

describe('removeAccount Firefly cleanup ordering', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.socialSessionHolder.removeSession.mockImplementation(() => {
            mocks.socialSessionHolder.session = null;
        });
        mocks.fireflySessionHolder.removeSession.mockImplementation(() => {
            mocks.fireflySessionHolder.session = null;
        });
    });

    test('retains the Firefly Bearer for metrics cleanup after revoking client access', async () => {
        const account = createFarcasterAccount('social-account');
        const state = createState(account);
        const fireflySession = createSession('firefly-account');
        mocks.getProfileState.mockReturnValue(state);
        mocks.fireflySessionHolder.session = fireflySession;
        mocks.verifyAndGetPassword.mockResolvedValue('passcode');
        mocks.downloadAccounts.mockImplementation(async () => {
            expect(mocks.writeHomeSessionHint).toHaveBeenLastCalledWith('0');
            expect(mocks.cancelAndRemoveFollowingQueries).toHaveBeenCalledOnce();
            expect(mocks.fireflySessionHolder.session).toBe(fireflySession);
            return [
                {
                    metaInfo: {
                        platform: 'farcaster',
                        profileId: account.profile.profileId,
                        profileHandle: account.profile.handle,
                        name: account.profile.displayName,
                        avatar: account.profile.pfp,
                    },
                },
            ];
        });
        mocks.deleteMetrics.mockImplementation(async () => {
            expect(mocks.fireflySessionHolder.session).toBe(fireflySession);
        });

        await removeAccountByProfileId(Source.Farcaster, account.profile.profileId);

        expect(mocks.deleteMetrics).toHaveBeenCalledWith('passcode', [`farcaster:${account.profile.profileId}`]);
        expect(mocks.fireflySessionHolder.removeSession).toHaveBeenCalledOnce();
        expect(mocks.deleteMetrics.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.fireflySessionHolder.removeSession.mock.invocationCallOrder[0]!,
        );
        expect(mocks.fireflySessionHolder.session).toBeNull();
        expect(mocks.fireflyLensProfileState.clear).toHaveBeenCalledOnce();
        expect(mocks.fireflyLensSessionHolder.removeSession).toHaveBeenCalledOnce();
    });

    test('releases the Firefly Bearer even when remote metrics cleanup fails', async () => {
        const account = createFarcasterAccount('social-account');
        const state = createState(account);
        mocks.getProfileState.mockReturnValue(state);
        mocks.fireflySessionHolder.session = createSession('firefly-account');
        mocks.verifyAndGetPassword.mockResolvedValue('passcode');
        mocks.downloadAccounts.mockRejectedValue(new Error('metrics unavailable'));

        await expect(removeAccountByProfileId(Source.Farcaster, account.profile.profileId)).rejects.toThrow(
            'metrics unavailable',
        );

        expect(mocks.fireflySessionHolder.removeSession).toHaveBeenCalledOnce();
        expect(mocks.fireflySessionHolder.session).toBeNull();
    });
});

describe('account overwrite transaction', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.confirmFireflyConflict.mockResolvedValue(true);
        mocks.twitterSessionHolder.logoutRemote.mockRejectedValue(new Error('remote logout failed'));
    });

    test('preserves account A when required remote cleanup rejects', async () => {
        const fireflyA = createAccount('firefly-a');
        const farcasterA = createFarcasterAccount('social-a');
        const twitterA = createTwitterAccount('twitter-a');
        const fireflyState = createState(fireflyA);
        const farcasterState = createState(farcasterA);
        const twitterState = createState(twitterA);
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Farcaster, farcasterState],
            [Source.Twitter, twitterState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyA.session;
        mocks.twitterSessionHolder.session = twitterA.session;
        const accountB = {
            ...createFarcasterAccount('social-b'),
            fireflySession: createSession('firefly-b'),
        } as Account;

        await expect(addAccount(accountB, { skipResumeFireflySession: true })).rejects.toThrow(
            'Failed to finish the previous account cleanup.',
        );

        expect(fireflyState.currentProfileSession).toBe(fireflyA.session);
        expect(farcasterState.currentProfileSession).toBe(farcasterA.session);
        expect(twitterState.currentProfileSession).toBe(twitterA.session);
        expect(mocks.beginFireflySessionReplacement).not.toHaveBeenCalled();
        expect(mocks.fireflySessionHolder.removeSession).not.toHaveBeenCalled();
        expect(mocks.fireflyLensProfileState.clear).not.toHaveBeenCalled();
        expect(mocks.writeHomeSessionHint).not.toHaveBeenCalledWith('0');
    });

    test('does not let a slower older overwrite replace the newer account', async () => {
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const twitterState = createState(createTwitterAccount('twitter-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Farcaster, farcasterState],
            [Source.Twitter, twitterState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.twitterSessionHolder.session = twitterState.currentProfileSession;
        mocks.socialSessionHolder.resumeSession.mockResolvedValue(undefined);
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-newer');
        let releaseOlderCleanup!: () => void;
        mocks.twitterSessionHolder.logoutRemote
            .mockReturnValueOnce(
                new Promise<void>((resolve) => {
                    releaseOlderCleanup = resolve;
                }),
            )
            .mockResolvedValueOnce(undefined);
        const olderAccount = {
            ...createFarcasterAccount('social-older'),
            fireflySession: createSession('firefly-older'),
        } as Account;
        const newerAccount = {
            ...createFarcasterAccount('social-newer'),
            fireflySession: createSession('firefly-newer'),
        } as Account;

        const olderOverwrite = addAccount(olderAccount, {
            skipResumeFireflySession: true,
            skipSyncAccounts: true,
        });
        await vi.waitFor(() => expect(mocks.twitterSessionHolder.logoutRemote).toHaveBeenCalledOnce());
        await addAccount(newerAccount, {
            skipResumeFireflySession: true,
            skipSyncAccounts: true,
        });
        releaseOlderCleanup();

        await expect(olderOverwrite).rejects.toThrow('superseded');
        expect(farcasterState.currentProfileSession?.profileId).toBe('social-newer');
        expect(mocks.beginFireflySessionReplacement).toHaveBeenCalledOnce();
    });

    test('does not let a pending overwrite repopulate accounts after global logout', async () => {
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const twitterState = createState(createTwitterAccount('twitter-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Farcaster, farcasterState],
            [Source.Twitter, twitterState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.twitterSessionHolder.session = twitterState.currentProfileSession;
        let releaseOverwriteCleanup!: () => void;
        mocks.twitterSessionHolder.logoutRemote
            .mockReturnValueOnce(
                new Promise<void>((resolve) => {
                    releaseOverwriteCleanup = resolve;
                }),
            )
            .mockResolvedValueOnce(undefined);
        const replacement = {
            ...createFarcasterAccount('social-replacement'),
            fireflySession: createSession('firefly-replacement'),
        } as Account;

        const overwrite = addAccount(replacement, {
            skipResumeFireflySession: true,
            skipSyncAccounts: true,
        });
        await vi.waitFor(() => expect(mocks.twitterSessionHolder.logoutRemote).toHaveBeenCalledOnce());
        await removeAllAccounts();
        releaseOverwriteCleanup();

        await expect(overwrite).rejects.toThrow('superseded');
        expect(fireflyState.accounts).toEqual([]);
        expect(farcasterState.accounts).toEqual([]);
        expect(twitterState.accounts).toEqual([]);
        expect(mocks.beginFireflySessionReplacement).not.toHaveBeenCalled();
    });

    test('does not repopulate a committed replacement after logout interrupts social restoration', async () => {
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Farcaster, farcasterState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.twitterSessionHolder.session = null;
        mocks.socialSessionHolder.session = null;
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-restoring');
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-replacement'));
        let releaseProfileResume!: () => void;
        mocks.socialSessionHolder.resumeSession.mockReturnValueOnce(
            new Promise<void>((resolve) => {
                releaseProfileResume = resolve;
            }),
        );
        const replacement = {
            ...createFarcasterAccount('social-replacement'),
            fireflySession: createSession('firefly-replacement'),
        } as Account;

        const overwrite = addAccount(replacement, { skipSyncAccounts: true });
        await vi.waitFor(() => expect(mocks.socialSessionHolder.resumeSession).toHaveBeenCalledOnce());
        await removeAllAccounts();
        releaseProfileResume();

        await expect(overwrite).rejects.toThrow('superseded');
        expect(fireflyState.accounts).toEqual([]);
        expect(farcasterState.accounts).toEqual([]);
        expect(mocks.fireflySessionHolder.resumeSession).toHaveBeenCalledWith(replacement.fireflySession);
        expect(mocks.fireflySessionHolder.session).toBeNull();
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledWith('replacement-restoring');
    });

    test('finishes the exact marker when restoring the replacement store throws', async () => {
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        mocks.getProfileState.mockImplementation((source: Source) => {
            if (source === Source.Firefly) return fireflyState;
            if (source === Source.Farcaster) return farcasterState;
            return emptyState;
        });
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.twitterSessionHolder.session = null;
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-failed');
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-b'));
        farcasterState.addAccount = vi.fn(() => {
            throw new DOMException('Storage failed.', 'QuotaExceededError');
        });
        const accountB = {
            ...createFarcasterAccount('social-b'),
            fireflySession: createSession('firefly-b'),
        } as Account;

        await expect(addAccount(accountB)).rejects.toThrow('Storage failed.');

        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledWith('replacement-failed');
    });

    test('continues a confirmed replacement after LoginModal aborts its signal', async () => {
        const controller = new AbortController();
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        mocks.getProfileState.mockImplementation((source: Source) => {
            if (source === Source.Firefly) return fireflyState;
            if (source === Source.Farcaster) return farcasterState;
            return emptyState;
        });
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.twitterSessionHolder.session = null;
        mocks.socialSessionHolder.resumeSession.mockResolvedValue(undefined);
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-aborted');
        mocks.closeLoginModal.mockImplementationOnce(() => {
            controller.abort(new DOMException('Stopped.', 'AbortError'));
        });
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-b'));
        const accountB = {
            ...createFarcasterAccount('social-b'),
            fireflySession: createSession('firefly-b'),
        } as Account;

        await expect(addAccount(accountB, { signal: controller.signal, skipSyncAccounts: true })).resolves.toBe(true);

        expect(fireflyState.currentProfileSession).toBe(accountB.fireflySession);
        expect(farcasterState.currentProfileSession).toBe(accountB.session);
        expect(mocks.writeHomeSessionHint).not.toHaveBeenCalledWith('0');
        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledWith('replacement-aborted');
    });

    test('finishes the first marker when a later pre-resume step rejects', async () => {
        const fireflyState = createState(createAccount('firefly-current'));
        const farcasterState = createState(createFarcasterAccount('social-current'));
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        mocks.getProfileState.mockImplementation((source: Source) => {
            if (source === Source.Firefly) return fireflyState;
            if (source === Source.Farcaster) return farcasterState;
            return emptyState;
        });
        mocks.fireflySessionHolder.session = fireflyState.currentProfileSession;
        mocks.twitterSessionHolder.session = null;
        mocks.socialSessionHolder.resumeSession.mockResolvedValue(undefined);
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-first');
        mocks.getAllProfiles.mockImplementation(() => {
            throw new Error('profile scan failed');
        });
        const accountB = {
            ...createFarcasterAccount('social-b'),
            fireflySession: createSession('firefly-b'),
        } as Account;

        await expect(addAccounts(createSession('firefly-b'), [accountB])).rejects.toThrow('profile scan failed');

        expect(mocks.finishFireflySessionReplacement).toHaveBeenCalledWith('replacement-first');
    });
});

describe('Lens account replacement ordering', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        queryClient.clear();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.confirmFireflyConflict.mockResolvedValue(true);
        mocks.twitterSessionHolder.session = null;
        mocks.socialSessionHolder.session = null;
        mocks.thirdPartyProfileState.accounts = [];
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-lens');
    });

    test('keeps Firefly present and publishes Lens B only after Firefly B is durable', async () => {
        const controller = new AbortController();
        const fireflyA = createAccount('firefly-a');
        const lensB = createLensAccount('lens-b', 'firefly-b');
        const bskyASeed = createLensAccount('bsky-a', 'firefly-a');
        const bskyA = {
            ...bskyASeed,
            profile: { ...bskyASeed.profile, profileSource: Source.Bsky, source: Source.Bsky },
            session: { ...bskyASeed.session, type: SessionType.Bsky },
        } as Account;
        const fireflyState = createState(fireflyA);
        const lensState = createState(createLensAccount('empty', 'firefly-a'));
        const bskyState = createState(bskyA);
        const emptyState = createState(createFarcasterAccount('empty'));
        lensState.clear();
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Lens, lensState],
            [Source.Bsky, bskyState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.fireflySessionHolder.removeSession.mockImplementation(() => {
            mocks.fireflySessionHolder.session = null;
        });
        mocks.closeLoginModal.mockImplementationOnce(() => {
            controller.abort(new DOMException('LoginModal closed.', 'AbortError'));
        });
        mocks.getAllConnectionsFormatted.mockImplementation(async () => {
            expect(fireflyState.currentProfileSession).toBe(lensB.fireflySession);
            expect(mocks.fireflySessionHolder.session).toBe(lensB.fireflySession);
            expect(lensState.accounts).toEqual([]);
            expect(bskyState.accounts).toEqual([]);
            return connection('firefly-b');
        });
        mocks.socialSessionHolder.resumeSession.mockImplementation(async (session) => {
            expect(fireflyState.currentProfileSession).toBe(lensB.fireflySession);
            expect(mocks.fireflySessionHolder.session).toBe(lensB.fireflySession);
            mocks.socialSessionHolder.session = session;
        });

        await expect(addAccount(lensB, { signal: controller.signal, skipSyncAccounts: true })).resolves.toBe(true);

        expect(fireflyState.currentProfileSession).toBe(lensB.fireflySession);
        expect(lensState.currentProfileSession).toBe(lensB.session);
        expect(mocks.fireflySessionHolder.removeSession).not.toHaveBeenCalled();
        expect(mocks.writeHomeSessionHint).not.toHaveBeenCalledWith('0');
        expect(queryClient.getQueryData(queryMyAllConnections.queryKey)).toEqual(connection('firefly-b'));
    });

    test('keeps A and never publishes Lens B when persisting Firefly B fails', async () => {
        const fireflyA = createAccount('firefly-a');
        const lensB = createLensAccount('lens-b', 'firefly-b');
        const fireflyState = createState(fireflyA);
        const lensState = createState(createLensAccount('empty', 'firefly-a'));
        const emptyState = createState(createFarcasterAccount('empty'));
        lensState.clear();
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Lens, lensState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            if (session.profileId === 'firefly-b') throw new Error('Failed to persist Firefly B.');
            mocks.fireflySessionHolder.session = session;
        });
        mocks.fireflySessionHolder.removeSession.mockImplementation(() => {
            mocks.fireflySessionHolder.session = null;
        });

        await expect(addAccount(lensB, { skipSyncAccounts: true })).rejects.toThrow('Failed to persist Firefly B.');

        expect(fireflyState.currentProfileSession).toBe(fireflyA.session);
        expect(mocks.fireflySessionHolder.session).toBe(fireflyA.session);
        expect(lensState.accounts).toEqual([]);
        expect(mocks.socialSessionHolder.resumeSession).not.toHaveBeenCalled();
        expect(mocks.getAllConnectionsFormatted).not.toHaveBeenCalled();
        expect(mocks.writeHomeSessionHint).not.toHaveBeenCalledWith('0');
    });

    test('keeps Firefly B but does not publish Lens B when restoring the Lens session fails', async () => {
        const fireflyA = createAccount('firefly-a');
        const lensB = createLensAccount('lens-b', 'firefly-b');
        const fireflyState = createState(fireflyA);
        const lensState = createState(createLensAccount('empty', 'firefly-a'));
        const emptyState = createState(createFarcasterAccount('empty'));
        lensState.clear();
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Lens, lensState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-b'));
        mocks.socialSessionHolder.resumeSession.mockRejectedValue(new Error('Failed to restore Lens B.'));

        await expect(addAccount(lensB, { skipSyncAccounts: true })).rejects.toThrow('Failed to restore Lens B.');

        expect(fireflyState.currentProfileSession).toBe(lensB.fireflySession);
        expect(mocks.fireflySessionHolder.session).toBe(lensB.fireflySession);
        expect(lensState.accounts).toEqual([]);
        expect(lensState.currentProfileSession).toBeNull();
        expect(mocks.socialSessionHolder.session).toBeNull();
        expect(mocks.writeHomeSessionHint).toHaveBeenCalledWith('1');
    });
});

describe('non-isolated account replacement', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        queryClient.clear();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.confirmFireflyConflict.mockResolvedValue(true);
        mocks.beginFireflySessionReplacement.mockReturnValue('replacement-twitter');
        mocks.thirdPartyProfileState.accounts = [];
    });

    test('restores Twitter server auth after replacing the Firefly account', async () => {
        const fireflyA = createAccount('firefly-a');
        const twitterA = createTwitterAccount('twitter-a');
        const twitterB = {
            ...createTwitterAccount('twitter-b'),
            fireflySession: createSession('firefly-b'),
        } as Account;
        const fireflyState = createState(fireflyA);
        const twitterState = createState(twitterA);
        const emptyState = createState(createFarcasterAccount('empty'));
        emptyState.clear();
        const states = new Map<Source, ProfileState>([
            [Source.Firefly, fireflyState],
            [Source.Twitter, twitterState],
        ]);
        mocks.getProfileState.mockImplementation((source: Source) => states.get(source) ?? emptyState);
        mocks.fireflySessionHolder.session = fireflyA.session;
        mocks.fireflySessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.fireflySessionHolder.session = session;
        });
        mocks.twitterSessionHolder.session = twitterA.session;
        mocks.twitterSessionHolder.logoutRemote.mockResolvedValue(undefined);
        mocks.socialSessionHolder.session = null;
        mocks.socialSessionHolder.resumeSession.mockImplementation(async (session) => {
            mocks.socialSessionHolder.session = session;
        });
        mocks.twitterLogin.mockResolvedValue({ profileId: 'twitter-b' });
        mocks.getAllConnectionsFormatted.mockResolvedValue(connection('firefly-b'));

        await expect(addAccount(twitterB, { skipSyncAccounts: true })).resolves.toBe(true);

        expect(fireflyState.currentProfileSession).toBe(twitterB.fireflySession);
        expect(twitterState.currentProfileSession).toBe(twitterB.session);
        expect(mocks.twitterLogin).toHaveBeenCalledWith(false, expect.any(AbortSignal));
    });
});

describe('removeAllAccounts Firefly Lens cleanup', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.getProfileState.mockReturnValue(createState(createFarcasterAccount('social-account')));
        mocks.twitterSessionHolder.session = null;
    });

    test('revokes the backend-managed Lens account during global logout', async () => {
        await removeAllAccounts();

        expect(mocks.fireflyLensProfileState.clear).toHaveBeenCalledOnce();
        expect(mocks.fireflyLensSessionHolder.removeSession).toHaveBeenCalledOnce();
    });
});

describe('autoCreateLensAccount authority ownership', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.cancelAndRemoveFollowingQueries.mockResolvedValue(undefined);
        mocks.getOwnedFireflySessionReplacement.mockReturnValue(undefined);
        mocks.twitterSessionHolder.session = null;
        mocks.fireflySessionHolder.removeSession.mockImplementation(() => {
            mocks.fireflySessionHolder.session = null;
        });
    });

    test('does not create or populate after the originating Firefly account logs out', async () => {
        const originatingSession = {
            ...createSession('firefly-a'),
            payload: { isNew: true, uid: '100' },
        } as FireflySession;
        const state = createState(createAccount('firefly-a'));
        state.currentProfileSession = originatingSession;
        state.accounts[0] = { ...state.accounts[0]!, session: originatingSession };
        mocks.getProfileState.mockReturnValue(state);
        mocks.fireflySessionHolder.session = originatingSession;
        let releaseWallet!: (wallet: { address: string }) => void;
        mocks.ensureCreatedFireflyWallet.mockReturnValue(
            new Promise((resolve) => {
                releaseWallet = resolve;
            }),
        );

        const creation = autoCreateLensAccount({ displayName: 'Firefly' });
        await vi.waitFor(() => expect(mocks.ensureCreatedFireflyWallet).toHaveBeenCalledOnce());
        await removeAllAccounts();
        releaseWallet({ address: '0x1234' });
        await creation;

        expect(mocks.createLensAccount).not.toHaveBeenCalled();
        expect(mocks.populateFireflyLensAccount).not.toHaveBeenCalled();
    });
});
