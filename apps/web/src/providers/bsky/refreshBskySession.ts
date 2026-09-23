import { Source } from '@dimensiondev/enums';

import { SessionExpiredError } from '#/constants/error.js';
import { BskyErrorCode } from '#/providers/bsky/bskyEnums.js';
import { createBskyPublicAgent } from '#/providers/bsky/createBskyAgent.js';
import { BskySession } from '#/providers/bsky/Session.js';

export async function refreshBskySession(oldSession: BskySession, signal?: AbortSignal): Promise<BskySession> {
    const agent = createBskyPublicAgent(oldSession.serviceUrl);
    try {
        const refreshJwt = oldSession.sessionPayload.refreshJwt;
        if (!refreshJwt) {
            throw new Error('No refreshJwt available in the session');
        }

        const res = await agent.com.atproto.server.refreshSession(undefined, {
            headers: { authorization: `Bearer ${refreshJwt}` },
            signal,
        });
        if (!res?.data?.accessJwt) {
            throw new Error('Failed to refresh bsky session: No accessJwt in response');
        }

        const now = Date.now();
        return new BskySession(oldSession.did, now, now, oldSession.serviceUrl, {
            ...oldSession.sessionPayload,
            accessJwt: res.data.accessJwt,
            refreshJwt: res.data.refreshJwt,
            active: true,
            didDoc: res.data.didDoc,
        });
    } catch (err) {
        // A taken-down or deactivated account can never refresh again: treat it as
        // an expired session so the user is signed out instead of erroring on every fetch.
        if (
            err instanceof Error &&
            'error' in err &&
            [
                BskyErrorCode.ExpiredToken,
                BskyErrorCode.InvalidToken,
                BskyErrorCode.AccountTakedown,
                BskyErrorCode.AccountDeactivated,
            ].some((code) => code === err.error)
        ) {
            throw new SessionExpiredError(Source.Bsky, `${err.error}-${err.message}`);
        }

        throw err;
    }
}
