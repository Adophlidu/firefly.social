import { SessionType, Source } from '@dimensiondev/enums';
import { type AccessToken, type IdToken, mainnet, PublicClient, type RefreshToken } from '@lens-protocol/client';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { updateCurrentSessionToStorage } from '#/helpers/updateCurrentSessionToStorage.js';
import { logger } from '#/libs/Logger.js';
import { refreshFireflyLensSession } from '#/providers/firefly-lens/refreshSession.js';
import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { FireflyLensSessionStorageProvider } from '#/providers/firefly-lens/SessionStorageProvider.js';
import { fragments } from '#/providers/lens/fragments/index.js';

interface FireflyLensRefreshCredentials {
    accessToken: string;
    idToken: string;
    refreshToken: string;
}

interface FireflyLensRefreshContext {
    credentials: FireflyLensRefreshCredentials;
    expectedSession: FireflyLensSession | null;
}

function isCurrentFireflyLensSession(session: FireflyLensSession | null, expected: FireflyLensSession) {
    return (
        session?.profileId === expected.profileId &&
        session.address === expected.address &&
        session.token === expected.token &&
        session.refreshToken === expected.refreshToken
    );
}

export async function retryOnAutoRefreshError(_error?: unknown, context?: FireflyLensRefreshContext) {
    try {
        const expectedSession = context?.expectedSession;
        if (context && !expectedSession) return null;
        if (expectedSession && !isCurrentFireflyLensSession(fireflyLensSessionHolder.session, expectedSession)) {
            return null;
        }

        const storedSession = getSessionFromStorage(SessionType.FireflyLens);
        const session =
            context && expectedSession
                ? new FireflyLensSession(
                      expectedSession.profileId,
                      context.credentials.accessToken,
                      expectedSession.createdAt,
                      expectedSession.expiresAt,
                      context.credentials.refreshToken,
                      expectedSession.address,
                      context.credentials.idToken,
                  )
                : storedSession;
        if (!session) return null;

        const newSession = await refreshFireflyLensSession(session);
        if (expectedSession && !isCurrentFireflyLensSession(fireflyLensSessionHolder.session, expectedSession)) {
            return null;
        }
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

export function createFireflyLensSessionClient(session?: FireflyLensSession) {
    return PublicClient.create({
        environment: mainnet,
        storage: new FireflyLensSessionStorageProvider(mainnet, session),
        fragments,
        retryOnAutoRefreshError,
    });
}
