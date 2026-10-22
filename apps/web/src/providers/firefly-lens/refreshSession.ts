import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { delay } from '@dimensiondev/utils/delay';

import { FAKE_REFRESH_TOKEN } from '#/constants/lens.js';
import { fetchFireflyLensSession } from '#/providers/firefly-lens/fetchFireflyLensSession.js';
import { executeFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';
import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';

const MAX_RETRIES = 5;

class LensInvariantError extends Error {
    override name = 'InvariantError';
}

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L161-L169
const LENS_REFRESH_MUTATION = `
    mutation FireflyLensRefresh($request: RefreshRequest!) {
        value: refresh(request: $request) {
            __typename
            ... on AuthenticationTokens {
                accessToken
                refreshToken
                idToken
            }
            ... on ForbiddenError {
                reason
            }
        }
    }
`;

type LensRefreshResult =
    | { __typename: 'AuthenticationTokens'; accessToken: string; refreshToken: string; idToken: string }
    | { __typename: 'ForbiddenError'; reason: string };

interface LensRefreshData {
    value: LensRefreshResult;
}

/**
 * Thrown when the Firefly Social Account's session can't be refreshed or recovered.
 * Never surfaced to the user (this account is invisible to them) — callers should
 * catch it and silently fall back to "no session yet," retried lazily on next access.
 */
export class FireflyLensSessionUnavailableError extends Error {
    override name = 'FireflyLensSessionUnavailableError';
}

/**
 * Refresh the Firefly Social Account's Lens session. Unlike `refreshLensSession`,
 * the hard-failure fallback re-fetches `GET /v2/lens_account/account` (the backend
 * re-logs in with the account's own stored Privy wallet) instead of a frontend Privy
 * re-login — this account isn't owned by the current browser's Privy wallet dance.
 */
export async function refreshFireflyLensSession(oldSession: FireflyLensSession): Promise<FireflyLensSession> {
    if (!oldSession.refreshToken || oldSession.refreshToken === FAKE_REFRESH_TOKEN) {
        throw new FireflyLensSessionUnavailableError('No refresh token available in the session');
    }

    try {
        for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
            const response = await executeFireflyLensGraphQL<LensRefreshData, { request: { refreshToken: string } }>(
                'FireflyLensRefresh',
                LENS_REFRESH_MUTATION,
                { request: { refreshToken: oldSession.refreshToken } },
            );
            if (response.errors?.length) {
                throw new LensInvariantError(
                    `Expected a value, got: ${response.errors.map((error) => error.message).join(', ')}`,
                );
            }
            if (!response.data?.value) {
                throw new LensInvariantError('Expected a value, got: Firefly Lens refresh returned no data');
            }

            const { value: responseValue } = response.data;
            if (responseValue.__typename === 'ForbiddenError') {
                throw new FireflyLensSessionUnavailableError('ForbiddenError');
            }
            if (responseValue.__typename === 'AuthenticationTokens') {
                const { accessToken, refreshToken, idToken } = responseValue;
                if (!accessToken || !refreshToken) {
                    throw new Error('Missing tokens in refresh response');
                }

                const now = Date.now();
                return new FireflyLensSession(
                    oldSession.profileId,
                    accessToken,
                    now,
                    now + SEVEN_DAYS,
                    refreshToken,
                    oldSession.address,
                    idToken,
                );
            }

            if (attempt < MAX_RETRIES - 1) {
                await delay(2 ** attempt * 1000);
            }
        }

        throw new Error('Unknown error during Firefly Lens session refresh');
    } catch (error) {
        if (
            error instanceof FireflyLensSessionUnavailableError ||
            (error instanceof LensInvariantError &&
                (error.message.includes('Invalid JWT format') || error.message.includes('ExpiredSignature')))
        ) {
            const session = await fetchFireflyLensSession();
            if (session) return session;

            const message =
                error instanceof FireflyLensSessionUnavailableError
                    ? error.message
                    : error instanceof LensInvariantError
                      ? error.message
                      : 'Unable to refresh Firefly Lens session';
            throw new FireflyLensSessionUnavailableError(message);
        }

        throw error;
    }
}
