import { SessionHolder, SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { refreshLensSession } from '#/providers/lens/refreshLensSession.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

class LensSessionHolder extends SessionHolder<LensSession> {
    private clientTransition = 0;

    get transitionGeneration() {
        return this.clientTransition;
    }

    override assertSession(_?: string): LensSession {
        throw new Error('The Lens session holder does not maintain an internal session, yet the Lens client does.');
    }

    override async refreshSession() {
        const currentSession = useLensProfileStore.getState().currentProfileSession;
        if (!currentSession) throw new Error('No current session found.');

        return refreshLensSession(currentSession as LensSession);
    }

    override async resumeSession(session: LensSession) {
        this.clientTransition += 1;
        const transition = this.clientTransition;
        // Base cleanup clears the old internal session and Following cache
        // before the new session is allowed to become observable.
        await super.resumeSession(session);
        if (transition !== this.clientTransition) throw new SessionTransitionSupersededError();
    }

    override removeSession(): void {
        this.clientTransition += 1;
        super.removeSession();
    }
}

export const lensSessionHolder = new LensSessionHolder();
