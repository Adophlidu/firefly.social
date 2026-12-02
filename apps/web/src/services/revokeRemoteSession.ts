import urlcat from 'urlcat';

import { logger } from '#/libs/Logger.js';
import { createBskyPublicAgent } from '#/providers/bsky/createBskyAgent.js';
import { getPdsServiceUrlFromSession } from '#/providers/bsky/getPdsServiceUrlFromSession.js';
import { BskySession } from '#/providers/bsky/Session.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { revokeLensAuthentication } from '#/providers/lens/lensAuthenticationApi.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Account } from '#/providers/types/Account.js';
import { settings } from '#/settings/index.js';

async function revokeLensSession(session: LensSession) {
    await revokeLensAuthentication(session);
}

async function revokeBskySession(session: BskySession) {
    const refreshJwt = session.sessionPayload.refreshJwt;
    if (!refreshJwt) return;

    const agent = createBskyPublicAgent(getPdsServiceUrlFromSession(session));
    await agent.com.atproto.server.deleteSession(undefined, {
        headers: { authorization: `Bearer ${refreshJwt}` },
    });
}

/**
 * Best-effort revocation of the Firefly JWT v3 session on the backend, so a
 * copied access or refresh token stops working once the user has signed out.
 * Fire and forget, like revokeRemoteSession; keepalive lets it finish while
 * the page navigates away.
 */
export function revokeFireflySession(session: FireflySession | null): void {
    const accessToken = session?.jwtPayload?.accessToken;
    if (!accessToken) return;

    void fetch(urlcat(settings.FIREFLY_ROOT_URL, '/v3/auth/logout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        keepalive: true,
    }).catch((error) => {
        logger.warn('[revokeFireflySession] Failed to revoke the Firefly session.', { error });
    });
}

/**
 * Best-effort server-side revocation of a removed account's tokens. Fire and
 * forget: it never throws and the caller must not await it, so a slow or
 * failing provider can't hold up or break the logout itself.
 *
 * Only for removing a single account. "Log out all" keeps the encrypted
 * metrics backup for the next login to restore, so it must not revoke.
 */
export function revokeRemoteSession(account: Account): void {
    const session = account.session;

    void Promise.resolve()
        .then(() => {
            if (session instanceof LensSession) return revokeLensSession(session);
            if (session instanceof BskySession) return revokeBskySession(session);
            return;
        })
        .catch((error) => {
            logger.warn('[revokeRemoteSession] Failed to revoke the remote session.', {
                source: account.profile.source,
                error,
            });
        });
}
