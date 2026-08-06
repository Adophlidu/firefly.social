import { SessionType, Source } from '@dimensiondev/enums';
import { type AccessToken, type IdToken, mainnet, PublicClient, type RefreshToken } from '@lens-protocol/client';

import { getSessionFromStorage } from '@/helpers/getSessionFromStorage.js';
import { updateCurrentSessionToStorage } from '@/helpers/updateCurrentSessionToStorage.js';
import { logger } from '@/libs/Logger.js';
import { refreshFireflyLensSession } from '@/providers/firefly-lens/refreshSession.js';
import { fireflyLensSessionHolder } from '@/providers/firefly-lens/SessionHolder.js';
import { FireflyLensSessionStorageProvider } from '@/providers/firefly-lens/SessionStorageProvider.js';
import { fragments } from '@/providers/lens/fragments/index.js';

async function retryOnAutoRefreshError(_error: unknown) {
    try {
        const session = getSessionFromStorage(SessionType.FireflyLens);
        if (!session) return null;

        const newSession = await refreshFireflyLensSession(session);
        updateCurrentSessionToStorage(Source.FireflyLens, newSession);
        await fireflyLensSessionHolder.resumeSession(newSession);

        return {
            accessToken: newSession.token as AccessToken,
            idToken: newSession.identityToken as IdToken,
            refreshToken: newSession.refreshToken as RefreshToken,
        };
    } catch (error) {
        logger.warn('Failed to auto-refresh Firefly Lens session.', error);
        return null;
    }
}

export function createFireflyLensSessionClient() {
    return PublicClient.create({
        environment: mainnet,
        storage: new FireflyLensSessionStorageProvider(mainnet),
        fragments,
        retryOnAutoRefreshError,
    });
}
