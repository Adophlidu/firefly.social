import { NEXT_AUTH_SOURCES, SORTED_SOCIAL_SOURCES, SORTED_THIRD_PARTY_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfileSource, SocialSource } from '@dimensiondev/enums';
import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { NotAllowedError } from '@dimensiondev/utils/error';
import { runInSafe, runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { resolveSocialSource, resolveSocialSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { compact, first } from 'lodash-es';
import { signOut } from 'next-auth/react';

import { queryClient } from '#/configs/queryClient.js';
import { SessionExpiredError } from '#/constants/error.js';
import { EVENT_FIREFLY_SESSION_EXPIRED } from '#/constants/event.js';
import { openAndWaitForCloseConfirmFireflyModal } from '#/controllers/openConfirmFireflyModal.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { dispatchCustomEvent } from '#/helpers/dispatchCustomEvents.js';
import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { getAllProfiles } from '#/helpers/getAllProfiles.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { writeHomeSessionHint } from '#/helpers/homeSessionHint.js';
import { isSameAccount } from '#/helpers/isSameAccount.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { isSameSession } from '#/helpers/isSameSession.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { resolveSessionHolder, resolveSessionHolderFromProfileSource } from '#/helpers/resolveSessionHolder.js';
import { logger } from '#/libs/Logger.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { reportFarcasterSigner } from '#/providers/firefly/farcaster-account/reportFarcasterSigner.js';
import { createLensAccount } from '#/providers/firefly/lens-account/createLensAccount.js';
import { checkAndSyncMetrics } from '#/providers/firefly/metrics/checkAndSyncMetrics.js';
import { deleteMetrics } from '#/providers/firefly/metrics/deleteMetrics.js';
import { trackReferralConversion } from '#/providers/firefly/referral/trackReferral.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import {
    beginFireflySessionReplacement,
    finishFireflySessionReplacement,
    fireflySessionHolder,
    getOwnedFireflySessionReplacement,
} from '#/providers/firefly/SessionHolder.js';
import { buildFireflyLensSessionFromResponse } from '#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js';
import { populateFireflyLensAccount } from '#/providers/firefly-lens/populateFireflyLensAccount.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import {
    autoLoginLensAccountsInSignup,
    clearAutoLoginLensCache,
} from '#/providers/lens/autoLoginLensAccountsInSignup.js';
import { getLensAuthenticatedSigner } from '#/providers/lens/lensAuthenticationApi.js';
import { reLoginLensCurrentAccountWithPrivy } from '#/providers/lens/reLoginLensCurrentAccountWithPrivy.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import { setPrivyAsLensManager } from '#/providers/lens/setPrivyAsLensManager.js';
import { updateLensAccounts } from '#/providers/lens/updateLensAccounts.js';
import {
    captureAccountConflictEvent,
    captureAccountCreateSuccessEvent,
    captureAccountLoginEvent,
    captureAccountLogoutAllEvent,
    captureAccountLogoutEvent,
} from '#/providers/telemetry/captureAccountEvent.js';
import { TwitterAuthProvider } from '#/providers/twitter/Auth.js';
import {
    assertTwitterAuthTransition,
    beginTwitterAuthTransition,
    isTwitterAuthTransitionCurrent,
    runTwitterAuthCleanup,
    runTwitterAuthTransition,
    TwitterAuthTransitionSupersededError,
} from '#/providers/twitter/AuthTransition.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import type { Account } from '#/providers/types/Account.js';
import type { Session } from '#/providers/types/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureSessionIsValid } from '#/services/ensureSessionIsValid.js';
import { downloadAccounts } from '#/services/metrics.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';
import { revokeFireflySession, revokeRemoteSession } from '#/services/revokeRemoteSession.js';
import { verifyAndGetPassword } from '#/services/verifyAndGetPassword.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { usePreferencesState } from '#/store/usePreferenceStore.js';
import type { ProfileState } from '#/store/useProfileStore/createProfileState.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';

function getContext(source: ProfileSource) {
    return {
        state: getProfileState(source),
        sessionHolder: resolveSessionHolderFromProfileSource(source),
    };
}

function throwIfAborted(signal?: AbortSignal) {
    if (!signal?.aborted) return;
    throw signal.reason ?? new DOMException('The account transition was aborted.', 'AbortError');
}

function getFireflySession(account: Account) {
    if (account.session.type === SessionType.Firefly) {
        return account.session as FireflySession;
    }
    return account.fireflySession;
}

interface ProfileStateSnapshot {
    accounts: Account[];
    currentAccount: Account | null;
}

function captureProfileState(state: ProfileState): ProfileStateSnapshot {
    const storedCurrentAccount = state.currentProfile
        ? state.accounts.find((account) => isSameProfile(account.profile, state.currentProfile))
        : undefined;
    return {
        accounts: [...state.accounts],
        currentAccount:
            state.currentProfile && state.currentProfileSession
                ? { ...storedCurrentAccount, profile: state.currentProfile, session: state.currentProfileSession }
                : null,
    };
}

function restoreProfileState(state: ProfileState, snapshot: ProfileStateSnapshot) {
    state.updateAccounts(snapshot.accounts);
    if (snapshot.currentAccount) state.updateCurrentAccount(snapshot.currentAccount);
    else state.resetCurrentAccount();
}

interface ActiveProfileTransition {
    baseline: ProfileStateSnapshot;
    generation: number;
}

let profileTransitionGeneration = 0;
const activeProfileTransitions = new Map<ProfileSource, ActiveProfileTransition>();

function invalidateProfileTransitions(source?: ProfileSource) {
    profileTransitionGeneration += 1;
    if (source) activeProfileTransitions.delete(source);
    else activeProfileTransitions.clear();
}

function reserveProfileTransition(source: ProfileSource, state: ProfileState) {
    const existing = activeProfileTransitions.get(source);
    profileTransitionGeneration += 1;
    const transition = {
        baseline: existing?.baseline ?? captureProfileState(state),
        generation: profileTransitionGeneration,
    } satisfies ActiveProfileTransition;
    activeProfileTransitions.set(source, transition);
    return transition;
}

