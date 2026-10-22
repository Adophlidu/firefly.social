import { SessionHolder, SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { refreshFireflyLensSession } from '#/providers/firefly-lens/refreshSession.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

/**
 * Session holder for the Firefly Social Account — deliberately independent from
 * `lensSessionHolder`, with its own session slot, so it can publish
 * without ever touching or swapping out the user's own current Lens session.
 */
class FireflyLensSessionHolder extends SessionHolder<FireflyLensSession> {
    private clientTransition = 0;

    get transitionGeneration() {
        return this.clientTransition;
    }

    override assertSession(_?: string): FireflyLensSession {
        throw new Error(
            'The Firefly Lens session holder does not maintain an internal session, yet the Lens client does.',
        );
    }

    override async refreshSession() {
        const currentSession = useFireflyLensProfileStore.getState().currentProfileSession;
        if (!currentSession) throw new Error('No current session found.');

        return refreshFireflyLensSession(currentSession as FireflyLensSession);
    }

    override async resumeSession(session: FireflyLensSession) {
        this.clientTransition += 1;
        const transition = this.clientTransition;
        await super.resumeSession(session);
        if (transition !== this.clientTransition) throw new SessionTransitionSupersededError();
    }

    override removeSession(): void {
        this.clientTransition += 1;
        super.removeSession();
    }
}

export const fireflyLensSessionHolder = new FireflyLensSessionHolder();
