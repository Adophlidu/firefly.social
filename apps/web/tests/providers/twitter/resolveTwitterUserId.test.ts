import { describe, expect, it } from 'vitest';

import { resolveTwitterUserId } from '#/providers/twitter/resolveTwitterUserId.js';

describe('resolveTwitterUserId', () => {
    it('prefers the numeric clientId', () => {
        expect(resolveTwitterUserId({ clientId: '123456789', accessToken: '987-abc' })).toBe('123456789');
    });

    it('falls back to the user id prefix of the OAuth 1.0a access token', () => {
        expect(resolveTwitterUserId({ clientId: '', accessToken: '1234567890123456789-XyZaBc' })).toBe(
            '1234567890123456789',
        );
    });

    it.each([
        { clientId: 'alice', accessToken: 'bob-xyz' },
        { clientId: '', accessToken: '' },
        { clientId: '', accessToken: 'no-dash-prefix' },
        { clientId: '123456789012345678901', accessToken: '' },
        { clientId: '123;456', accessToken: '' },
        { clientId: '', accessToken: '../admin-abc' },
    ])('returns null when neither field is a numeric id: %j', (payload) => {
        expect(resolveTwitterUserId(payload)).toBeNull();
    });

    it('does not let a non-numeric clientId fall through to the access token', () => {
        expect(resolveTwitterUserId({ clientId: 'handle', accessToken: '123-abc' })).toBeNull();
    });
});