function assertProfileTransition(source: ProfileSource, transition: ActiveProfileTransition) {
    if (activeProfileTransitions.get(source)?.generation !== transition.generation) {
        throw new Error('Profile session transition superseded.');
    }
}

function releaseProfileTransition(source: ProfileSource, transition: ActiveProfileTransition) {
    if (activeProfileTransitions.get(source)?.generation === transition.generation) {
        activeProfileTransitions.delete(source);
    }
}

/**
 * Stage a social account while its selectors are gated, then publish it only
 * after the matching holder/client is ready. Lens and Bsky also require the
 * persisted B identity before creating their SDK clients. Concurrent transitions
 * share the last committed baseline so late A→B cannot overwrite newer A→C.
 */
async function transitionProfileSession(
    source: ProfileSource,
    state: ProfileState,
    sessionHolder: { resumeSession: (session: Session) => Promise<void>; removeSession: () => void },
    account: Account,
    resumeSession = () => sessionHolder.resumeSession(account.session),
    reservedTransition?: ActiveProfileTransition,
) {
    const transition = reservedTransition ?? reserveProfileTransition(source, state);
    assertProfileTransition(source, transition);

    try {
        state.__setStatus__(AsyncStatus.Pending);
        state.addAccount(account, true);
        await resumeSession();
        if (activeProfileTransitions.get(source)?.generation !== transition.generation) {
            throw new Error('Profile session transition superseded.');
        }
    } catch (error) {
        if (activeProfileTransitions.get(source)?.generation === transition.generation) {
            try {
                restoreProfileState(state, transition.baseline);
                if (transition.baseline.currentAccount) {
                    await sessionHolder.resumeSession(transition.baseline.currentAccount.session);
                } else {
                    sessionHolder.removeSession();
                }
            } catch (rollbackError) {
                // A newer transition may have superseded this rollback. It owns
                // the status and holder from here; otherwise fail closed locally.
                if (activeProfileTransitions.get(source)?.generation === transition.generation) {
                    sessionHolder.removeSession();

                    try {
                        state.clear();
                    } catch (clearError) {
                        captureException(ExceptionId.RUNTIME_ERROR, clearError, {
                            handler: 'account',
                            op: 'clearFailedProfileTransition',
                            source,
                        });
                    }

                    captureException(ExceptionId.RUNTIME_ERROR, rollbackError, {
                        handler: 'account',
                        op: 'rollbackProfileSession',
                        source,
                    });
                }
            }
        }
        throw error;
    } finally {
        if (activeProfileTransitions.get(source)?.generation === transition.generation) {
            activeProfileTransitions.delete(source);
            state.__setStatus__(AsyncStatus.Idle);
        }
    }
}

let fireflyTransitionGeneration = 0;
let activeFireflyTransition: ActiveProfileTransition | null = null;

function invalidateFireflyTransition() {
    fireflyTransitionGeneration += 1;
    activeFireflyTransition = null;
}

interface AutoCreateLensAccountOptions {
    displayName?: string;
    avatarUrl?: string;
}

/**
 * Auto-create the Firefly Social Account (a backend-managed Lens account, see
 * CONTEXT.md) for the freshly created Firefly account once its profile (nickname +
 * avatar) has been saved. The backend generates the Lens username, deploys, and
 * binds the account; the handle is the public Firefly id (`ff-<uid>`). The backend
 * is idempotent, so re-runs are no-ops. Runs for every new user regardless of
 * whether they've separately connected their own real Lens account — the two are
 * independent (Source.FireflyLens vs Source.Lens).
 *
 * Pass the avatar URL just uploaded in the "Create your Firefly profile" step —
 * the session payload may not carry one. Must run *after* that step completes so
 * the Lens account is created with the user's chosen avatar.
 */
export async function autoCreateLensAccount(options: AutoCreateLensAccountOptions) {
    const originatingFireflyTransition = fireflyTransitionGeneration;
    const originatingFireflySession = fireflySessionHolder.session;
    const payload = originatingFireflySession?.payload;
    const originatingFireflyProfileId = originatingFireflySession?.profileId;
    if (!payload?.isNew || !payload.uid || !originatingFireflyProfileId) return;

    const isOriginatingFireflySessionCurrent = () =>
        fireflyTransitionGeneration === originatingFireflyTransition &&
        fireflySessionHolder.session?.profileId === originatingFireflyProfileId;

    // The backend selects the user's Privy EVM wallet to deploy the Lens account.
    // On the signup route FireflyWallet (the only other place that creates it) is
    // unmounted, so nothing has created that wallet yet — ensure it here first, or
    // lens_account/create fails with "No evm wallet" (FW-8052).
    const privyEvmAddress = (await ensureCreatedFireflyWallet('eth'))?.address;
    if (!isOriginatingFireflySessionCurrent()) return;
    if (!privyEvmAddress) throw new Error('Failed to ensure Firefly wallet');

    const response = await createLensAccount({
        name: options.displayName ?? `ff-${payload.uid}`,
        avatar: options.avatarUrl ?? payload.avatar ?? undefined,
    });
    if (!isOriginatingFireflySessionCurrent()) return;

    // The create response already carries a live session when successful — populate
    // the store immediately rather than waiting for the next boot's recovery fetch.
    const session = buildFireflyLensSessionFromResponse(response);
    if (!session) return;

    await runInSafeAsync(() => populateFireflyLensAccount(session), {
        onError: (error) =>
            captureException(ExceptionId.RUNTIME_ERROR, error, {
                handler: 'autoCreateLensAccount',
                op: 'populateFireflyLensAccount',
            }),
    });
}

function hasAnyProfile() {
    return (
        SORTED_SOCIAL_SOURCES.some((x) => !!getProfileState(x).currentProfile) ||
        !!useThirdPartyProfileStore.getState().currentProfile ||
        !!getSessionFromStorage(SessionType.Apple)
    );
}

function revokeFireflyLensAccess() {
    useFireflyLensProfileStore.getState().clear();
    fireflyLensSessionHolder.removeSession();
}

