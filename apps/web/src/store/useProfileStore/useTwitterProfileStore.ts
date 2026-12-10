'use client';

import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';
import { AbortError, AuthenticationError, ForbiddenError } from '@dimensiondev/utils/error';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { t } from '@lingui/core/macro';
import dayjs from 'dayjs';

import { FetchError, FireflyAlreadyBoundError } from '#/constants/error.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { enqueueForbiddenMessage, enqueueMessageFromError, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { getBootSession } from '#/helpers/getBootSession.js';
import {
    addTwitterAccount,
    fetchTwitterAccountProfile,
    switchTwitterAccount,
} from '#/providers/twitter/addTwitterAccount.js';
import { TwitterAuthProvider } from '#/providers/twitter/Auth.js';
import {
    beginTwitterAuthTransition,
    isTwitterAuthTransitionCurrent,
    runTwitterAuthFollowUp,
    runTwitterAuthTransition,
    TwitterAuthBlockedError,
    TwitterAuthTransitionSupersededError,
} from '#/providers/twitter/AuthTransition.js';
import {
    checkTwitterAppCredentialError,
    isTwitterAppCredentialRevokedError,
} from '#/providers/twitter/checkTwitterAppCredentialError.js';
import { forceTwitterSignOut } from '#/providers/twitter/forceSignOut.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface TwitterNextSession {
    expires: string;
    token: {
        createdAt: number;
        expiresAt: number;
    };
    type: SessionType.Twitter;
    user?: {
        email: string;
        id: string;
        image: string;
        name: string;
    };
}

// A returning X session is re-checked against X (login, profile, badges) at most this
// often; a revoked one still fails on the first X call and is dropped by its handler.
const REVALIDATE_INTERVAL = 6 * 60 * 60 * 1000;
const REVALIDATED_AT_KEY = 'twitter-revalidated-at';

function getRevalidatedAt(profileId: string) {
    try {
        const stored = JSON.parse(localStorage.getItem(REVALIDATED_AT_KEY) ?? 'null') as {
            profileId: string;
            at: number;
        } | null;
        return stored?.profileId === profileId ? stored.at : 0;
    } catch {
        return 0;
    }
}

function setRevalidatedAt(profileId: string) {
    try {
        localStorage.setItem(REVALIDATED_AT_KEY, JSON.stringify({ profileId, at: Date.now() }));
    } catch {
        // Storage unavailable: revalidate on every load as before.
    }
}

