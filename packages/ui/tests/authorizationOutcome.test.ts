import { describe, expect, it } from 'vitest';

import { authorizationOutcomeCopy } from '#/authorizationOutcome.js';

describe('authorizationOutcomeCopy', () => {
    it('names a successful connection', () => {
        expect(authorizationOutcomeCopy('OKX', 'authorized')).toBe('OKX connected.');
    });

    it('names declined, failed, timed-out, and unknown grants', () => {
        expect(authorizationOutcomeCopy('GitHub', 'declined')).toBe('GitHub authorization declined.');
        expect(authorizationOutcomeCopy('GitHub', 'failed')).toBe('GitHub authorization failed.');
        expect(authorizationOutcomeCopy('GitHub', 'timed-out')).toBe('GitHub authorization timed out.');
        expect(authorizationOutcomeCopy('GitHub', undefined)).toBe('GitHub authorization completed.');
    });
});
