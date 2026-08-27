import type { Account } from '@lens-protocol/client';

import { fetchJson } from '#/helpers/fetchJson.js';
import {
    FireflyLensSessionUnavailableError,
    refreshFireflyLensSession,
} from '#/providers/firefly-lens/refreshSession.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { LENS_ACCOUNT_FRAGMENTS } from '#/providers/lens/queries/lensAccountFragments.js';

const LENS_ME_QUERY = `
    query Me {
        me {
            loggedInAs {
                ... on AccountManaged {
                    account {
                        ...Account
                        __typename
                    }
                    __typename
                }
                ... on AccountOwned {
                    account {
                        ...Account
                        __typename
                    }
                    __typename
                }
                __typename
            }
            __typename
        }
    }
${LENS_ACCOUNT_FRAGMENTS}`;

async function fetchMe(session: FireflyLensSession, signal?: AbortSignal) {
    const response = await fetchJson<{
        data: {
            me: {
                loggedInAs: {
                    account: Account;
                };
            };
        } | null;
        errors?: Array<{ message: string }>;
    }>('https://api.lens.xyz/graphql', {
        method: 'POST',
        signal,
        headers: {
            'X-Access-Token': session.token,
        },
        body: JSON.stringify({
            operationName: 'Me',
            variables: {},
            query: LENS_ME_QUERY,
        }),
    });
    if ((response.errors?.length || 0) > 0) {
        throw new FireflyLensSessionUnavailableError(response.errors?.map((e) => e.message).join(', '));
    }
}

export async function ensureFireflyLensSessionIsValid(
    session: FireflyLensSession,
    signal?: AbortSignal,
): Promise<FireflyLensSession> {
    try {
        await fetchMe(session, signal);

        return session;
    } catch (err) {
        if (err instanceof FireflyLensSessionUnavailableError) {
            const refreshed = await refreshFireflyLensSession(session);
            signal?.throwIfAborted();
            return refreshed;
        }

        throw err;
    }
}