const state = createProfileState(
    {},
    {
        name: 'twitter-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state || bom.location?.pathname.includes('/telegram/login')) return;

            state.upgrade();
            const transition = beginTwitterAuthTransition();
            // Set once the cookie turns out to be a fresh X sign-in; until then this is a background restore.
            let isNewLogin = false;
            let loggedIn: {
                payload: Awaited<ReturnType<typeof TwitterAuthProvider.login>> & {};
                profile: Awaited<ReturnType<typeof fetchTwitterAccountProfile>>;
            } | null = null;

            try {
                const session = state.currentProfileSession as TwitterSession | null;
                // A persisted session can already render (the streamed Following feed stays
                // mounted); Pending here tears that feed down for the whole revalidation.
                // Only a restore from the server cookie alone has nothing to show yet.
                if (!session) state.__setStatus__(AsyncStatus.Pending);

                // clean the local store if the consumer secret is not hidden
                if (session?.payload.consumerSecret && session.payload.consumerSecret !== HIDDEN_SECRET) {
                    state.clear();
                    return;
                }

                // Consumers no longer wait out the revalidation below, and a fetch without a
                // resumed holder falls back to anonymous: resume the persisted session up
                // front. A newer cookie login replaces it below; a dead one is cleared with
                // the store.
                if (session) await twitterSessionHolder.resumeSession(session);

                const nextSession = (await runInSafeAsync(() => getBootSession(), {
                    onError: (error) =>
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'useTwitterProfileStore',
                            op: 'getSession',
                        }),
                })) as TwitterNextSession | null;
                const idFromSession = nextSession?.type === SessionType.Twitter ? nextSession?.user?.id : undefined;
                const createdAt = dayjs((nextSession?.token.createdAt || 0) * 1000);
                isNewLogin =
                    !!idFromSession &&
                    !state.accounts.some((x) => x.session.profileId === idFromSession) &&
                    dayjs().diff(createdAt, 'minute') < 5;

                // Signed out of X: /api/twitter/login can only answer null, skip it and the logout.
                if (!session && nextSession?.type !== SessionType.Twitter) {
                    state.clear();
                    twitterSessionHolder.clearSession();
                    return;
                }

                // Same account as the cookie, recently checked and fully signed in: the session
                // resumed above is enough, skip the X round trips.
                const isFreshlyRevalidated =
                    !!session &&
                    !isNewLogin &&
                    idFromSession === session.profileId &&
                    state.accounts.some((x) => x.session.profileId === session.profileId) &&
                    !!useFireflyProfileStore.getState().currentProfileSession &&
                    Date.now() - getRevalidatedAt(session.profileId) < REVALIDATE_INTERVAL;
                if (isFreshlyRevalidated) return;

                // The cookie-setting login and the first X call (the profile fetch, where a
                // stale session stalls) run in the bounded mutation. Publishing the account
                // can wait on the account conflict prompt and on several Firefly requests,
                // so it runs as a follow-up that a logout or a newer account switch still
                // invalidates, but no deadline does.
                loggedIn = await runTwitterAuthTransition(transition, async (signal) => {
                    if (session && !isNewLogin) await twitterSessionHolder.resumeSession(session);
                    signal.throwIfAborted();
                    const payload = await TwitterAuthProvider.login(isNewLogin, signal);
                    if (!payload) return null;
                    return { payload, profile: await fetchTwitterAccountProfile(payload, signal) };
                });
                if (!loggedIn) {
                    state.clear();
                    twitterSessionHolder.removeSession();
                    return;
                }

                const { payload: sessionPayload, profile } = loggedIn;
                await runTwitterAuthFollowUp(transition, async (signal) => {
                    await addTwitterAccount(sessionPayload, profile, isNewLogin, signal);
                    signal.throwIfAborted();
                    await twitterSessionHolder.resumeSession(
                        TwitterSession.from(sessionPayload.clientId, sessionPayload),
                    );
                    setRevalidatedAt(profile.profileId);
                });
            } catch (error) {
                if (error instanceof TwitterAuthTransitionSupersededError) return;

                // X without a Firefly session is a dead end (Firefly APIs 401, no logout
                // entry), so drop it and land signed out rather than half-logged-in.
                const dropHalfLogin = () => {
                    if (useFireflyProfileStore.getState().currentProfileSession) return;
                    state.clear();
                    twitterSessionHolder.clearSession();
                    void runInSafeAsync(() => forceTwitterSignOut(), {
                        onError: (error) =>
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'useTwitterProfileStore',
                                op: 'signOutHalfLogin',
                            }),
                    });
                };

                if (error instanceof FetchError) {
                    if (isNewLogin && useFireflyProfileStore.getState().currentProfileSession) {
                        void runInSafeAsync(() => forceTwitterSignOut(), {
                            onError: (signOutError) =>
                                captureException(ExceptionId.RUNTIME_ERROR, signOutError, {
                                    handler: 'useTwitterProfileStore',
                                    op: 'clearFailedBindCookie',
                                }),
                        });
                        enqueueMessageFromError(error, t`Oops... Something went wrong. Please try again`);
                    } else {
                        dropHalfLogin();
                    }
                    return;
                }
                if (error instanceof ForbiddenError) {
                    dropHalfLogin();
                    enqueueForbiddenMessage();
                    return;
                }
                if (error instanceof FireflyAlreadyBoundError) {
                    dropHalfLogin();
                    // Clear the transient NextAuth X cookie so page reloads don't replay the
                    // conflicting bind, while keeping the current Firefly and existing X sessions intact.
                    if (isNewLogin && useFireflyProfileStore.getState().currentProfileSession) {
                        void runInSafeAsync(() => forceTwitterSignOut(), {
                            onError: (signOutError) =>
                                captureException(ExceptionId.RUNTIME_ERROR, signOutError, {
                                    handler: 'useTwitterProfileStore',
                                    op: 'clearConflictBindCookie',
                                }),
                        });
                    }
                    const conflictProfile = loggedIn?.profile;
                    const conflictSession = error.session instanceof TwitterSession ? error.session : undefined;
                    const twitterId = conflictProfile?.profileId ?? error.profileId;
                    openBindConflictModal({
                        source: Source.Twitter,
                        accountLabel: conflictProfile?.handle ? `@${conflictProfile.handle}` : undefined,
                        lookup: twitterId ? { twitterId } : undefined,
                        onSwitchAccount:
                            conflictProfile && conflictSession
                                ? async () => {
                                      const done = await switchTwitterAccount(conflictSession, conflictProfile);
                                      if (done) {
                                          await twitterSessionHolder.resumeSession(conflictSession);
                                          setRevalidatedAt(conflictProfile.profileId);
                                      }
                                  }
                                : undefined,
                    });
                    return;
                }

                // A prior auth mutation blew its 8s deadline (e.g. resuming a session whose
                // OAuth tokens were minted under a rotated X app key, so the resume call
                // stalls instead of failing fast). Tear the cookies down directly — a slow
                // NextAuth signOut() would leave the session cookie behind and the next load
                // would re-hit the same stall.
                if (error instanceof TwitterAuthBlockedError) {
                    state.clear();
                    twitterSessionHolder.clearSession();
                    void runInSafeAsync(() => forceTwitterSignOut(), {
                        onError: (error) =>
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'useTwitterProfileStore',
                                op: 'forceSignOutBlockedAuth',
                            }),
                    });
                    enqueueWarningMessage(
                        t`Your X session has expired. Please refresh the page and sign in to X again.`,
                    );
                    return;
                }

                // Both cases mean the stored X session is unusable and must be dropped:
                // - AuthenticationError: getProfileById rejected the session as unauthorized,
                //   i.e. it simply expired — sign out quietly, no alarming toast.
                // - TwitterAppCredentialRevokedError: the post-migration app key lost its paid
                //   plan, so the session can't recover on resume — sign out AND actively prompt
                //   the user to sign in to X again.
                const isRevokedAppCredential = isTwitterAppCredentialRevokedError(error);
                if (error instanceof AuthenticationError || isRevokedAppCredential) {
                    state.clear();
                    twitterSessionHolder.clearSession();
                    void runInSafeAsync(() => forceTwitterSignOut(), {
                        onError: (error) =>
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'useTwitterProfileStore',
                                op: 'signOutExpiredSession',
                            }),
                    });
                    void runInSafeAsync(() => twitterSessionHolder.logoutRemote(), {
                        onError: (error) =>
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'useTwitterProfileStore',
                                op: 'logoutExpiredSession',
                            }),
                    });
                    if (isRevokedAppCredential) checkTwitterAppCredentialError(error, { showToast: true });
                    return;
                }

                // Page teardown (crawler renderers, tab close/navigation) cancels the
                // in-flight login POST; a plain abort is not worth toasting or reporting.
                if (AbortError.is(error)) return;

                // Only a sign-in the user just made is worth a toast; a background restore of
                // a stale session fails on a page they did not act on, so drop it quietly.
                if (isNewLogin) {
                    enqueueMessageFromError(error, t`Oops... Something went wrong. Please try again`);
                } else {
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'useTwitterProfileStore',
                        op: 'restoreSession',
                    });
                }
                state.clear();
                twitterSessionHolder.removeSession();
            } finally {
                if (isTwitterAuthTransitionCurrent(transition)) state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useTwitterProfileStore = createSelectors(state, customSelectors);
