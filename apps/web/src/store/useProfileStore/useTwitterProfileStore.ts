'use client';

import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { AsyncStatus, SessionType } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';
import { AbortError, AuthenticationError, ForbiddenError } from '@dimensiondev/utils/error';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { t } from '@lingui/core/macro';
import dayjs from 'dayjs';
import { getSession } from 'next-auth/react';

import { FetchError, FireflyAlreadyBoundError } from '#/constants/error.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { enqueueForbiddenMessage, enqueueMessageFromError, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { addTwitterAccount } from '#/providers/twitter/addTwitterAccount.js';
import { TwitterAuthProvider } from '#/providers/twitter/Auth.js';
import {
    beginTwitterAuthTransition,
    isTwitterAuthTransitionCurrent,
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

const state = createProfileState(
    {},
    {
        name: 'twitter-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state || bom.location?.pathname.includes('/telegram/login')) return;

            state.upgrade();
            const transition = beginTwitterAuthTransition();

            try {
                // show indicator if the session is from the server
                state.__setStatus__(AsyncStatus.Pending);

                const session = state.currentProfileSession as TwitterSession | null;
                // clean the local store if the consumer secret is not hidden
                if (session?.payload.consumerSecret && session.payload.consumerSecret !== HIDDEN_SECRET) {
                    state.clear();
                    return;
                }

                const nextSession = (await runInSafeAsync(() => getSession(), {
                    onError: (error) =>
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'useTwitterProfileStore',
                            op: 'getSession',
                        }),
                })) as TwitterNextSession | null;
                const idFromSession = nextSession?.type === SessionType.Twitter ? nextSession?.user?.id : undefined;
                const createdAt = dayjs((nextSession?.token.createdAt || 0) * 1000);
                const isNewLogin =
                    !!idFromSession &&
                    !state.accounts.some((x) => x.session.profileId === idFromSession) &&
                    dayjs().diff(createdAt, 'minute') < 5;

                const sessionPayload = await runTwitterAuthTransition(transition, async (signal) => {
                    // Resume and publish the account under the same serialized
                    // mutation as the cookie-setting login, so logout or a newer
                    // account switch can invalidate the entire sequence.
                    if (session && !isNewLogin) await twitterSessionHolder.resumeSession(session);
                    signal.throwIfAborted();

                    const payload = await TwitterAuthProvider.login(isNewLogin, signal);
                    if (!payload) return null;

                    await addTwitterAccount(payload, isNewLogin, signal);
                    signal.throwIfAborted();
                    await twitterSessionHolder.resumeSession(TwitterSession.from(payload.clientId, payload));
                    return payload;
                });
                if (!sessionPayload) {
                    state.clear();
                    twitterSessionHolder.removeSession();
                    return;
                }
            } catch (error) {
                if (error instanceof TwitterAuthTransitionSupersededError) return;
                if (error instanceof FetchError) return;
                if (error instanceof ForbiddenError) {
                    enqueueForbiddenMessage();
                    return;
                }
                if (error instanceof FireflyAlreadyBoundError) {
                    enqueueWarningMessage(
                        t`The account you are trying to log in with is already linked to a different Firefly account.`,
                    );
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

                enqueueMessageFromError(error, t`Oops... Something went wrong. Please try again`);
                state.clear();
                twitterSessionHolder.removeSession();
            } finally {
                if (isTwitterAuthTransitionCurrent(transition)) state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useTwitterProfileStore = createSelectors(state, customSelectors);
