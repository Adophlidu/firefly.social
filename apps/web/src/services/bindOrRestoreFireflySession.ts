import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { AbortError } from '@dimensiondev/utils/error';

import { FarcasterPatchSignerError, FireflyAlreadyBoundError, FireflyBindTimeoutError } from '#/constants/error.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Session } from '#/providers/types/Session.js';
import { bindFireflySession } from '#/services/bindFireflySession.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';

export async function bindOrRestoreFireflySession(session: Session, signal?: AbortSignal) {
    // No Firefly session yet (a fresh signup): creating one is the normal path,
    // not a failure — restore directly instead of throwing for control flow.
    if (!fireflySessionHolder.session) {
        return restoreFireflySession(session, signal);
    }

    try {
        await bindFireflySession(session, signal);

        // this will return the existing session
        return fireflySessionHolder.assertSession(
            '[bindOrRestoreFireflySession] Failed to bind farcaster session with firefly.',
        );
    } catch (error) {
        // skip if the error is due to the session being aborted (a cancel, not a failure)
        if (AbortError.is(error)) throw error;

        captureException(ExceptionId.CUSTOM_ERROR, error, {
            type: 'bind_or_restore_firefly_session',
            profileId: session.profileId,
            sessionType: session.type,
        });

        if (error instanceof FarcasterPatchSignerError) throw error;
        if (error instanceof FireflyBindTimeoutError) throw error;

        // enqueue error message later
        if (error instanceof FireflyAlreadyBoundError) throw error;

        // this will create a new session
        return restoreFireflySession(session, signal);
    }
}
