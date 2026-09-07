import { AuthenticationError, NotFoundError } from '@dimensiondev/utils/error';

import { AccountSuspendedError, TwitterAppCredentialRevokedError } from '#/constants/error.js';

export type ProfileAccessErrorKind = 'auth-required' | 'not-found' | 'suspended' | 'unknown';

export function classifyProfileAccessError(error: unknown): ProfileAccessErrorKind {
    if (error instanceof AuthenticationError || (error instanceof Error && error.name === 'AuthenticationError')) {
        return 'auth-required';
    }
    if (
        error instanceof TwitterAppCredentialRevokedError ||
        (error instanceof Error && error.name === 'TwitterAppCredentialRevokedError')
    ) {
        return 'auth-required';
    }
    if (error instanceof NotFoundError || (error instanceof Error && error.name === 'NotFoundError')) {
        return 'not-found';
    }
    if (error instanceof AccountSuspendedError || (error instanceof Error && error.name === 'AccountSuspendedError')) {
        return 'suspended';
    }
    if (error instanceof Error && /(?:suspend|deactivat|banned)/iu.test(error.message)) return 'suspended';
    return 'unknown';
}
