import { AuthenticationError } from '@dimensiondev/utils/error';

import { TwitterAppCredentialRevokedError } from '#/constants/error.js';
import { hasAccountSuspendedError } from '#/helpers/hasAccountSuspendedError.js';
import { hasNotFoundError } from '#/helpers/hasNotFoundError.js';

export type ProfileAccessErrorKind = 'auth-required' | 'not-found' | 'suspended' | 'unknown';

export function classifyProfileAccessError(error: unknown): ProfileAccessErrorKind {
    // Prefer suspended/not-found over a sibling Unauthorized from attemptUntil: X
    // wraps nitter's AccountSuspendedError/NotFoundError with the official API's
    // AuthenticationError when there is no session.
    if (hasAccountSuspendedError(error)) return 'suspended';
    if (hasNotFoundError(error)) return 'not-found';

    if (error instanceof AuthenticationError || (error instanceof Error && error.name === 'AuthenticationError')) {
        return 'auth-required';
    }
    if (
        error instanceof TwitterAppCredentialRevokedError ||
        (error instanceof Error && error.name === 'TwitterAppCredentialRevokedError')
    ) {
        return 'auth-required';
    }
    return 'unknown';
}