const SESSION_CLEANUP_DEADLINE_MS = 8_000;
type RemoteSessionCleanup = (signal: AbortSignal) => Promise<unknown>;

function withSessionCleanupDeadline(cleanup: RemoteSessionCleanup) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            controller.abort(new DOMException('Remote session cleanup timed out.', 'TimeoutError'));
            reject(controller.signal.reason);
        }, SESSION_CLEANUP_DEADLINE_MS);
    });
    const task = Promise.resolve().then(() => cleanup(controller.signal));
    return Promise.race([task, deadline]).finally(() => {
        if (timer) clearTimeout(timer);
    });
}

async function settleRemoteSessionCleanups(cleanups: RemoteSessionCleanup[], operation: string, failClosed = false) {
    const results = await Promise.allSettled(cleanups.map(withSessionCleanupDeadline));
    for (const result of results) {
        if (result.status === 'fulfilled') continue;
        captureException(ExceptionId.RUNTIME_ERROR, result.reason, {
            handler: 'account',
            op: operation,
        });
    }

    if (failClosed && results.some((result) => result.status === 'rejected')) {
        throw new Error('Failed to finish the previous account cleanup.');
    }
}

interface UpdateStateOptions {
    setAsCurrent?: boolean | ((account: Account) => Promise<void>);
    overwrite?: boolean;
}

async function restoreProfileAccounts(
    accounts: Account[],
    setAsCurrent: boolean | ((account: Account) => Promise<void>),
) {
    accounts.forEach((account) => {
        const { state } = getContext(account.profile.profileSource);
        state.addAccount(account, false);
    });

    await Promise.allSettled(
        SORTED_SOCIAL_SOURCES.map(async (x) => {
            const { state, sessionHolder } = getContext(x);

            const account = first(state.accounts);
            if (!account) return;
            const twitterTransition = x === Source.Twitter ? beginTwitterAuthTransition() : undefined;
            if (!sessionHolder?.session) {
                const requiresIsolatedTransition =
                    (typeof setAsCurrent === 'function' || setAsCurrent) &&
                    (x === Source.Farcaster || x === Source.Lens || x === Source.Bsky);
                if (requiresIsolatedTransition) {
                    await transitionProfileSession(
                        x,
                        state,
                        sessionHolder,
                        account,
                        typeof setAsCurrent === 'function' ? () => setAsCurrent(account) : undefined,
                    );
                } else if (typeof setAsCurrent === 'function') {
                    await setAsCurrent(account);
                } else if (setAsCurrent) {
                    await sessionHolder?.resumeSession(account.session);
                }
            }
            if (!state.currentProfile) state.updateCurrentAccount(account);
            if (twitterTransition !== undefined) {
                try {
                    const payload = await runTwitterAuthTransition(twitterTransition, (signal) =>
                        TwitterAuthProvider.login(false, signal),
                    );
                    if (!payload) throw new Error('Failed to restore Twitter authentication.');
                } finally {
                    // This transition supersedes the one that set the status (e.g. the
                    // X login whose conflict prompt led here), so it must reset it.
                    if (isTwitterAuthTransitionCurrent(twitterTransition)) state.__setStatus__(AsyncStatus.Idle);
                }
            }
        }),
    );
}

let accountOverwriteGeneration = 0;

async function updateState(accounts: Account[], { setAsCurrent = true, overwrite = false }: UpdateStateOptions = {}) {
    let replacementId: string | undefined;
    const overwriteGeneration = overwrite ? (accountOverwriteGeneration += 1) : undefined;

    if (overwrite) {
        invalidateProfileTransitions();
        invalidateFireflyTransition();
        const remoteCleanups: RemoteSessionCleanup[] = [];
        for (const source of SORTED_SOCIAL_SOURCES) {
            const { state } = getContext(source);
            const hasTwitterSession =
                source === Source.Twitter &&
                (!!twitterSessionHolder.session ||
                    state.accounts.some((account) => TwitterSession.isNextAuth(account.session)));

            if (hasTwitterSession) {
                remoteCleanups.push(
                    (signal) => twitterSessionHolder.logoutRemote(signal),
                    () => runTwitterAuthCleanup(() => signOut({ redirect: false })),
                );
            }
        }

        const thirdPartyState = useThirdPartyProfileStore.getState();
        const hasThirdPartySession =
            thirdPartyState.accounts.length > 0 ||
            SORTED_THIRD_PARTY_SOURCES.some((source) => !!resolveSessionHolderFromProfileSource(source).session);
        if (hasThirdPartySession) {
            remoteCleanups.push(() => runTwitterAuthCleanup(() => signOut({ redirect: false })));
        }

        await settleRemoteSessionCleanups(remoteCleanups, 'overwriteAccountsRemoteCleanup', true);
        if (overwriteGeneration !== accountOverwriteGeneration) {
            throw new Error('Account overwrite transition superseded.');
        }

        replacementId = beginFireflySessionReplacement();

        try {
            for (const source of SORTED_SOCIAL_SOURCES) {
                const { state, sessionHolder } = getContext(source);
                state.clear();
                if (source === Source.Twitter) twitterSessionHolder.clearSession();
                else sessionHolder.removeSession();
            }

            thirdPartyState.clear();

            for (const source of SORTED_THIRD_PARTY_SOURCES) {
                resolveSessionHolderFromProfileSource(source).removeSession();
            }

            revokeFireflyLensAccess();
            useFireflyProfileStore.getState().clear();
            fireflySessionHolder.removeSession();
            writeHomeSessionHint('0');

            await cancelAndRemoveFollowingQueries(queryClient);
        } catch (error) {
            finishFireflySessionReplacement(replacementId);
            throw error;
        }
    }

    try {
        await restoreProfileAccounts(accounts, setAsCurrent);
        if (overwriteGeneration !== undefined && overwriteGeneration !== accountOverwriteGeneration) {
            throw new Error('Account overwrite transition superseded.');
        }
        return replacementId;
    } catch (error) {
        finishFireflySessionReplacement(replacementId);
        throw error;
    }
}

