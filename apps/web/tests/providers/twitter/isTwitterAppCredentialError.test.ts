import { describe, expect, it } from 'vitest';

import { isTwitterAppCredentialError } from '#/providers/twitter/isTwitterAppCredentialError.js';

describe('isTwitterAppCredentialError', () => {
    it('matches dead app-key errors from the X API', () => {
        expect(isTwitterAppCredentialError('Forbidden 403\nYour monthly spend cap has been reached.')).toBe(true);
        expect(isTwitterAppCredentialError('Usage cap exceeded: Monthly product cap')).toBe(true);
        expect(isTwitterAppCredentialError('{"title":"UsageCapExceeded"}')).toBe(true);
        expect(isTwitterAppCredentialError('reason: client-not-enrolled')).toBe(true);
        expect(
            isTwitterAppCredentialError(
                'you must use keys and tokens from a Twitter developer App that is attached to a Project',
            ),
        ).toBe(true);
        expect(isTwitterAppCredentialError('Client is not enrolled in the Basic tier')).toBe(true);
    });

    it('ignores unrelated errors and empty input', () => {
        expect(isTwitterAppCredentialError(undefined)).toBe(false);
        expect(isTwitterAppCredentialError(null)).toBe(false);
        expect(isTwitterAppCredentialError('')).toBe(false);
        expect(isTwitterAppCredentialError('Post not found')).toBe(false);
        expect(isTwitterAppCredentialError('Unauthorized')).toBe(false);
        expect(isTwitterAppCredentialError('Rate limit exceeded')).toBe(false);
        expect(isTwitterAppCredentialError('The user used for authentication is suspended')).toBe(false);
    });
});
