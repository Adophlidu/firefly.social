import { Source } from '@dimensiondev/enums';
import { AuthenticationError, NotFoundError } from '@dimensiondev/utils/error';
import { describe, expect, it } from 'vitest';

import { AccountSuspendedError } from '#/constants/error.js';
import { classifyProfileAccessError } from '#/helpers/classifyProfileAccessError.js';

describe('classifyProfileAccessError', () => {
    it('prioritizes an invalid viewer session over a suspended-looking message', () => {
        expect(classifyProfileAccessError(new AuthenticationError('viewer account is suspended'))).toBe(
            'auth-required',
        );
    });

    it('requires an explicit suspended error instead of matching arbitrary messages', () => {
        expect(classifyProfileAccessError(new AccountSuspendedError('alice', Source.Bsky))).toBe('suspended');
        expect(classifyProfileAccessError(new Error('User has been suspended.'))).toBe('unknown');
        expect(classifyProfileAccessError(new Error('Account is deactivated.'))).toBe('unknown');
    });

    it('keeps not-found and retryable failures distinct', () => {
        expect(classifyProfileAccessError(new NotFoundError('Profile not found'))).toBe('not-found');
        expect(classifyProfileAccessError(new Error('upstream timeout'))).toBe('unknown');
    });
});