/**
 * Restore firefly session from social account sessions
 * @param session
 * @param signal
 */
export async function resumeFireflySession(account: Account, signal?: AbortSignal, replacementId?: string) {
    const state = getProfileState(Source.Firefly);
    fireflyTransitionGeneration += 1;
    const transition = {
        baseline: activeFireflyTransition?.baseline ?? captureProfileState(state),
        generation: fireflyTransitionGeneration,
    } satisfies ActiveProfileTransition;
    activeFireflyTransition = transition;

    try {
        throwIfAborted(signal);
        const fireflySession = getFireflySession(account) ?? (await restoreFireflySession(account.session, signal));
        throwIfAborted(signal);
        if (activeFireflyTransition?.generation !== transition.generation) {
            throw new Error('Firefly session transition superseded.');
        }
        const fireflyAccount = {
            profile: createDummyProfile(Source.Farcaster, Source.Firefly),
            session: fireflySession,
        } satisfies Account;

        state.__setStatus__(AsyncStatus.Pending);
        // FireflyAuthClient reads this persisted store to coordinate token refresh
        // across tabs. Stage B before the first B-authenticated request; the Pending
        // selector gate keeps the staged identity out of private feeds.
        state.updateAccounts([fireflyAccount]);
        state.updateCurrentAccount(fireflyAccount);
        await fireflySessionHolder.resumeSession(fireflyAccount.session);

        const allConnection = await getAllConnections(signal);
        throwIfAborted(signal);
        if (activeFireflyTransition?.generation !== transition.generation) {
            throw new Error('Firefly session transition superseded.');
        }
        const connection = allConnection.account.find((x) => !!x.uid);

        if (connection) {
            const updateAccount = {
                session: fireflySession,
                profile: {
                    ...createDummyProfile(Source.Farcaster, Source.Firefly),
                    profileId: connection.uid ?? '',
                    pfp: connection.avatar ?? '',
                    displayName: connection.displayName ?? '',
                },
            } satisfies Account;
            state.updateAccounts([updateAccount]);
            state.updateCurrentAccount(updateAccount);
        } else {
            state.updateAccounts([fireflyAccount]);
            state.updateCurrentAccount(fireflyAccount);
        }
        // Commit the route hint in the same synchronous turn as the successful
        // Firefly store update. Signup child effects may prefetch/navigate before
        // the root Coordinator's passive reconciliation effect runs.
        writeHomeSessionHint('1');

        return allConnection;
    } catch (error) {
        if (activeFireflyTransition?.generation === transition.generation) {
            try {
                restoreProfileState(state, transition.baseline);
                const previousSession = transition.baseline.currentAccount?.session as FireflySession | undefined;
                if (previousSession) await fireflySessionHolder.resumeSession(previousSession);
                else fireflySessionHolder.removeSession();
            } catch (rollbackError) {
                if (activeFireflyTransition?.generation === transition.generation) {
                    fireflySessionHolder.removeSession();
                    writeHomeSessionHint('0');

                    try {
                        state.clear();
                    } catch (clearError) {
                        captureException(ExceptionId.RUNTIME_ERROR, clearError, {
                            handler: 'account',
                            op: 'clearFailedFireflyTransition',
                        });
                    }

                    captureException(ExceptionId.RUNTIME_ERROR, rollbackError, {
                        handler: 'account',
                        op: 'rollbackFireflySession',
                    });
                }
            }
        }
        throw error;
    } finally {
        if (activeFireflyTransition?.generation === transition.generation) {
            activeFireflyTransition = null;
            state.__setStatus__(AsyncStatus.Idle);
            finishFireflySessionReplacement(replacementId);
        }
    }
}

/** Revoke client-visible Firefly authority while retaining the Bearer long
 * enough for the account-removal flow to delete its remote metrics. */
async function revokeLocalFireflyAccessIfNeeded() {
    if (hasAnyProfile()) return false;
    accountOverwriteGeneration += 1;
    finishFireflySessionReplacement(getOwnedFireflySessionReplacement());
    invalidateFireflyTransition();
    revokeFireflyLensAccess();
    useFireflyProfileStore.getState().clear();
    usePreferencesState.getState().resetPreferences();
    writeHomeSessionHint('0');
    await cancelAndRemoveFollowingQueries(queryClient);
    return true;
}

function removeFireflySessionIfNeeded() {
    if (hasAnyProfile()) return;
    revokeFireflySession(fireflySessionHolder.session);
    fireflySessionHolder.removeSession();
}

export interface AccountOptions {
    // set the account as the current account, default: true
    setAsCurrent?: boolean | ((account: Account) => Promise<void>);
    // skip the belongs to check, default: false
    skipBelongsToCheck?: boolean;
    // resume accounts from firefly, default: false
    skipResumeFireflyAccounts?: boolean;
    // resume the firefly session, default: false
    skipResumeFireflySession?: boolean;
    // skip reporting farcaster signer, default: true
    skipReportFarcasterSigner?: boolean;
    // skip syncing accounts, default: false
    skipSyncAccounts?: boolean;
    // bind lens manager
    bindLensManager?: boolean;
    // force upload session to metrics for account, default: false
    forceUploadMetrics?: boolean;
    // force overwrite the current Firefly session without re-prompting when the user already confirmed switching
    forceOverwrite?: boolean;
    // early return signal
    signal?: AbortSignal;
}

/** Local-only undo of a social account added by a login whose Firefly session
 * failed to resume: no remote revoke or metrics cleanup, the user may just retry. */
async function rollbackAddedSocialAccount(account: Account, previousCurrent: Profile | null) {
    const source = account.profile.profileSource;
    const state = getProfileState(source);
    const added = state.accounts.find((x) => isSameAccount(x, account));
    if (!added) return;

    invalidateProfileTransitions(source);
    const restore =
        isSameProfile(state.currentProfile, account.profile) && previousCurrent
            ? state.accounts.find((x) => !isSameAccount(x, account) && isSameProfile(x.profile, previousCurrent))
            : undefined;
    state.removeAccount(added);
    if (restore) {
        await switchAccount(restore, { bindLensManager: false });
    } else if (!getProfileState(source).currentProfile) {
        if (source === Source.Twitter) twitterSessionHolder.clearSession();
        else resolveSessionHolderFromProfileSource(source).removeSession();
    }

    if (NEXT_AUTH_SOURCES.some((x) => x === source) && !getProfileState(source).currentProfile) {
        await runTwitterAuthCleanup(() => signOut({ redirect: false }));
    }
}

