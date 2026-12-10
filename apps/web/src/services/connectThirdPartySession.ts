import { SessionType, Source } from '@dimensiondev/enums';
import { AbortError, ForbiddenError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';

import { queryClient } from '#/configs/queryClient.js';
import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { decodeGoogleIdToken } from '#/helpers/decodeGoogleIdToken.js';
import { enqueueForbiddenMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import { resolveSourceFromSessionType } from '#/helpers/resolveSource.js';
import { ThirdPartySession } from '#/providers/third-party/Session.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';

interface ThirdPartyUser {
    email?: string | null;
    image?: string | null;
}

/**
 * Signs in with (or binds) a Google or Apple identity once its ID token is in hand,
 * whether it came back from the next-auth redirect or from Google One Tap.
 */
export async function connectThirdPartySession(session: ThirdPartySession, user: ThirdPartyUser) {
    const result = await addAccount(
        {
            profile: {
                ...createDummyProfile(Source.Farcaster),
                profileId: session.profileId,
                displayName: user.email ?? '',
                handle: user.email ?? '',
                fullHandle: user.email ?? '',
                pfp: user.image ?? '',
                profileSource: resolveSourceFromSessionType(session.type),
            },
            session,
            fireflySession: await bindOrRestoreFireflySession(session),
        },
        {
            skipBelongsToCheck: false,
            skipResumeFireflyAccounts: false,
            skipResumeFireflySession: false,
            skipSyncAccounts: false,
        },
    );
    if (!result) return false;

    queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
    enqueueSuccessMessage(t`Your ${session.type} account is now connected`);
    return true;
}

/**
 * Signs in with the ID token Google One Tap hands back. It is the same kind of token
 * next-auth gets from the Google redirect, so it goes through the same exchange.
 */
export async function connectGoogleIdToken(idToken: string) {
    const claims = decodeGoogleIdToken(idToken);
    if (!claims) throw new Error('Invalid Google ID token.');

    // Same shape as the session built from next-auth: id = Google `sub`, times in seconds.
    const session = new ThirdPartySession(SessionType.Google, claims.sub, idToken, claims.iat, claims.exp);
    return connectThirdPartySession(session, { email: claims.email, image: claims.picture });
}

/**
 * Toasts or opens conflict guidance for a failed `connectThirdPartySession`. Returns false
 * when the error is unexpected, so the caller can also drop the half-made session.
 */
export function reportThirdPartySessionError(
    error: unknown,
    session: { type: SessionType } | null,
    user?: ThirdPartyUser,
) {
    if (error instanceof ForbiddenError) {
        enqueueForbiddenMessage();
        return true;
    }
    if (
        error instanceof FireflyAlreadyBoundError &&
        (session?.type === SessionType.Google || session?.type === SessionType.Apple)
    ) {
        const conflictSession = error.session instanceof ThirdPartySession ? error.session : undefined;
        openBindConflictModal({
            source: resolveSourceFromSessionType(session.type),
            accountLabel: user?.email ?? undefined,
            onSwitchAccount: conflictSession
                ? async () => {
                      const fireflySession = await restoreFireflySession(conflictSession);
                      const result = await addAccount(
                          {
                              profile: {
                                  ...createDummyProfile(Source.Farcaster),
                                  profileId: conflictSession.profileId,
                                  displayName: user?.email ?? '',
                                  handle: user?.email ?? '',
                                  fullHandle: user?.email ?? '',
                                  pfp: user?.image ?? '',
                                  profileSource: resolveSourceFromSessionType(conflictSession.type),
                              },
                              session: conflictSession,
                              fireflySession,
                          },
                          {
                              forceOverwrite: true,
                              skipBelongsToCheck: false,
                              skipResumeFireflyAccounts: false,
                              skipResumeFireflySession: false,
                              skipSyncAccounts: false,
                          },
                      );
                      if (!result) return;
                      queryClient.refetchQueries({ queryKey: queryMyAllConnections.queryKey });
                      enqueueSuccessMessage(t`Your ${conflictSession.type} account is now connected`);
                  }
                : undefined,
        });
        return true;
    }

    // Page teardown (crawler renderers, tab close/navigation) cancels the
    // in-flight requests; a plain abort is not worth toasting or reporting.
    if (AbortError.is(error)) return true;

    enqueueMessageFromError(error, t`Oops... Something went wrong. Please try again`);
    return false;
}
