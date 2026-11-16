import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { delay } from '@dimensiondev/utils/delay';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { isCancelledError } from '@tanstack/react-query';

import { SessionExpiredError } from '#/constants/error.js';
import { FAKE_REFRESH_TOKEN } from '#/constants/lens.js';
import { autoLoginWithPrivy } from '#/providers/lens/autoLoginWithPrivy.js';
import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import { LensSession } from '#/providers/lens/Session.js';

const MAX_RETRIES = 5;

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

export async function refreshLensSession(oldSession: LensSession): Promise<LensSession> {
    if (!oldSession.refreshToken || oldSession.refreshToken === FAKE_REFRESH_TOKEN) {
        throw new SessionExpiredError(Source.Lens, 'No refresh token available in the session');
    }

    try {
        for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
            const { value: response } = await queryLensGraphQL<
                { value: LensRefreshResult },
                { request: { refreshToken: string } }
            >(
                'FireflyLensRefresh',
                LENS_REFRESH_MUTATION,
                { request: { refreshToken: oldSession.refreshToken } },
                undefined,
                { withSession: false },
            );
            if (response.__typename === 'ForbiddenError') {
                throw new SessionExpiredError(Source.Lens, response.reason || 'ForbiddenError');
            }
            if (response.__typename === 'AuthenticationTokens') {
                const { accessToken, refreshToken, idToken } = response;
                if (!accessToken || !refreshToken) {
                    throw new Error('Missing tokens in refresh response');
                }

                const now = Date.now();
                return new LensSession(
                    oldSession.profileId,
                    accessToken,
                    now,
                    now + SEVEN_DAYS,
                    refreshToken,
                    oldSession.address,
                    idToken,
                );
            }

            // delay with exponential backoff
            if (attempt < MAX_RETRIES - 1) {
                await delay(2 ** attempt * 1000);
            }
        }

        throw new Error('Unknown error during Lens session refresh');
    } catch (error) {
        if (
            error instanceof SessionExpiredError ||
            (error instanceof Error &&
                (error.message.includes('Invalid JWT format') || error.message.includes('ExpiredSignature')))
        ) {
            // try re-login with privy wallet
            const result = await runInSafeAsync(() => autoLoginWithPrivy(oldSession.profileId), {
                onError: (error) => {
                    // A logout or account switch cancelled the connections query the Privy wallet
                    // lookup awaits: not a failure. The refresh still fails as expired below.
                    if (isCancelledError(error)) return;
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'refreshLensSession',
                        op: 'autoLoginWithPrivy',
                    });
                },
            });
            if (result) return result.account.session;

            const message =
                error instanceof SessionExpiredError
                    ? error.message
                    : error instanceof Error
                      ? error.message
                      : 'Unable to refresh or re-login to Lens session';
            throw new SessionExpiredError(Source.Lens, message);
        }

        throw error;
    }
}