export async function addAccount(account: Account, options?: AccountOptions) {
    const {
        setAsCurrent = true,
        skipBelongsToCheck = false,
        skipResumeFireflyAccounts = false,
        skipResumeFireflySession = false,
        skipReportFarcasterSigner = true,
        skipSyncAccounts = false,
        bindLensManager = true,
        forceUploadMetrics = false,
        forceOverwrite = false,
    } = options ?? {};
    let signal = options?.signal;
    throwIfAborted(signal);

    const { state, sessionHolder } = getContext(account.profile.profileSource);
    const overwriteGeneration = accountOverwriteGeneration;
    const previousCurrent = state.currentProfile;
    const wasStored = state.accounts.some((x) => isSameAccount(x, account));
    let addedToStore = false;

    const fireflySession = getFireflySession(account);
    const currentFireflySession = getProfileState(Source.Firefly).currentProfileSession as FireflySession | null;
    const setAsCurrentProfile = typeof setAsCurrent === 'boolean' ? setAsCurrent : true;

    const belongsTo = forceOverwrite
        ? false
        : skipBelongsToCheck || !fireflySession || !currentFireflySession || !hasAnyProfile()
          ? true
          : isSameSession(currentFireflySession, fireflySession);
    let replacementId: string | undefined;

    if (!belongsTo) {
        logger.warn('[account] account does not belong to the current firefly session.', {
            profileSource: account.profile.profileSource,
            sessionType: account.session.type,
        });
    }

    // resolve conflicted firefly sessions
    if (!skipResumeFireflyAccounts && fireflySession && !belongsTo) {
        // Closing the login modal unmounts the view that owns `signal` and aborts
        // it, so from here the user's answer in the confirm modal decides alone.
        signal = undefined;
        closeLoginModal();

        const confirmed = forceOverwrite
            ? true
            : await openAndWaitForCloseConfirmFireflyModal({
                  account,
              });

        if (currentFireflySession?.profileId) {
            captureAccountConflictEvent(fireflySession.accountIdForEvent, confirmed);
        }

        if (confirmed) {
            replacementId = await updateState([account], {
                setAsCurrent,
                overwrite: !belongsTo,
            });
            if (skipResumeFireflySession) {
                finishFireflySessionReplacement(replacementId);
            }
        } else {
            // sign out tw from server if needed
            if (TwitterSession.isNextAuth(account.session)) {
                await runTwitterAuthCleanup(() => signOut({ redirect: false }));
                // The cleanup supersedes the X login that set the status, so that
                // login can no longer reset it.
                state.__setStatus__(AsyncStatus.Idle);
            }

            // the user rejected to store conflicting accounts
            if (!belongsTo) return false;

            // the user rejected to restore accounts from firefly
            if (account.session.type === SessionType.Firefly) return false;
        }
    }

    // add account to store cause it's from the same firefly session
    if (belongsTo && account.session.type !== SessionType.Firefly) {
        throwIfAborted(signal);
        addedToStore = !wasStored;
        const requiresIsolatedTransition =
            setAsCurrentProfile &&
            (account.profile.profileSource === Source.Farcaster ||
                account.profile.profileSource === Source.Lens ||
                account.profile.profileSource === Source.Bsky);
        if (requiresIsolatedTransition) {
            await transitionProfileSession(
                account.profile.profileSource,
                state,
                sessionHolder,
                account,
                typeof setAsCurrent === 'function' ? () => setAsCurrent(account) : undefined,
            );
        } else {
            state.addAccount(account, setAsCurrentProfile);
            if (typeof setAsCurrent === 'function') await setAsCurrent(account);
            else if (setAsCurrent) await sessionHolder.resumeSession(account.session);
            throwIfAborted(signal);
        }
    }

    // resume firefly session
    if (!skipResumeFireflySession) {
        try {
            throwIfAborted(signal);
            logger.warn('[addAccount] resume firefly session');
            await resumeFireflySession(account, signal, replacementId);
            throwIfAborted(signal);
        } catch (error) {
            // Keeping the social account without its Firefly session leaves a half-login
            // (no Firefly APIs, no logout entry), so undo it unless a logout already ran.
            if (addedToStore && overwriteGeneration === accountOverwriteGeneration) {
                await runInSafeAsync(() => rollbackAddedSocialAccount(account, previousCurrent), {
                    onError: (rollbackError) =>
                        captureException(ExceptionId.RUNTIME_ERROR, rollbackError, {
                            handler: 'account',
                            op: 'rollbackAddedSocialAccount',
                        }),
                });
            }
            throw error;
        } finally {
            finishFireflySessionReplacement(replacementId);
        }
    }

    // report farcaster signer
    runInSafeAsync(
        async () => {
            if (
                !skipReportFarcasterSigner &&
                fireflySessionHolder.session &&
                account.session.type === SessionType.Farcaster
            ) {
                logger.warn('[addAccount] report farcaster signer');
                reportFarcasterSigner(account.session as FireflySession);
            }
        },
        {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'account', op: 'reportFarcasterSigner' }),
        },
    );

    const willSyncMetrics = !skipSyncAccounts && !!fireflySession;
    // Raised before the Lens manager prompt: the prompt closes the login modal, and the signup
    // page must find the sync already pending when the prompt closes, not a gap before it starts.
    if (willSyncMetrics) useGlobalState.getState().setIsSyncingMetrics(true);

    if (account.profile.profileSource === Source.Lens && bindLensManager && setAsCurrent && belongsTo) {
        await runInSafeAsync(() => setPrivyAsLensManager(account), {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'account', op: 'setPrivyAsLensManager' }),
        });
    }

    captureAccountLoginEvent(account);
    if (fireflySession?.payload?.isNew) {
        runInSafeAsync(() => trackReferralConversion(fireflySession));
    }
    if (account.fireflySession?.payload?.isNew) captureAccountCreateSuccessEvent(account);

    if (willSyncMetrics) {
        // no need to wait, and we use another status to record. Raised again here: an earlier
        // sync finishing while the prompt was open has released the flag.
        useGlobalState.getState().setIsSyncingMetrics(true);
        checkAndSyncMetrics(account, { bindLensManager, forceUploadMetrics })
            .finally(async () => {
                // every exit path must release isSyncingMetrics — the signup page
                // blocks its redirect on it and a leaked `true` strands the user
                try {
                    const fireflyAccountId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
                    if (!fireflyAccountId) return;

                    const newLensAccounts = await runInSafeAsync(
                        () =>
                            autoLoginLensAccountsInSignup({
                                fireflyAccountId: fireflyAccountId.toString(),
                                forceUseCache: true,
                            }),
                        {
                            onError: (error) =>
                                captureException(ExceptionId.RUNTIME_ERROR, error, {
                                    handler: 'account',
                                    op: 'autoLoginLensAccountsInSignup',
                                }),
                        },
                    );
                    if (newLensAccounts?.length) {
                        await runInSafeAsync(
                            async () => {
                                await updateLensAccounts(newLensAccounts);
                                queryClient.setQueryData(
                                    ['auto-login', Source.Lens, fireflyAccountId],
                                    newLensAccounts,
                                );
                            },
                            {
                                onError: (error) =>
                                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                                        handler: 'account',
                                        op: 'updateLensAccounts',
                                    }),
                            },
                        );
                    }
                } finally {
                    useGlobalState.getState().setIsSyncingMetrics(false);
                }
            })
            .catch((error) => {
                // .finally re-propagates a checkAndSyncMetrics rejection; swallow it
                // here so it doesn't surface as an unhandled rejection
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'account',
                    op: 'checkAndSyncMetrics',
                });
            });
    }

    // account has been added to the store
    return true;
}

