import { Source } from '@dimensiondev/enums';
import { AuthenticationError, NotFoundError } from '@dimensiondev/utils/error';

import { AccountSuspendedError, TwitterAppCredentialRevokedError } from '#/constants/error.js';
import { isTwitterAppCredentialError } from '#/providers/twitter/isTwitterAppCredentialError.js';
import type { ResponseJson } from '#/types/utility.js';

export function resolveTwitterResponseData<T>(response: ResponseJson<T>): T {
    if (response.success) return response.data;
    const errorMessage = response.error.message;
    if (isTwitterAppCredentialError(errorMessage)) throw new TwitterAppCredentialRevokedError();
    if (errorMessage === 'Post not found') throw new NotFoundError(errorMessage);
    if (errorMessage.includes('The user used for authentication is suspended')) {
        throw new AuthenticationError('The user used for authentication is suspended');
    }
    if (errorMessage.includes('User has been suspended')) {
        throw new AccountSuspendedError('', Source.Twitter, errorMessage);
    }
    if (errorMessage.startsWith('Not Found Error:') || errorMessage.includes('Could not find user with')) {
        throw new NotFoundError(errorMessage);
    }
    if (errorMessage === 'Unauthorized') {
        throw new AuthenticationError(errorMessage);
    }
    throw new Error(errorMessage);
}
