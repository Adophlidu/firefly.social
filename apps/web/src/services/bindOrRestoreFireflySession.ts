import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { AbortError } from '@dimensiondev/utils/error';

import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import {
    captureAccountBindConflictEvent,
    captureAccountBindSuccessEvent,
} from '#/providers/telemetry/captureAccountEvent.js';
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

        captureAccountBindSuccessEvent(session.type);

        // this will return the existing session
        return fireflySessionHolder.assertSession('[bindOrRestoreFireflySession] Failed to bind session with firefly.');
    } catch (error) {
        // skip if the error is due to the session being aborted (a cancel, not a failure)
        if (AbortError.is(error)) throw error;

        // Expected user conflict: keep the current Firefly session intact without reporting an error.
        if (error instanceof FireflyAlreadyBoundError) {
            captureAccountBindConflictEvent(session.type, 'submit');
            throw error;
        }

        captureException(ExceptionId.CUSTOM_ERROR, error, {
            type: 'bind_or_restore_firefly_session',
            profileId: session.profileId,
            sessionType: session.type,
        });

        // Already signed into Firefly: never silently fall back to signing into a different account.
        throw error;
    }
}