export async function addAccounts(fireflySession: FireflySession, accounts: Account[], options?: AccountOptions) {
    const {
        setAsCurrent = true,
        skipBelongsToCheck = false,
        skipResumeFireflyAccounts = false,
        skipResumeFireflySession = false,
        skipReportFarcasterSigner = true,
        signal,
    } = options ?? {};
    if (!accounts.length) return false;
    let replacementId: string | undefined;

    if (!skipResumeFireflyAccounts) {
        const currentFireflySession = getProfileState(Source.Firefly).currentProfileSession as FireflySession | null;

        if (!currentFireflySession) {
            await updateState(accounts, {
                setAsCurrent,
            });
        }

        const belongsTo =
            skipBelongsToCheck || !fireflySession || !currentFireflySession || !hasAnyProfile()
                ? true
                : isSameSession(fireflySession, currentFireflySession);
        if (!belongsTo) {
            const confirmed = await openAndWaitForCloseConfirmFireflyModal({
                account: accounts[0]!,
            });
            if (currentFireflySession?.profileId) {
                captureAccountConflictEvent(fireflySession.accountIdForEvent, confirmed);
            }
            if (!confirmed) return false;
            replacementId = await updateState(accounts, {
                setAsCurrent,
                overwrite: !belongsTo,
            });
        }

        try {
            const allProfiles = getAllProfiles();
            const profilesToSync = accounts.filter(
                (account) => !allProfiles.some((profile) => isSameProfile(account.profile, profile)),
            );

            if (profilesToSync.length > 0) {
                await updateState(profilesToSync, {
                    setAsCurrent,
                    overwrite: false,
                });
            }

            replacementId =
                (await updateState(accounts, {
                    setAsCurrent,
                    overwrite: !belongsTo,
                })) ?? replacementId;
        } catch (error) {
            finishFireflySessionReplacement(replacementId);
            throw error;
        }
    }

    if (skipResumeFireflySession) {
        finishFireflySessionReplacement(replacementId);
    }

    // resume firefly session
    if (!skipResumeFireflySession && accounts[0]) {
        try {
            logger.warn('[addAccount] resume firefly session');
            await resumeFireflySession(accounts[0]!, signal, replacementId);
        } finally {
            finishFireflySessionReplacement(replacementId);
        }
    }

    // report farcaster signer
    if (!skipReportFarcasterSigner) {
        runInSafeAsync(
            async () => {
                for (const account of accounts) {
                    if (fireflySessionHolder.session && account.session.type === SessionType.Farcaster) {
                        await reportFarcasterSigner(account.session as FireflySession);
                    }
                }
            },
            {
                onError: (error) =>
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'account',
                        op: 'reportFarcasterSigner',
                    }),
            },
        );
    }

    accounts.forEach((account) => {
        captureAccountLoginEvent(account);
    });
    if (fireflySession?.payload?.isNew) {
        runInSafeAsync(() => trackReferralConversion(fireflySession));
        captureAccountCreateSuccessEvent(accounts[0]);
    }

    return true;
}

