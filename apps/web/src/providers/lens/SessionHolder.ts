import { SessionHolder, SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { createLensPublicClient } from '#/providers/lens/createLensPublicClient.js';
import { createLensSessionClient } from '#/providers/lens/createLensSessionClient.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { lensClientHolder } from '#/providers/lens/LensClientHolder.js';
import { lensSessionClientHolder } from '#/providers/lens/LensSessionClientHolder.js';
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
        // before the new SDK client is allowed to become observable.
        await super.resumeSession(session);

        const lensClient = createLensSessionClient();
        const sessionClient = await ensureLensResult(lensClient.resumeSession());
        if (transition !== this.clientTransition) throw new SessionTransitionSupersededError();

        lensClientHolder.setClient(lensClient);
        lensSessionClientHolder.setSessionClient(sessionClient);
    }

    override removeSession(): void {
        this.clientTransition += 1;
        lensClientHolder.setClient(createLensPublicClient());
        lensSessionClientHolder.resetSessionClient();
        super.removeSession();
    }
}

export const lensSessionHolder = new LensSessionHolder();
