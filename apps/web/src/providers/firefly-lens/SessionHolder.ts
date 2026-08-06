import { SessionHolder } from '#/providers/base/SessionHolder.js';
import { createFireflyLensSessionClient } from '#/providers/firefly-lens/createSessionClient.js';
import { fireflyLensClientHolder } from '#/providers/firefly-lens/LensClientHolder.js';
import { fireflyLensSessionClientHolder } from '#/providers/firefly-lens/LensSessionClientHolder.js';
import { refreshFireflyLensSession } from '#/providers/firefly-lens/refreshSession.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { createLensPublicClient } from '#/providers/lens/createLensPublicClient.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

/**
 * Session holder for the Firefly Social Account — deliberately independent from
 * `lensSessionHolder`, with its own client/session-client pair, so it can publish
 * without ever touching or swapping out the user's own current Lens session.
 */
class FireflyLensSessionHolder extends SessionHolder<FireflyLensSession> {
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
        const lensClient = createFireflyLensSessionClient();
        const sessionClient = await ensureLensResult(lensClient.resumeSession());

        fireflyLensClientHolder.setClient(lensClient);
        fireflyLensSessionClientHolder.setSessionClient(sessionClient);

        super.resumeSession(session);
    }

    override removeSession(): void {
        fireflyLensClientHolder.setClient(createLensPublicClient());
        fireflyLensSessionClientHolder.resetSessionClient();
        super.removeSession();
    }
}

export const fireflyLensSessionHolder = new FireflyLensSessionHolder();