export async function switchAccount(
    account: Account,
    options?: {
        bindLensManager?: boolean;
        signal?: AbortSignal;
    },
) {
    const { bindLensManager = true } = options ?? {};

    const profileSource = account.profile.profileSource;
    const { state, sessionHolder } = getContext(profileSource);
    const requiresIsolatedSessionTransition =
        profileSource === Source.Farcaster || profileSource === Source.Lens || profileSource === Source.Bsky;
    throwIfAborted(options?.signal);
    const reservedProfileTransition = requiresIsolatedSessionTransition
        ? reserveProfileTransition(profileSource, state)
        : undefined;

    let session = account.session;
    let twitterTransition: number | undefined;

    // check session
    try {
        session = await ensureSessionIsValid(session, options?.signal);
    } catch (error) {
        if (reservedProfileTransition) assertProfileTransition(profileSource, reservedProfileTransition);
        if (error instanceof SessionExpiredError) {
            if (reservedProfileTransition) releaseProfileTransition(profileSource, reservedProfileTransition);
            dispatchCustomEvent(EVENT_FIREFLY_SESSION_EXPIRED, { account });
            throw error;
        }
        if (options?.signal?.aborted && reservedProfileTransition) {
            releaseProfileTransition(profileSource, reservedProfileTransition);
        }
        throwIfAborted(options?.signal);
    }

    if (options?.signal?.aborted && reservedProfileTransition) {
        releaseProfileTransition(profileSource, reservedProfileTransition);
    }
    throwIfAborted(options?.signal);
    if (reservedProfileTransition) assertProfileTransition(profileSource, reservedProfileTransition);

    if (profileSource === Source.Firefly) {
        await resumeFireflySession({ ...account, session }, options?.signal);
        return;
    }

    switch (profileSource) {
        case Source.FireflyLens:
            // Backend-managed, independent session — never switched into via the generic flow.
            throw new NotAllowedError();
        case Source.Farcaster:
        case Source.Lens:
        case Source.Bsky:
            break;
        case Source.Twitter: {
            const nextSession = session as TwitterSession;
            const prevSession = twitterSessionHolder.session;
            twitterTransition = beginTwitterAuthTransition();
            state.__setStatus__(AsyncStatus.Pending);

            try {
                const sessionPayload = await runTwitterAuthTransition(twitterTransition, async (signal) => {
                    await twitterSessionHolder.resumeSession(nextSession);
                    signal.throwIfAborted();
                    return TwitterAuthProvider.login(false, signal);
                });
                if (!sessionPayload) {
                    throw new Error('Failed to login Twitter');
                }
            } catch (error) {
                if (error instanceof TwitterAuthTransitionSupersededError) throw error;

                try {
                    if (prevSession) {
                        const restoredPayload = await runTwitterAuthTransition(twitterTransition, async (signal) => {
                            await twitterSessionHolder.resumeSession(prevSession);
                            signal.throwIfAborted();
                            return TwitterAuthProvider.login(false, signal);
                        });
                        if (!restoredPayload) throw new Error('Failed to restore the previous Twitter session.');
                    } else {
                        state.clear();
                        twitterSessionHolder.clearSession();
                        void runInSafeAsync(() => twitterSessionHolder.logoutRemote());
                    }
                } catch (rollbackError) {
                    if (
                        rollbackError instanceof TwitterAuthTransitionSupersededError ||
                        !isTwitterAuthTransitionCurrent(twitterTransition)
                    ) {
                        throw new TwitterAuthTransitionSupersededError();
                    }
                    state.clear();
                    twitterSessionHolder.clearSession();
                    void runInSafeAsync(() => twitterSessionHolder.logoutRemote());
                    captureException(ExceptionId.RUNTIME_ERROR, rollbackError, {
                        handler: 'account',
                        op: 'twitterSwitchRollback',
                    });
                } finally {
                    if (isTwitterAuthTransitionCurrent(twitterTransition)) {
                        state.__setStatus__(AsyncStatus.Idle);
                    }
                }

                throw error;
            }

            break;
        }
        case Source.Telegram:
        case Source.Google:
        case Source.Apple:
        case Source.Email:
            await sessionHolder.resumeSession(account.session);
            break;
        default:
            safeUnreachable(profileSource);
    }

    const newAccount = {
        ...account,
        session,
    };
    if (requiresIsolatedSessionTransition) {
        await transitionProfileSession(
            profileSource,
            state,
            sessionHolder,
            newAccount,
            undefined,
            reservedProfileTransition,
        );
    } else {
        if (twitterTransition !== undefined) assertTwitterAuthTransition(twitterTransition);

        try {
            state.addAccount(newAccount, true);
        } finally {
            if (
                profileSource === Source.Twitter &&
                twitterTransition !== undefined &&
                isTwitterAuthTransitionCurrent(twitterTransition)
            ) {
                state.__setStatus__(AsyncStatus.Idle);
            }
        }
    }

    if (profileSource === Source.Lens && bindLensManager) {
        await runInSafeAsync(() => setPrivyAsLensManager(account), {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'account', op: 'setPrivyAsLensManager' }),
        });
    }
    // only refresh current profile, because session has been updated
    await runInSafeAsync(() => getProfileState(profileSource)?.refreshCurrentAccount(false));

    // try re-login with privy for lens if possible
    if (profileSource === Source.Lens) {
        runInSafe(() => {
            const privyEvm = first(useFireflyWalletStore.getState().wallets.ethereum)?.address;
            const signer = getLensAuthenticatedSigner(lensSessionHolder.sessionRequired.identityToken);
            if (!privyEvm || isSameEthereumAddress(privyEvm, signer)) return;

            reLoginLensCurrentAccountWithPrivy(newAccount);
        });
    }
}

async function removeAccount(account: Account, signal?: AbortSignal) {
    const { state, sessionHolder } = getContext(account.profile.profileSource);
    invalidateProfileTransitions(account.profile.profileSource);

    // switch to next available account if the current account is removing.
    if (isSameProfile(state.currentProfile, account.profile)) {
        const nextAccount = state.accounts.find((x) => !isSameAccount(account, x));
        if (nextAccount) {
            await switchAccount(nextAccount, { signal, bindLensManager: false });
            state.removeAccount(account);
        } else {
            state.removeAccount(account);
            sessionHolder.removeSession();
        }
    } else {
        state.removeAccount(account);
    }
    revokeRemoteSession(account);

    // Stop rendering/querying private feeds immediately, but retain the Firefly
    // Bearer until the remote account metadata and metrics cleanup has finished.
    const shouldRemoveFireflySession = await revokeLocalFireflyAccessIfNeeded();
    try {
        const passcode = await verifyAndGetPassword();
        if (passcode) {
            const remoteAccounts = await downloadAccounts();
            const remoteProfiles = compact(
                remoteAccounts.map(({ metaInfo }) => {
                    if (metaInfo.platform === 'bluesky') {
                        return null;
                    }
                    const source = resolveSocialSource(metaInfo.platform);

                    return {
                        ...createDummyProfile(source),
                        profileId: metaInfo.profileId,
                        handle: metaInfo.profileHandle,
                        displayName: metaInfo.name,
                        pfp: metaInfo.avatar,
                    } satisfies Profile;
                }),
            );
            if (remoteProfiles.some((x) => isSameProfile(x, account.profile))) {
                await deleteMetrics(passcode, [
                    `${resolveSocialSourceInUrl(account.profile.source)}:${account.profile.profileId}`,
                ]);
            }
        }
    } finally {
        if (shouldRemoveFireflySession) removeFireflySessionIfNeeded();
    }

    await runInSafeAsync(async () => {
        const isNextAuthAccount = NEXT_AUTH_SOURCES.some((source) => account.profile.profileSource === source);
        if (isNextAuthAccount && !state.currentProfile) {
            if (account.profile.profileSource === Source.Twitter) twitterSessionHolder.clearSession();
            else resolveSessionHolderFromProfileSource(account.profile.profileSource)?.removeSession();
            await runTwitterAuthCleanup(() => signOut({ redirect: false }));
        }
    });
    captureAccountLogoutEvent(account);
}

