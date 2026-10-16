import { logger } from '#/libs/Logger.js';
import { createBskyPublicAgent } from '#/providers/bsky/createBskyAgent.js';
import { getPdsServiceUrlFromSession } from '#/providers/bsky/getPdsServiceUrlFromSession.js';
import { BskySession } from '#/providers/bsky/Session.js';
import { createMemorySessionClient } from '#/providers/lens/createMemorySessionClient.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { LensSession } from '#/providers/lens/Session.js';
import type { Account } from '#/providers/types/Account.js';

async function revokeLensSession(session: LensSession) {
    // A standalone client: the account is already gone from the Lens store, and
    // the SDK's `logout()` resets only this client's in-memory storage.
    const sessionClient = await createMemorySessionClient(session);
    await ensureLensResult(sessionClient.logout());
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