export async function removeAccountsByProfiles(profiles: Profile[], signal?: AbortSignal) {
    for (const profile of profiles) {
        const { state, sessionHolder } = getContext(profile.profileSource);
        invalidateProfileTransitions(profile.profileSource);
        const account = state.accounts.find((x) => isSameProfile(x.profile, profile));

        if (!account) continue;

        if (isSameProfile(state.currentProfile, profile)) {
            const nextAccount = state.accounts.find((x) => !isSameAccount(account, x));
            if (nextAccount) {
                await switchAccount(nextAccount, { signal, bindLensManager: false });
                state.removeAccount(account);
            } else {
                state.removeAccount(account);
                sessionHolder.removeSession();
            }
        } else {
            state.removeAccount(account);
        }
        revokeRemoteSession(account);

        await runInSafeAsync(async () => {
            const isNextAuthAccount = NEXT_AUTH_SOURCES.some((source) => account.profile.profileSource === source);
            if (isNextAuthAccount && !state.currentProfile) {
                if (account.profile.profileSource === Source.Twitter) twitterSessionHolder.clearSession();
                else resolveSessionHolderFromProfileSource(account.profile.profileSource)?.removeSession();
                await runTwitterAuthCleanup(() => signOut({ redirect: false }));
            }
        });

        captureAccountLogoutEvent(account);
    }

    const shouldRemoveFireflySession = await revokeLocalFireflyAccessIfNeeded();
    try {
        const passcode = await verifyAndGetPassword();
        if (passcode) {
            await deleteMetrics(
                passcode,
                profiles.map((x) => `${resolveSocialSourceInUrl(x.source)}:${x.profileId}`),
            );
        }
    } finally {
        if (shouldRemoveFireflySession) removeFireflySessionIfNeeded();
    }
}

export async function removeAccountByProfileId(source: ProfileSource, profileId: string) {
    const { accounts } = getProfileState(source);
    const account = accounts.find((x) => x.profile.profileId === profileId);
    if (!account) {
        logger.warn('[removeAccountByProfileId] Account not found.', { source });
        return;
    }

    await removeAccount(account);
}

export async function removeCurrentAccount(source: SocialSource) {
    const { currentProfile } = getProfileState(source);
    if (!currentProfile) {
        logger.warn(`[removeCurrentAccount] Current account not found: ${source}`);
        return;
    }

    await removeAccountByProfileId(source, currentProfile.profileId);
}

export async function removeAllAccounts() {
    accountOverwriteGeneration += 1;
    clearAutoLoginLensCache();
    invalidateProfileTransitions();
    finishFireflySessionReplacement(getOwnedFireflySessionReplacement());
    invalidateFireflyTransition();
    const allAccounts = SORTED_SOCIAL_SOURCES.flatMap((x) => getProfileState(x).accounts);
    const remoteCleanups: RemoteSessionCleanup[] = [];

    // Fail closed synchronously for every local store and holder first. Remote
    // sign-out failures must never skip a later provider or Firefly cleanup.
    for (const source of SORTED_SOCIAL_SOURCES) {
        const state = getProfileState(source);
        const holder = resolveSessionHolder(source);
        const hadTwitterSession =
            source === Source.Twitter &&
            (!!twitterSessionHolder.session ||
                state.accounts.some((account) => TwitterSession.isNextAuth(account.session)));

        state.clear();
        if (source === Source.Twitter) {
            twitterSessionHolder.clearSession();
            if (hadTwitterSession) remoteCleanups.push((signal) => twitterSessionHolder.logoutRemote(signal));
        } else {
            holder.removeSession();
        }

        if (hadTwitterSession) {
            remoteCleanups.push(() => runTwitterAuthCleanup(() => signOut({ redirect: false })));
        }
    }

    const thirdPartyState = useThirdPartyProfileStore.getState();
    const hadThirdPartySession =
        thirdPartyState.accounts.length > 0 ||
        SORTED_THIRD_PARTY_SOURCES.some((source) => !!resolveSessionHolderFromProfileSource(source).session);
    thirdPartyState.clear();

    for (const source of SORTED_THIRD_PARTY_SOURCES) {
        resolveSessionHolderFromProfileSource(source).removeSession();
    }

    if (hadThirdPartySession) {
        remoteCleanups.push(() => runTwitterAuthCleanup(() => signOut({ redirect: false })));
    }

    revokeFireflyLensAccess();
    useFireflyProfileStore.getState().clear();
    usePreferencesState.getState().resetPreferences();
    fireflySessionHolder.removeSession();
    writeHomeSessionHint('0');

    await cancelAndRemoveFollowingQueries(queryClient);

    await settleRemoteSessionCleanups(remoteCleanups, 'removeAllAccountsRemoteCleanup');

    queryClient.invalidateQueries({ queryKey: queryMyAllConnections.queryKey });

    captureAccountLogoutAllEvent(allAccounts);
}
